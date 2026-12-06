import { ObjectPool } from '../../systems/lifecycle/object-pool.js';

/** VehicleRegistry: one registry for active records plus bounded pools for reusable roots. */
export class VehicleRegistry {
  constructor({ events = null, maxPooledPerCategory = 12 } = {}) {
    this.events = events;
    this.collections = new Map();
    this.membership = new WeakMap();
    this.poolKeys = new WeakMap();
    this.recordReset = new WeakMap();
    this.pools = new Map();
    this.maxPooledPerCategory = Math.max(0, Math.floor(maxPooledPerCategory));
  }

  #pool(category) {
    if (!this.pools.has(category)) this.pools.set(category, new ObjectPool({
      name: `vehicles:${category}`,
      create: (_key, options) => options.factory(),
      reset: (record, _key, options = {}) => {
        if (typeof options.reset === 'function') this.recordReset.set(record, options.reset);
        const reset = this.recordReset.get(record);
        reset?.(record, options);
      },
      destroy: record => { record?.g?.removeFromParent?.(); record?.g?.clear?.(); },
      maxIdlePerKey: this.maxPooledPerCategory,
      events: this.events,
    }));
    return this.pools.get(category);
  }

  acquireRecord(category, factory, reset = null) {
    if (!category || typeof category !== 'string') throw new TypeError('A categoria do veículo é obrigatória.');
    if (typeof factory !== 'function') throw new TypeError('acquireRecord exige factory().');
    const record = this.#pool(category).acquire(category, { factory, reset });
    if (typeof reset === 'function') this.recordReset.set(record, reset);
    if (!record?.g) throw new TypeError(`Factory de ${category} retornou um registro sem raiz 3D.`);
    this.poolKeys.set(record, category);
    return record;
  }

  registerMany(category, vehicles, metadata = {}) {
    if (!category || typeof category !== 'string') throw new TypeError('A categoria do veículo é obrigatória.');
    if (!Array.isArray(vehicles)) throw new TypeError(`A coleção ${category} precisa ser um array.`);
    const current = this.collections.get(category) || [];
    const seen = new Set(current);
    let added = 0;
    for (const vehicle of vehicles) {
      if (!vehicle || typeof vehicle !== 'object') continue;
      if (!vehicle.g || typeof vehicle.g !== 'object') throw new TypeError(`Veículo sem raiz 3D na coleção ${category}.`);
      if (seen.has(vehicle)) continue;
      seen.add(vehicle);
      this.membership.set(vehicle, { category, ...metadata });
      added += 1;
      current.push(vehicle);
    }
    this.collections.set(category, current);
    if (added) this.events?.emit('vehicles:registered', { category, count: current.length, added, vehicles: vehicles.filter(vehicle => seen.has(vehicle)) });
    return () => this.unregisterMany(category, vehicles);
  }

  register(category, vehicle, metadata = {}) {
    this.registerMany(category, [vehicle], metadata);
    return vehicle;
  }

  unregisterMany(category, vehicles) {
    const current = this.collections.get(category);
    if (!current) return 0;
    const remove = new Set(vehicles);
    const kept = current.filter(vehicle => !remove.has(vehicle));
    const removedVehicles = current.filter(vehicle => remove.has(vehicle));
    const removed = current.length - kept.length;
    if (!removed) return 0;
    if (kept.length) this.collections.set(category, kept);
    else this.collections.delete(category);
    this.events?.emit('vehicles:unregistered', { category, count: removed, vehicles: removedVehicles });
    for (const vehicle of removedVehicles) {
      const remainsRegistered = [...this.collections.values()].some(items => items.includes(vehicle));
      if (remainsRegistered) continue;
      this.membership.delete(vehicle);
      const poolKey = this.poolKeys.get(vehicle);
      if (poolKey) {
        vehicle.g.visible = false;
        vehicle.g.removeFromParent?.();
        this.pools.get(poolKey)?.release(poolKey, vehicle);
      }
    }
    this.events?.emit('vehicles:unregistered-complete', { category, count: removed });
    return removed;
  }

  getCollection(category) { return [...(this.collections.get(category) || [])]; }
  getAll() {
    const result = [], seen = new Set();
    for (const vehicles of this.collections.values()) for (const vehicle of vehicles) if (!seen.has(vehicle)) { seen.add(vehicle); result.push(vehicle); }
    return result;
  }
  getAssetRoots() { return this.getAll().filter(vehicle => vehicle.g).map(vehicle => vehicle); }
  getMetadata(vehicle) { return this.membership.get(vehicle) || null; }
  getStats() {
    const categories = Object.fromEntries([...this.collections].map(([name, vehicles]) => [name, vehicles.length]));
    const pools = Object.fromEntries([...this.pools].map(([name, pool]) => [name, pool.getStats()]));
    return { total: this.getAll().length, categories, assetRoots: this.getAssetRoots().length, pools };
  }
  clear() {
    const previous = this.getStats();
    this.collections.clear();
    for (const pool of this.pools.values()) pool.dispose();
    this.pools.clear();
    this.events?.emit('vehicles:cleared', previous);
  }
}
