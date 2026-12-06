/** CoreRuntime: composição do estado central. Geometria e UI pertencem a módulos dedicados. */
import { createLightingManager } from '../engine/lighting-manager.js';
import { createEnvironmentBuilder } from '../world/environment-builder.js';
import { buildInitialEntities } from '../entities/initial-entities-builder.js';
import { createNarrativeUI } from '../ui/narrative-ui.js';
import { getRecommendedQuality } from '../config/quality.js';

export function createCoreRuntime({
  THREE: THREERef, assets = {}, rendererService, audioManager: audioService = null,
  qualityProfiles = [], windowRef, documentRef, events = null, resourceManager = null,
} = {}) {
  if (!THREERef || !rendererService) throw new TypeError('CoreRuntime requer Three.js e Renderer.');
  if (!windowRef || !documentRef) throw new TypeError('CoreRuntime requer windowRef e documentRef injetados.');

  const THREE = THREERef;
  const renderer = rendererService.renderer;
  if (!renderer) throw new Error('Renderer ainda não foi inicializado.');
  const audioManager = audioService;
  const navigatorRef = windowRef.navigator || {};
  const performanceRef = windowRef.performance || { now: () => Date.now() };
  const matchMedia = windowRef.matchMedia?.bind(windowRef) || (() => ({ matches: false }));
  const gpuName = (() => {
    try {
      const gl = renderer.getContext?.();
      const extension = gl?.getExtension?.('WEBGL_debug_renderer_info');
      const value = extension && gl?.getParameter?.(extension.UNMASKED_RENDERER_WEBGL);
      return typeof value === 'string' && value.trim() ? value : 'desconhecida';
    } catch { return 'desconhecida'; }
  })();
  const updateTasks = new Set();
  let inputManager = null, robotRig = null, saveHandler = () => {}, extraObjectivesProvider = () => '';
  let rendererComposer = null, bloomEnabled = false, speedMultiplier = 1;
  let playerController = null, cameraController = null, interactionSystem = null;
  const pendingInteractions = [];
  let started = false, paused = true, termOpen = false, yaw = 0, pitch = 0.35, sens = 1;
  let vy = 0, grounded = true, focus = null, faceA = Math.PI, introT = 0;
  let disposed = false;
  const bootTimers = [];
  const environment = { moonIntensity: 0.35, stormMultiplier: 1, rain: true };
  const keys = {};
  const S = { term: false, card: false, door: false, ramen: 0, done: false };
  const F = { npc: 0, chip: false, sky: false, tree: false };
  const C = { cy: '#00E5FF', mg: '#FF00A8', ye: '#FCEE0A' };
  const $ = id => documentRef.getElementById(id);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x05070D);
  scene.fog = new THREE.FogExp2(0x070b16, 0.017);
  const cam = new THREE.PerspectiveCamera(62, 1, 0.1, 300);
  rendererService.attachCamera(cam);
  const colliders = [], occ = [], inter = [];

  const environmentBuilder = createEnvironmentBuilder({ THREE, scene, documentRef, colliders, occluders: occ, resourceManager });
  const { ground, grid, rain, glowTex } = environmentBuilder;
  const helpers = environmentBuilder.helpers;
  const lightingManager = createLightingManager({
    THREE, scene, environment,
    setTimeoutRef: windowRef.setTimeout?.bind(windowRef),
    clearTimeoutRef: windowRef.clearTimeout?.bind(windowRef),
    onThunder: () => beep(55, 1.4, 'sawtooth', 0.2),
  });
  const initialEntities = buildInitialEntities({ THREE, scene, helpers, occ, resourceManager });
  const {
    player, limbs, door, doorCollider, nexusCore, nexusCoreGlow,
    terminal, terminalScreen, hologram, hologramLight, streetSign, streetLight, streetGlow,
    keycardMarker, drone, droneRing, flyingCars, initialNPC, skyBeam,
  } = initialEntities;
  const flyingCarsRecords = flyingCars.map(group => ({ g: group, isFlying: true }));
  const Q = qualityProfiles;
  let q = Math.max(0, Q.length - 1);
  let lightsOn = true;
  let infoMode = null;
  let narrativeUI = null;
  let npc = initialNPC;
  let last = performanceRef.now(), lastProcessedFrame = 0, menuCameraInitialized = false;
  let frameTime = 0, frameCount = 0, adapt = 0;
  const camPos = new THREE.Vector3(5, 6, 32);

  function addInteraction(...args) {
    if (interactionSystem) return interactionSystem.add(...args);
    pendingInteractions.push(args);
    return null;
  }

  function setQ(index) {
    q = Math.max(0, Math.min(Q.length - 1, Number(index) | 0));
    rendererService.setQuality(q);
    environmentBuilder.setQuality(q, Q, streetGlow, lightsOn);
    const selector = $('qsel'); if (selector) selector.value = String(q);
    bloomEnabled = q >= 1;
    return q;
  }

  function resize() { rendererService.resize(); }
  const weak = Math.min(Q.length - 1, getRecommendedQuality({
    hardwareConcurrency: navigatorRef.hardwareConcurrency,
    deviceMemory: navigatorRef.deviceMemory,
    pointerCoarse: matchMedia('(pointer:coarse)').matches,
    gpuRenderer: gpuName,
  }));
  function initAudio() { return audioManager?.initialize?.() || false; }
  function beep(frequency = 660, duration = 0.12, type = 'sine', volume = 0.2) {
    return audioManager?.beep?.(frequency, duration, type, volume) || false;
  }
  function lock() {
    try { const result = $('c')?.requestPointerLock?.(); if (result?.catch) result.catch(() => {}); } catch { /* Pointer Lock pode ser bloqueado pelo browser. */ }
  }
  function pause() { paused = true; $('pause')?.classList.remove('hide'); }
  function resume() { paused = false; $('pause')?.classList.add('hide'); lock(); }
  function showToast(message) { return narrativeUI?.toast(message) || false; }
  function updateObjective() { return narrativeUI?.objective() || ''; }
  function closeTerminal() { narrativeUI?.closeTerminal(); }
  function openTerminal() { narrativeUI?.openTerminal(); }
  function openInfo(mode) {
    const opened = narrativeUI?.openInfo(mode) || false;
    if (opened) infoMode = mode;
    return opened;
  }
  function startGame() {
    if (disposed || started) return false;

    // A transição visual não pode depender de áudio ou Pointer Lock: ambos
    // podem ser recusados pelo navegador sem impedir a partida.
    started = true;
    paused = false;
    bootTimers.splice(0).forEach(timer => windowRef.clearTimeout?.(timer));
    $('boot-ov')?.classList.add('hide');
    $('hud')?.classList.remove('hide');
    introT = 3.2;

    const runOptional = (label, callback) => {
      try { callback?.(); }
      catch (error) { console.warn(`[NEXUS] ${label} indisponível; a partida continuará.`, error); }
    };
    runOptional('Áudio', () => { initAudio(); audioManager?.startMusic?.(); beep(520, 0.15); });
    runOptional('Pointer Lock', lock);
    runOptional('Objetivo inicial', updateObjective);
    runOptional('Notificação inicial', () => showToast('Use WASD para se mover.'));
    events?.emit('game:started', { source: 'boot' });
    return true;
  }

  narrativeUI = createNarrativeUI({
    documentRef, windowRef, player, state: S, flags: F, interactions: inter, colliders,
    getFaceAngle: () => faceA, getExtraObjectives: () => extraObjectivesProvider(),
    getTermOpen: () => termOpen, setTermOpen: value => { termOpen = Boolean(value); },
    getInfoMode: () => infoMode, setInfoMode: value => { infoMode = value; },
    exitPointerLock: () => documentRef.exitPointerLock?.(), lockPointer: lock, beep,
  });

  // Interações iniciais: apenas orquestração e narrativa; os objetos vivem em InitialEntitiesBuilder.
  addInteraction(7, 19.5, 2.8, 'Usar terminal NX-01', () => openTerminal());
  addInteraction(-18, -5.5, 2.4, 'Abrir caixa de dados', function () {
    S.card = true; this.done = true; keycardMarker.visible = false; beep(880, 0.2); showToast('Cartão de acesso obtido.'); updateObjective();
  }, 0, () => !S.card, 1.6);
  addInteraction(16, -32.8, 3.4, 'Usar porta do Setor Corporativo', () => {
    if (!S.card) { beep(180, 0.3, 'square'); showToast('Acesso negado: cartão necessário.'); return; }
    if (S.door) return;
    S.door = true; doorCollider.off = true; beep(520, 0.4, 'triangle'); showToast('Porta aberta.'); updateObjective();
  }, 0, () => !S.door, 3.6);
  addInteraction(16, -37.6, 2.8, 'Tocar o núcleo NEXUS', () => {
    if (S.done) return;
    S.done = true; beep(990, 0.5, 'sine', 0.3); showToast('Núcleo sincronizado. Conexão estabelecida.'); updateObjective();
  }, 0, () => S.door && !S.done, 2.9);
  addInteraction(-25.8, 5, 2.2, 'Comprar ramen sintético', () => {
    S.ramen++; beep(300, 0.15, 'square'); showToast(`Ramen sintético ×${S.ramen}. Quente, estranho, bom.`); updateObjective();
  }, 0, () => true, 2.8);
  const holoColors = [0xFF00A8, 0x00E5FF, 0xFCEE0A];
  let holoIndex = 0, droneLineIndex = 0;
  const droneLines = [
    'Drone de manutenção D-7. Bateria em 12%.',
    'Varreduras recentes: chuva ácida leve, zero intrusos.',
    'Uma etiqueta quase apagada: “NEXUS não é um lugar. É uma rota.”',
  ];
  addInteraction(22, -5.6, 3.2, 'Trocar anúncio holográfico', () => {
    holoIndex = (holoIndex + 1) % holoColors.length;
    const color = holoColors[holoIndex];
    initialEntities.hologram.material.color.setHex(color); hologramLight.color.setHex(color);
    beep(500 + holoIndex * 120, 0.12, 'sawtooth', 0.1); showToast('Anúncio reconfigurado.');
  }, 0, () => true, 4.6);
  addInteraction(-6, -18.4, 2.4, 'Ligar / desligar letreiro', () => {
    lightsOn = !lightsOn; streetSign.visible = lightsOn; streetLight.intensity = lightsOn ? 0.9 : 0;
    environmentBuilder.setQuality(q, Q, streetGlow, lightsOn); beep(lightsOn ? 700 : 300, 0.1);
  }, 0, () => true, 3.2);
  addInteraction(12, -14, 2.4, 'Examinar drone', () => {
    showToast(droneLines[droneLineIndex++ % droneLines.length]); beep(420, 0.1, 'triangle');
  }, 0, () => true, 2.5);

  const kiraLines = [
    'Kira: Você não é daqui. Ninguém anda a pé na chuva por prazer.',
    'Kira: O núcleo do Setor Corporativo só responde a quem tem o cartão. Procure uma caixa a oeste.',
    'Kira: Pegue este chip. E suba o elevador do distrito: a vista compensa.',
    'Kira: Boa sorte, viajante.',
  ];
  addInteraction(-22, -12, 2.6, 'Falar com Kira', () => {
    showToast(kiraLines[Math.min(F.npc, 3)]); F.npc++;
    if (F.npc === 3) { F.chip = true; beep(900, 0.2); } else beep(440, 0.08, 'triangle', 0.1);
  }, 0, () => true, 2.6);
  addInteraction(-20, 22, 2.4, 'Subir ao Sky District', () => {
    player.position.set(-20, 14.4, 24); vy = 0; beep(300, 0.5, 'sawtooth', 0.1); showToast('Sky District');
  }, 0, () => player.position.y < 5, 1.8);
  addInteraction(-20, 22, 2.4, 'Descer à praça', () => {
    player.position.set(-20, 0, 18); vy = 0; beep(300, 0.4, 'sawtooth', 0.1);
  }, 0, () => player.position.y > 10, 16.2);

  // Preferências de qualidade e sensibilidade permanecem na camada Core, mas com callbacks locais.
  const qualityElement = $('qsel'), sensitivityElement = $('sens');
  const onQualityChange = () => { setQ(qualityElement.value); saveHandler?.(); };
  const onSensitivityChange = () => { sens = Number(sensitivityElement.value) || 1; saveHandler?.(); };
  qualityElement?.addEventListener('change', onQualityChange);
  sensitivityElement?.addEventListener('input', onSensitivityChange);

  const qualityName = ['BAIXA', 'MÉDIA', 'ALTA'];
  const bootLines = ['> BOOT SEQUENCE ...... OK', '> CONNECTION ESTABLISHED', `> GPU: ${gpuName.slice(0, 38)}`, `> QUALIDADE AUTO: ${qualityName[weak] || 'MÉDIA'}`, '> CHARACTER DEPLOYMENT: PRONTO'];
  bootLines.forEach((line, index) => {
    const timer = windowRef.setTimeout(() => {
      const boot = $('boot'); if (boot) boot.textContent += `${line}\n`;
      // O botão só aparece quando main.js confirma que o mundo e a engine estão prontos.
    }, 350 * (index + 1));
    bootTimers.push(timer);
  });
  setQ(weak);

  function storyUpdate(time, dt) {
    const position = player.position;
    if (vy <= 0 && position.x > -25 && position.x < -15 && position.z > 17 && position.z < 27 && position.y < 14.4 && position.y > 13.4) {
      position.y = 14.4; vy = 0; grounded = true;
    }
    if (position.y > 13) F.sky = true;
    npc?.lookAt?.(position.x, 0, position.z);
    lightingManager.update(time, dt, environment.stormMultiplier || 1);
    audioManager?.updateListener?.(cam);
    narrativeUI.update();
  }

  function frame(now) {
    if (disposed) return;
    // The boot scene and paused game do not need a full 60 Hz simulation/render loop.
    // Capping these states lowers GPU/CPU pressure without affecting active gameplay.
    const menuOrPaused = !started || paused || termOpen;
    const minimumFrameMs = menuOrPaused ? (1000 / 30) : 0;
    if (minimumFrameMs && now - lastProcessedFrame < minimumFrameMs) return;
    lastProcessedFrame = now;
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000)); last = now;
    const time = now / 1000;
    inputManager?.update(dt);
    const active = started && !paused && !termOpen;
    const movement = playerController?.update(dt, { active, yaw, speedMultiplier: speedMultiplier || 1 }) || { moving: false, running: false, speed: 0 };
    if (started) {
      interactionSystem?.update(dt, time, { active });
      focus = interactionSystem?.getFocused?.() || null;
    } else {
      focus = null;
    }
    const calm = Boolean($('calm')?.checked);
    if (started || !menuCameraInitialized) {
      cameraController?.update({ dt, keys, calm, moving: movement.moving });
      if (!started) menuCameraInitialized = true;
    }
    // A cena inicial continua viva, mas a simulação pesada só roda após iniciar a partida.
    initialEntities.update(time, dt);
    environmentBuilder.setRainVisible(environment.rain !== false && player.position.x < 100);
    if (active) {
      environmentBuilder.updateRain(player.position, dt, Q[q]?.rain ?? 0);
      storyUpdate(time, dt);
      for (const update of [...updateTasks]) {
        try { update(time, dt); } catch (error) { console.error('[NEXUS] Update task failed:', error); }
      }
    }
    rendererService.render(scene, cam, { composer: rendererComposer, bloom: bloomEnabled });
    frameTime += dt; frameCount++;
    if (frameTime >= 1) {
      const fps = frameCount / frameTime;
      const stat = $('stat'); if (stat) stat.textContent = `NEXUS v6.7.4 · ${Math.round(fps)} FPS · Q:${['baixa', 'média', 'alta'][q] || 'média'}`;
      // A autoqualidade também observa o menu: ele precisa permanecer responsivo antes do clique.
      const minimumAcceptableFps = active ? 34 : 24;
      adapt = fps < minimumAcceptableFps ? adapt + 1 : 0;
      if (adapt >= 3 && q > 0) {
        setQ(q - 1);
        adapt = 0;
        if (started && !paused) showToast('Qualidade ajustada automaticamente.');
      }
      frameTime = 0; frameCount = 0;
    }
  }

  const coreRuntime = {
    get THREE() { return THREE; }, get scene() { return scene; }, get player() { return player; },
    get state() { return S; }, get S() { return S; }, get F() { return F; }, get flags() { return F; }, get C() { return C; }, get KX() { return assets.KX; },
    get renderer() { return renderer; }, get cam() { return cam; }, get camPos() { return camPos; },
    get grid() { return grid; }, get glowTex() { return glowTex; }, get ground() { return ground; }, get occ() { return occ; },
    get interactions() { return inter; }, get colliders() { return colliders; },
    get q() { return q; }, set q(value) { setQ(value); }, get autoQuality() { return weak; },
    get yaw() { return yaw; }, set yaw(value) { yaw = Number(value) || 0; },
    get pitch() { return pitch; }, set pitch(value) { pitch = Math.max(-0.15, Math.min(1.15, Number(value) || 0)); },
    get vy() { return playerController ? playerController.vy : vy; }, set vy(value) { if (playerController) playerController.vy = value; else vy = Number(value) || 0; },
    get grounded() { return playerController ? playerController.grounded : grounded; }, set grounded(value) { if (playerController) playerController.grounded = value; else grounded = Boolean(value); },
    get faceA() { return playerController ? playerController.faceA : faceA; }, set faceA(value) { if (playerController) playerController.faceA = value; else faceA = Number(value) || 0; },
    get keys() { return keys; }, get focus() { return focus; }, get speedMultiplier() { return speedMultiplier; }, get started() { return started; }, set started(value) { started = Boolean(value); },
    get paused() { return paused; }, set paused(value) { paused = Boolean(value); },
    get termOpen() { return termOpen; }, set termOpen(value) { termOpen = Boolean(value); },
    get sens() { return sens; }, set sens(value) { sens = Number(value) || 1; },
    get $() { return $; }, get add() { return (...args) => interactionSystem ? interactionSystem.add(...args) : addInteraction(...args); },
    get addCol() { return helpers.addCol; }, get building() { return helpers.building; }, get sign() { return helpers.sign; },
    get signMesh() { return helpers.signMesh; }, get glow() { return helpers.glow; }, get plight() { return helpers.plight; },
    get closeTerm() { return closeTerminal; }, get lock() { return lock; }, get pause() { return pause; }, get resume() { return resume; }, get startGame() { return startGame; },
    get cameraPosition() { return camPos; }, get limbs() { return limbs; },
    get playerState() { return { getVy: () => vy, setVy: value => { vy = Number(value) || 0; }, getGrounded: () => grounded, setGrounded: value => { grounded = Boolean(value); }, getFaceAngle: () => faceA, setFaceAngle: value => { faceA = Number(value) || 0; } }; },
    get introT() { return introT; }, set introT(value) { introT = Number(value) || 0; },
    get isPaused() { return paused; }, get isTermOpen() { return termOpen; },
    get objectiveElement() { return $('obj'); }, get document() { return documentRef; }, get audioManager() { return audioManager; },
    get flyingCars() { return flyingCarsRecords; }, get rain() { return rain; }, get door() { return door; }, get doorCollider() { return doorCollider; },
    get keycardMarker() { return keycardMarker; }, get terminal() { return terminal; }, get terminalScreen() { return terminalScreen; }, get drone() { return drone; },
    get environment() { return environment; }, get bloomEnabled() { return bloomEnabled; },
    get environmentBuilder() { return environmentBuilder; }, get lightingManager() { return lightingManager; }, get initialEntities() { return initialEntities; },
    setControllers(controllers = {}) {
      playerController = controllers.player || playerController;
      cameraController = controllers.camera || cameraController;
      interactionSystem = controllers.interactions || interactionSystem;
      if (interactionSystem && pendingInteractions.length) {
        for (const args of pendingInteractions.splice(0)) interactionSystem.add(...args);
      }
    },
    setInputManager(manager) { inputManager = manager; }, setRobotRig(factory) { robotRig = factory; },
    setSaveHandler(handler) { saveHandler = typeof handler === 'function' ? handler : () => {}; },
    setExtraObjectivesProvider(provider) { extraObjectivesProvider = typeof provider === 'function' ? provider : () => ''; },
    setSpeedMultiplier(value) { speedMultiplier = Math.max(0.1, Number(value) || 1); },
    setRendererComposer(composer, enabled = true) { rendererComposer = composer; bloomEnabled = Boolean(enabled); rendererService.setComposer?.(composer); },
    setEnvironment(values = {}) { Object.assign(environment, values); },
    setBindings(bindings, options) { inputManager?.setBindings(bindings, options); },
    registerUpdate(callback) { if (typeof callback !== 'function') throw new TypeError('Update task precisa ser função.'); updateTasks.add(callback); return () => updateTasks.delete(callback); },
    addInteraction,
    removeInteraction(entry) {
      if (interactionSystem) return interactionSystem.remove(entry);
      const index = inter.indexOf(entry);
      if (index >= 0) inter.splice(index, 1);
      if (entry?.m) { scene.remove(entry.m); entry.m.geometry?.dispose?.(); entry.m.material?.dispose?.(); }
      return index >= 0;
    },
    addCollider(...args) { return helpers.addCol(...args); },
    removeCollider(collider) { const index = colliders.indexOf(collider); if (index >= 0) colliders.splice(index, 1); },
    toast: showToast, beep, objective: updateObjective, save() { return saveHandler?.(); }, setQ, frame, resize,
  };

  const storyRuntime = {
    get flags() { return F; }, get F() { return F; }, get infoMode() { return infoMode; },
    openInfo, closeInfo: closeTerminal, get introT() { return introT; }, set introT(value) { introT = Number(value) || 0; },
    get npc() { return npc; },
    replaceNPC(value) {
      const next = value?.root || value;
      if (npc && npc !== next) scene.remove(npc);
      npc = next;
    },
    get update() { return storyUpdate; },
  };

  coreRuntime.registerUpdate((_time, dt) => { robotRig?.updatePlayer?.(dt, { paused, termOpen, keys, focus }); });
  function dispose() {
    if (disposed) return false;
    disposed = true;
    updateTasks.clear();
    bootTimers.splice(0).forEach(timer => windowRef.clearTimeout?.(timer));
    qualityElement?.removeEventListener('change', onQualityChange);
    sensitivityElement?.removeEventListener('input', onSensitivityChange);
    narrativeUI.dispose();
    initialEntities.dispose();
    lightingManager.dispose();
    environmentBuilder.dispose();
    return true;
  }
  return { core: coreRuntime, story: storyRuntime, frame, dispose };
}
