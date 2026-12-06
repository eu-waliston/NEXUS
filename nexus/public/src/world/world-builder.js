import { loadLegacyScripts } from '../core/legacy-loader.js';

/**
 * WorldBuilder — orquestra builders nativos e adaptadores legados em etapas.
 * Um estágio é transacional: se um builder falhar, os distritos já concluídos
 * nesta mesma etapa são descartados em ordem inversa.
 */
export class WorldBuilder {
  constructor({ events = null, target = globalThis.window, loader = loadLegacyScripts } = {}) {
    if (!target) throw new Error('WorldBuilder precisa de um target de navegador.');
    if (typeof loader !== 'function') throw new TypeError('WorldBuilder precisa de um loader válido.');
    this.events = events;
    this.target = target;
    this.loader = loader;
    this.builders = new Map();
    this.built = new Set();
    this.disposers = new Map();
    this.buildContexts = new Map();
    target.NEXUS_WORLD_BUILDERS = {
      register: (name, builder) => this.register(name, builder),
    };
  }

  register(name, builder) {
    if (!name || typeof builder !== 'function') throw new TypeError('Builder inválido.');
    if (this.builders.has(name)) throw new Error(`World builder duplicado: ${name}`);
    this.builders.set(name, builder);
    this.events?.emit('world:builder-registered', { name, kind: 'legacy-or-native' });
    return builder;
  }

  registerModule(name, builder) {
    if (this.builders.has(name)) {
      if (this.builders.get(name) === builder) return builder;
      throw new Error(`World builder duplicado: ${name}`);
    }
    return this.register(name, builder);
  }

  async loadLegacy(paths, onProgress = () => {}) {
    if (!Array.isArray(paths) || paths.some(path => typeof path !== 'string' || !path.trim())) {
      throw new TypeError('WorldBuilder.loadLegacy espera uma lista de caminhos válidos.');
    }
    return this.loader(paths, (path, current, total) => {
      this.events?.emit('legacy:module-loaded', { path, current, total });
      onProgress(path, current, total);
    });
  }

  async buildStage(entries, context = undefined) {
    if (!Array.isArray(entries)) throw new TypeError('WorldBuilder.buildStage espera uma lista de builders.');
    const names = new Set();

    for (const entry of entries) {
      const hasPath = typeof entry?.path === 'string' && Boolean(entry.path.trim());
      const hasBuilder = typeof entry?.build === 'function';
      if (!entry?.name || hasPath === hasBuilder) {
        throw new TypeError('Cada etapa precisa de name e exatamente um path ou build(context).');
      }
      if (names.has(entry.name)) throw new Error(`Builder duplicado na etapa: ${entry.name}`);
      names.add(entry.name);
      if (this.built.has(entry.name)) throw new Error(`Etapa já construída: ${entry.name}`);
      if (hasBuilder) this.registerModule(entry.name, entry.build);
    }

    const paths = entries
      .filter(entry => entry.path && !this.builders.has(entry.name))
      .map(entry => entry.path);
    if (paths.length) await this.loadLegacy(paths);

    for (const entry of entries) {
      if (!this.builders.has(entry.name)) throw new Error(`Builder não registrado após carregamento: ${entry.name}`);
    }

    const completed = [];
    try {
      for (const entry of entries) {
        this.build(entry.name, context);
        completed.push(entry.name);
      }
      this.events?.emit('world:stage-built', { names: entries.map(entry => entry.name) });
      return entries.map(entry => entry.name);
    } catch (error) {
      for (const name of completed.reverse()) {
        try { this.dispose(name); } catch (disposeError) {
          this.events?.emit('world:rollback-error', { name, error: disposeError });
        }
      }
      this.events?.emit('world:stage-error', { names: entries.map(entry => entry.name), error });
      throw error;
    }
  }

  build(name, context = undefined) {
    if (this.built.has(name)) return false;
    const builder = this.builders.get(name);
    if (!builder) throw new Error(`World builder não registrado: ${name}`);
    this.events?.emit('world:builder-started', { name });
    try {
      const result = builder(context);
      if (result && typeof result.then === 'function') {
        throw new TypeError(`Builder ${name} retornou Promise; a construção de distritos deve ser síncrona.`);
      }
      if (typeof result === 'function') this.disposers.set(name, result);
      else if (result && typeof result.dispose === 'function') this.disposers.set(name, () => result.dispose());
      this.buildContexts.set(name, context);
      this.built.add(name);
      this.events?.emit('world:builder-completed', { name });
      return true;
    } catch (error) {
      this.events?.emit('world:builder-error', { name, error });
      throw new Error(`Falha ao construir ${name}: ${error.message}`, { cause: error });
    }
  }

  dispose(name) {
    if (!this.built.has(name)) return false;
    const disposer = this.disposers.get(name);
    if (!disposer) {
      this.events?.emit('world:builder-dispose-unavailable', { name });
      return false;
    }
    try {
      disposer();
    } finally {
      this.disposers.delete(name);
      this.buildContexts.delete(name);
      this.built.delete(name);
      this.events?.emit('world:builder-disposed', { name });
    }
    return true;
  }

  disposeAll() {
    const names = [...this.built].reverse();
    return names.reduce((count, name) => count + Number(this.dispose(name)), 0);
  }

  has(name) { return this.builders.has(name); }
  getRegisteredBuilders() { return [...this.builders.keys()]; }
  getBuiltStages() { return [...this.built]; }
  getStats() {
    return { registered: this.builders.size, built: this.built.size, disposable: this.disposers.size };
  }
}
