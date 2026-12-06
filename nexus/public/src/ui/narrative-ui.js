/** NarrativeUI: terminal, objetivo, mapa e painel de descobertas; sem dependências globais. */
export function createNarrativeUI({
  documentRef,
  windowRef,
  player,
  state,
  flags,
  interactions = [],
  colliders = [],
  getFaceAngle = () => 0,
  getExtraObjectives = () => '',
  getTermOpen = () => false,
  setTermOpen = () => {},
  getInfoMode = () => null,
  setInfoMode = () => {},
  exitPointerLock = () => {},
  lockPointer = () => {},
  beep = () => {},
} = {}) {
  if (!documentRef || !player || !state || !flags) throw new TypeError('NarrativeUI requer document, player, state e flags.');
  const $ = id => documentRef.getElementById(id);
  let toastTimer = null;
  let disposed = false;
  const listeners = [];
  const terminalOutput = {
    status: 'NEXUS NODE 01 // ONLINE\nREDE: ESTÁVEL · CHUVA: ATIVA\nDISTRITO: CENTRAL DISTRICT\nPROTÓTIPO: VERTICAL SLICE v0.2',
    mapa: 'CENTRAL DISTRICT ........ ABERTO\nNEON MARKET .............. EM BREVE\nCORPORATE SECTOR ......... PORTA N.\nINDUSTRIAL ZONE .......... EM BREVE\nUNDERGROUND .............. EM BREVE\nSKY DISTRICT ............. EM BREVE',
    diario: 'Registro 001: a cidade nunca dorme, só troca de turno.\nRegistro 002: o cartão ficou numa caixa a oeste. Alguém quis que fosse achado.\nRegistro 003: o núcleo responde a quem chega até ele.',
  };

  function listen(element, eventName, handler) {
    if (!element) return;
    element.addEventListener(eventName, handler);
    listeners.push(() => element.removeEventListener(eventName, handler));
  }

  function toast(message) {
    const element = $('toast');
    if (!element) return false;
    element.textContent = String(message);
    element.style.opacity = '1';
    if (toastTimer !== null) (windowRef?.clearTimeout?.bind(windowRef) || clearTimeout)(toastTimer);
    const schedule = windowRef?.setTimeout?.bind(windowRef) || setTimeout;
    toastTimer = schedule(() => {
      toastTimer = null;
      if (element.isConnected) element.style.opacity = '0';
    }, 2600);
    return true;
  }

  function objective() {
    const current = state;
    const next = !current.term ? 'Examine o terminal NX-01 perto do ponto de entrada.'
      : !current.card ? 'Encontre o cartão de acesso na caixa de dados (oeste da praça).'
      : !current.door ? 'Abra a porta do Setor Corporativo, ao norte.'
      : !current.done ? 'Toque o núcleo NEXUS dentro da câmara.' : `Extras: ${getExtraObjectives()}`;
    const element = $('obj');
    if (!element) return next;
    element.innerHTML = `<b>OBJETIVO</b><br>${next}<br><span style="opacity:.6">Cartão: ${current.card ? 'sim' : 'não'} · Ramen: ${current.ramen} · Créditos: ${current.cr === undefined ? 40 : current.cr}</span>`;
    return next;
  }

  function openTerminal() {
    state.term = true; setTermOpen(true); exitPointerLock();
    $('term')?.classList.remove('hide');
    const output = $('termout'); if (output) output.textContent = '> Conexão segura estabelecida. Selecione um comando.';
    beep(600, 0.1); objective();
  }

  function closeTerminal() {
    setTermOpen(false); setInfoMode(null);
    $('term')?.classList.add('hide'); $('info')?.classList.add('hide'); $('shop')?.classList.add('hide');
  }

  function drawMap() {
    const canvas = $('mapc');
    const context = canvas?.getContext?.('2d');
    if (!context) return;
    const scale = 1.25, mapX = x => (x + 120) * scale, mapZ = z => (z + 120) * scale;
    context.fillStyle = '#05070D'; context.fillRect(0, 0, 300, 300);
    context.fillStyle = '#1b2540';
    colliders.forEach(collider => {
      if (collider.h > 20) context.fillRect(mapX(collider.x0), mapZ(collider.z0), (collider.x1 - collider.x0) * scale, (collider.z1 - collider.z0) * scale);
    });
    context.fillStyle = '#FCEE0A';
    interactions.forEach(interaction => { if (interaction.active.call(interaction)) context.fillRect(mapX(interaction.p.x) - 2, mapZ(interaction.p.z) - 2, 4, 4); });
    const position = player.position;
    context.save(); context.translate(mapX(position.x), mapZ(position.z)); context.rotate(Math.PI - getFaceAngle());
    context.fillStyle = '#00E5FF'; context.beginPath(); context.moveTo(0, -7); context.lineTo(5, 5); context.lineTo(-5, 5); context.fill(); context.restore();
  }

  function openInfo(mode) {
    if (getTermOpen() && !getInfoMode()) return false;
    setInfoMode(mode); setTermOpen(true); exitPointerLock();
    $('info')?.classList.remove('hide');
    const mapCanvas = $('mapc'); if (mapCanvas) mapCanvas.style.display = mode === 'map' ? 'block' : 'none';
    const title = $('ititle'); if (title) title.textContent = mode === 'map' ? 'MAPA // CENTRAL DISTRICT' : 'DESCOBERTAS';
    const list = $('ilist');
    if (list) {
      const entries = [
        [state.term, 'Terminal NX-01 acessado'], [state.card, 'Cartão de acesso obtido'],
        [state.door, 'Porta do Setor Corporativo aberta'], [state.done, 'Núcleo NEXUS sincronizado'],
        [flags.npc > 0, 'Conversou com Kira'], [flags.chip, 'Chip de memória recebido'],
        [flags.sky, 'Sky District avistado'], [flags.tree, 'Central de Dados acessada'],
        [flags.deliv, 'Ramen entregue ao guarda'], [flags.metro, 'Estação Underground visitada'],
        [state.ramen > 0, `Ramen sintético ×${state.ramen}`], [flags.sub, 'Submundo de NEXUS visitado'],
        [flags.nm, 'Neon Market explorado'], [flags.indv, 'Zona Industrial visitada'],
        [flags.ind, 'Pressão industrial restabelecida'], [flags.sky2, 'Torre Sky visitada'],
        [true, `Créditos: ${state.cr === undefined ? 40 : state.cr}${Object.keys(state.inv || {}).length ? ` · Itens: ${Object.entries(state.inv).map(([key, value]) => `${key} ×${value}`).join(', ')}` : ''}`],
      ];
      list.innerHTML = mode === 'map' ? '<span style="opacity:.6">Ciano: você · amarelo: interativos</span>' : entries.map(([complete, label]) => `${complete ? '✔ ' : '· '}${label}`).join('<br>');
    }
    if (mode === 'map') drawMap();
    return true;
  }

  function bind() {
    documentRef.querySelectorAll('#term [data-c]').forEach(button => listen(button, 'click', () => {
      const command = button.dataset.c;
      const output = $('termout');
      if (output) output.textContent = `> ${String(command).toUpperCase()}\n${terminalOutput[command] || 'Comando indisponível.'}`;
      beep(700, 0.06);
    }));
    listen($('tclose'), 'click', () => { closeTerminal(); lockPointer(); });
    listen($('iclose'), 'click', () => { closeTerminal(); lockPointer(); });
  }

  function update() { if (getInfoMode() === 'map') drawMap(); }
  function dispose() {
    if (disposed) return false;
    disposed = true;
    listeners.splice(0).forEach(remove => remove());
    if (toastTimer !== null) (windowRef?.clearTimeout?.bind(windowRef) || clearTimeout)(toastTimer);
    toastTimer = null;
    return true;
  }

  bind();
  return { toast, objective, openTerminal, closeTerminal, openInfo, drawMap, update, dispose, get infoMode() { return getInfoMode(); } };
}
