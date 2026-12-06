/**
 * QuestSystem — estado, progressão e recompensas das missões secundárias.
 * A camada visual é injetada pelo runtime para manter este módulo testável.
 */
export class QuestSystem {
  constructor({ definitions, runtime, events = null }) {
    if (!definitions || typeof definitions !== 'object') throw new TypeError('QuestSystem precisa de definitions.');
    if (!runtime) throw new TypeError('QuestSystem precisa de runtime.');
    this.definitions = definitions;
    this.runtime = runtime;
    this.events = events;
    this.markers = [];
    this.interactions = [];
    this.completeHandler = null;
    this.startHandler = null;
    this.disposeObjectiveWrapper = null;
    this.initialized = false;
  }

  initialize() {
    if (this.initialized) return this;
    const state = this.runtime.state;
    state.sideQuests ||= {};

    this.#createMarkers();
    Object.keys(this.definitions).forEach(id => this.#syncMarkers(id));
    this.disposeObjectiveWrapper = this.runtime.wrapObjective?.(() => this.renderObjective()) || null;

    if (typeof window !== 'undefined') {
      this.completeHandler = id => this.complete(id);
      this.startHandler = id => this.start(id);
      window.__nexusQuestComplete = this.completeHandler;
      window.__nexusQuestStart = this.startHandler;
    }

    this.initialized = true;
    this.events?.emit('quests:initialized', { ids: Object.keys(this.definitions) });
    return this;
  }

  getState(id) {
    if (!this.definitions[id]) throw new RangeError(`Missão desconhecida: ${id}`);
    const root = this.runtime.state.sideQuests;
    const state = root[id] ||= { status: 'locked', found: [] };
    state.status ||= 'locked';
    state.found ||= [];
    return state;
  }

  getProgress(id) {
    const definition = this.definitions[id];
    const state = this.getState(id);
    return {
      id,
      name: definition.name,
      status: state.status,
      found: state.found?.length || 0,
      total: definition.count,
      reward: definition.reward,
    };
  }

  start(id) {
    const definition = this.definitions[id];
    if (!definition) return false;
    const state = this.getState(id);

    if (state.status === 'done') {
      this.runtime.toast(`Você já concluiu: ${definition.name}.`);
      return false;
    }
    if (state.status === 'active') {
      this.runtime.toast(`${definition.name}: ${(state.found || []).length}/${definition.count} registros.`);
      return true;
    }

    state.status = 'active';
    state.found ||= [];
    this.#syncMarkers(id);
    this.runtime.toast(
      `Nova missão: ${definition.name}. ` +
      (id === 'industry'
        ? 'Abra as três válvulas da Zona Industrial.'
        : `Encontre ${definition.count} ${definition.log.toLowerCase()}.`),
    );
    this.events?.emit('quest:started', { id, definition });

    if (id === 'industry' && (this.runtime.flags.valves || 0) >= 3) this.complete(id);
    this.runtime.objective();
    this.runtime.save();
    return true;
  }

  collect(id, key) {
    const definition = this.definitions[id];
    if (!definition) return false;
    const state = this.getState(id);
    if (state.status !== 'active' || state.found.includes(key)) return false;

    state.found.push(key);
    const marker = this.markers.find(item => item.id === id && item.key === key);
    if (marker) marker.mesh.visible = false;

    this.runtime.beep(760 + state.found.length * 90, .14, 'triangle', .07);
    this.runtime.toast(`${definition.log}: ${state.found.length}/${definition.count}`);
    this.events?.emit('quest:progress', this.getProgress(id));

    if (state.found.length >= definition.count) this.complete(id);
    else {
      this.runtime.objective();
      this.runtime.save();
    }
    return true;
  }

  complete(id) {
    const definition = this.definitions[id];
    if (!definition) return false;
    const state = this.getState(id);
    if (state.status !== 'active') return false;

    state.status = 'done';
    this.#syncMarkers(id);
    const campaign = this.runtime.state;
    campaign.cr = (campaign.cr || 0) + definition.reward;
    campaign.inv ||= {};
    const record = `Registro: ${definition.name}`;
    campaign.inv[record] = (campaign.inv[record] || 0) + 1;

    this.runtime.toast(`Missão concluída: ${definition.name} · +${definition.reward} créditos.`);
    this.runtime.objective();
    this.runtime.save();
    this.events?.emit('quest:completed', this.getProgress(id));
    return true;
  }

  renderObjective() {
    const activeId = Object.keys(this.definitions).find(id => this.getState(id).status === 'active');
    if (!activeId) return;
    const definition = this.definitions[activeId];
    const state = this.getState(activeId);
    const current = activeId === 'industry' ? (this.runtime.flags.valves || 0) : state.found.length;
    const target = this.runtime.objectiveElement;
    if (target) {
      const row = document.createElement('div');
      row.style.color = '#00e5ff';
      row.textContent = `MISSÃO: ${definition.name} · ${current}/${definition.count}`;
      target.appendChild(row);
    }
  }

  reset() {
    this.runtime.state.sideQuests = {};
    this.markers.forEach(({ mesh }) => { mesh.visible = false; });
    this.runtime.objective();
    this.runtime.save();
    this.events?.emit('quests:reset', {});
  }

  getAllProgress() {
    return Object.keys(this.definitions).map(id => this.getProgress(id));
  }

  #syncMarkers(id) {
    const state = this.getState(id);
    this.markers
      .filter(marker => marker.id === id)
      .forEach(marker => {
        marker.mesh.visible = state.status === 'active' && !state.found.includes(marker.key);
      });
  }

