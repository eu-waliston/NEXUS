/** WorldBuilder nativo: registra e executa apenas builders ES Modules. */
export class WorldBuilder {
  constructor({ events = null } = {}) {
    this.events = events;
    this.builders = new Map();
    this.built = new Set();
    this.disposers = new Map();
    this.buildContexts = new Map();
  }

  register(name, builder) {
    if (!name || typeof builder !== 'function') throw new TypeError('Builder inválido.');
    if (this.builders.has(name)) throw new Error(`World builder duplicado: ${name}`);
    this.builders.set(name, builder);
    this.events?.emit('world:builder-registered', { name, kind: 'esm' });
    return builder;
  }

  registerModule(name, builder) {
    if (this.builders.has(name)) {
      if (this.builders.get(name) === builder) return builder;
      throw new Error(`World builder duplicado: ${name}`);
    }
    return this.register(name, builder);
  }

  async buildStage(entries, context, { yieldControl = null, onProgress = null } = {}) {
    if (!Array.isArray(entries)) throw new TypeError('buildStage espera uma lista de builders.');
    const names = new Set();
    for (const entry of entries) {
      if (!entry?.name || typeof entry.build !== 'function' || 'path' in entry) {
        throw new TypeError('Cada etapa exige { name, build(context) } sem caminhos legados.');
      }
      if (names.has(entry.name)) throw new Error(`Builder duplicado na etapa: ${entry.name}`);
      if (this.built.has(entry.name)) throw new Error(`Etapa já construída: ${entry.name}`);
      names.add(entry.name);
      this.registerModule(entry.name, entry.build);
    }
    const completed = [];
    try {
      for (let index = 0; index < entries.length; index += 1) {
        const entry = entries[index];
        // Yield between expensive builders so the browser can paint the boot screen.
        if (typeof yieldControl === 'function') await yieldControl({ index, total: entries.length, name: entry.name });
        this.build(entry.name, context);
        completed.push(entry.name);
        const progress = { index: index + 1, total: entries.length, name: entry.name };
        onProgress?.(progress);
        this.events?.emit('world:stage-progress', progress);
      }
      this.events?.emit('world:stage-built', { names: entries.map(entry => entry.name) });
      return [...names];
    } catch (error) {
      for (const name of completed.reverse()) {
        try { this.dispose(name); } catch (disposeError) { this.events?.emit('world:rollback-error', { name, error: disposeError }); }
      }
      this.events?.emit('world:stage-error', { names: [...names], error });
      throw error;
    }
  }

  build(name, context) {
    if (this.built.has(name)) return false;
    const builder = this.builders.get(name);
    if (!builder) throw new Error(`World builder não registrado: ${name}`);
    this.events?.emit('world:builder-started', { name });
    try {
      const result = builder(context);
      if (result && typeof result.then === 'function') throw new TypeError(`Builder ${name} retornou Promise; use preload fora do build.`);
      const dispose = typeof result === 'function' ? result : result?.dispose?.bind(result);
      if (dispose) this.disposers.set(name, dispose);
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
    try { this.disposers.get(name)?.(); }
    finally {
      this.disposers.delete(name); this.buildContexts.delete(name); this.built.delete(name);
      this.events?.emit('world:builder-disposed', { name });
    }
    return true;
  }
  disposeAll() { return [...this.built].reverse().reduce((count, name) => count + Number(this.dispose(name)), 0); }
  has(name) { return this.builders.has(name); }
  getRegisteredBuilders() { return [...this.builders.keys()]; }
  getBuiltStages() { return [...this.built]; }
  getStats() { return { registered: this.builders.size, built: this.built.size, disposable: this.disposers.size }; }
}
