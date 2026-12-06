/** Distance-based district streaming with hysteresis, cooldowns and bounded rebuilds. */
export class DistrictStreamer {
  constructor({ worldBuilder, context, player, regions = [], events = null, checkInterval = 0.75, maxBuildsPerTick = 1 } = {}) {
    if (!worldBuilder || !context || !player?.position) throw new TypeError('DistrictStreamer requer WorldBuilder, context e player.');
    this.worldBuilder = worldBuilder;
    this.context = context;
    this.player = player;
    this.events = events;
    this.checkInterval = Math.max(0.15, Number(checkInterval) || 0.75);
    this.maxBuildsPerTick = Math.max(1, Math.floor(maxBuildsPerTick));
    this.elapsed = 0;
    this.regions = new Map();
    this.disposed = false;
    this.unregisterUpdate = null;
    for (const region of regions) this.register(region);
  }

  register(region) {
    if (!region?.name || !Array.isArray(region.builders) || !region.builders.length) throw new TypeError('Região exige name e builders[].');
    const loadRadius = Math.max(1, Number(region.loadRadius) || 160);
    const unloadRadius = Math.max(loadRadius + 1, Number(region.unloadRadius) || loadRadius * 1.25);
    if (this.regions.has(region.name)) throw new Error(`Região duplicada: ${region.name}`);
    this.regions.set(region.name, {
      ...region,
      center: { x: Number(region.center?.x) || 0, z: Number(region.center?.z) || 0 },
      loadRadius,
      unloadRadius,
      loaded: region.builders.every(name => this.worldBuilder.built.has(name)),
      busy: false,
      lastTransition: 0,
    });
    return this;
  }

  /** Load regions around the initial spawn before the first render frame. */
  prime({ maxRegions = Number.POSITIVE_INFINITY } = {}) {
    if (this.disposed) return this;
    const p = this.player.position;
    const nearby = [...this.regions.values()]
      .filter(region => !region.loaded && !region.busy)
      .map(region => ({ region, distance: Math.hypot(p.x - region.center.x, p.z - region.center.z) }))
      .filter(entry => entry.distance <= entry.region.loadRadius)
      .sort((a, b) => a.distance - b.distance);
    let loaded = 0;
    for (const { region } of nearby) {
      if (loaded >= maxRegions) break;
      this.#transition('load', region);
      if (region.loaded) loaded += 1;
    }
    this.events?.emit('stream:primed', { loaded, nearby: nearby.length });
    return this;
  }

  /** Prime nearby regions across browser frames instead of building every region in one task. */
  async primeAsync({ maxRegions = Number.POSITIVE_INFINITY, yieldControl = null, onProgress = null } = {}) {
    if (this.disposed) return this;
    const p = this.player.position;
    const nearby = [...this.regions.values()]
      .filter(region => !region.loaded && !region.busy)
      .map(region => ({ region, distance: Math.hypot(p.x - region.center.x, p.z - region.center.z) }))
      .filter(entry => entry.distance <= entry.region.loadRadius)
      .sort((a, b) => a.distance - b.distance);
    let loaded = 0;
    let processed = 0;
    for (const { region } of nearby) {
      if (processed >= maxRegions || this.disposed) break;
      if (typeof yieldControl === 'function') await yieldControl({ index: processed, total: Math.min(nearby.length, maxRegions), region: region.name });
      if (this.disposed) break;
      this.#transition('load', region);
      processed += 1;
      if (region.loaded) loaded += 1;
      const progress = { loaded, processed, total: nearby.length, region: region.name };
      onProgress?.(progress);
      this.events?.emit('stream:prime-progress', progress);
    }
    this.events?.emit('stream:primed', { loaded, nearby: nearby.length, cooperative: true });
    return this;
  }

  install(registerUpdate) {
    if (this.unregisterUpdate) return this;
    if (typeof registerUpdate !== 'function') throw new TypeError('DistrictStreamer.install requer registerUpdate.');
    this.unregisterUpdate = registerUpdate((_time, dt) => this.update(dt));
    return this;
  }

  update(dt) {
    if (this.disposed || !Number.isFinite(dt) || dt < 0) return;
    this.elapsed += Math.min(dt, 0.25);
    if (this.elapsed < this.checkInterval) return;
    this.elapsed %= this.checkInterval;
    const p = this.player.position;
    const actions = [];
    for (const region of this.regions.values()) {
      if (region.busy) continue;
      const distance = Math.hypot(p.x - region.center.x, p.z - region.center.z);
      if (region.loaded && distance > region.unloadRadius) actions.push({ type: 'unload', region, distance });
      else if (!region.loaded && distance < region.loadRadius) actions.push({ type: 'load', region, distance });
    }
    actions.sort((a, b) => a.distance - b.distance);
    let processed = 0;
    for (const action of actions) {
      if (processed >= this.maxBuildsPerTick) break;
      this.#transition(action.type, action.region);
      processed += 1;
    }
  }

  #transition(type, region) {
    region.busy = true;
    const builtNow = [];
    try {
      if (type === 'load') {
        for (const name of region.builders) {
          if (this.worldBuilder.built.has(name)) continue;
          this.worldBuilder.build(name, this.context);
          builtNow.push(name);
        }
        region.loaded = true;
        region.lastTransition = Date.now();
        this.events?.emit('stream:district-loaded', { district: region.name, builders: [...region.builders] });
      } else {
        const errors = [];
        for (const name of [...region.builders].reverse()) {
          if (!this.worldBuilder.built.has(name)) continue;
          try { this.worldBuilder.dispose(name); }
          catch (error) { errors.push(error); }
        }
        region.loaded = region.builders.every(name => this.worldBuilder.built.has(name));
        region.lastTransition = Date.now();
        if (errors.length) throw new AggregateError(errors, `Falha ao descarregar todos os builders de ${region.name}.`);
        this.events?.emit('stream:district-unloaded', { district: region.name, builders: [...region.builders] });
      }
    } catch (error) {
      if (type === 'load') {
        for (const name of builtNow.reverse()) {
          try { this.worldBuilder.dispose(name); }
          catch (rollbackError) { this.events?.emit('stream:rollback-error', { district: region.name, builder: name, error: rollbackError }); }
        }
      }
      region.loaded = region.builders.every(name => this.worldBuilder.built.has(name));
      this.events?.emit('stream:district-error', { district: region.name, type, error });
      console.error(`[NEXUS] Falha ao ${type === 'load' ? 'carregar' : 'descarregar'} distrito ${region.name}:`, error);
    } finally {
      region.busy = false;
    }
  }

  getStats() {
    return [...this.regions.values()].map(({ name, builders, center, loadRadius, unloadRadius, loaded, busy }) => ({ name, builders: [...builders], center: { ...center }, loadRadius, unloadRadius, loaded, busy }));
  }

  dispose({ unload = false } = {}) {
    if (this.disposed) return false;
    this.disposed = true;
    this.unregisterUpdate?.();
    this.unregisterUpdate = null;
    if (unload) for (const region of [...this.regions.values()].reverse()) {
      for (const name of [...region.builders].reverse()) if (this.worldBuilder.built.has(name)) this.worldBuilder.dispose(name);
      region.loaded = false;
    }
    this.regions.clear();
    return true;
  }
}