  dispose() {
    this.markers.forEach(({ mesh }) => {
      this.runtime.scene?.remove(mesh);
      mesh.geometry?.dispose?.();
      if (Array.isArray(mesh.material)) mesh.material.forEach(material => material.dispose?.());
      else mesh.material?.dispose?.();
    });
    this.markers.length = 0;
    this.disposeObjectiveWrapper?.();
    this.disposeObjectiveWrapper = null;
    if (typeof this.runtime.removeInteraction === 'function') this.interactions.forEach(item => this.runtime.removeInteraction(item));
    this.interactions.length = 0;
    if (typeof window !== 'undefined') {
      if (window.__nexusQuestComplete === this.completeHandler) delete window.__nexusQuestComplete;
      if (window.__nexusQuestStart === this.startHandler) delete window.__nexusQuestStart;
    }
    this.initialized = false;
    this.events?.emit('quests:disposed', {});
  }

  #createMarkers() {
    const THREE = this.runtime.THREE;
    const scene = this.runtime.scene;
    if (!THREE || !scene || !this.runtime.addInteraction) return;

    Object.entries(this.definitions).forEach(([id, definition]) => {
      (definition.items || []).forEach(([x, z], index) => {
        const color = id === 'market' ? 0x00e5ff : id === 'industry' ? 0xfcee0a : 0xff7a1a;
        const material = new THREE.MeshStandardMaterial({
          color, emissive: color, emissiveIntensity: .55, metalness: .65, roughness: .3,
        });
        const mesh = new THREE.Mesh(new THREE.OctahedronGeometry(.28, 0), material);
        mesh.position.set(x, .95, z);
        mesh.visible = false;
        scene.add(mesh);

        const key = `node-${index + 1}`;
        const marker = { id, key, mesh };
        this.markers.push(marker);
        const interaction = this.runtime.addInteraction(
          x, z, 2.15, `Coletar ${definition.log}`,
          () => this.collect(id, key), 0,
          () => {
            const state = this.getState(id);
            return state.status === 'active' && !state.found.includes(key);
          },
          1.65,
        );
        if (interaction) this.interactions.push(interaction);
      });
    });
  }
}
