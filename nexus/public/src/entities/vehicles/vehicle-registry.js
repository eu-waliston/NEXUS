/**
 * VehicleRegistry — fonte única dos veículos do mundo.
 * Cada veículo mantém seu objeto de gameplay; o registry somente classifica,
 * deduplica e disponibiliza as raízes 3D para loaders e sistemas.
 */
export class VehicleRegistry {
  constructor({ events = null } = {}) {
    this.events = events;
    this.collections = new Map();
    this.membership = new WeakMap();
  }

  registerMany(category, vehicles, metadata = {}) {
    if (!category || typeof category !== 'string') throw new TypeError('A categoria do veículo é obrigatória.');
    if (!Array.isArray(vehicles)) throw new TypeError(`A coleção ${category} precisa ser um array.`);
    const current = this.collections.get(category) || [];
    const seen = new Set(current);
    let added = 0;
    for (const vehicle of vehicles) {
      if (!vehicle || typeof vehicle !== 'object') continue;
      if (!vehicle.g || typeof vehicle.g !== 'object') {
        throw new TypeError(`Veículo sem raiz 3D na coleção ${category}.`);
      }
      if (seen.has(vehicle)) continue;
      seen.add(vehicle);
      current.push(vehicle);
      this.membership.set(vehicle, { category, ...metadata });
      added += 1;
    }
    this.collections.set(category, current);
    if (added) this.events?.emit('vehicles:registered', { category, count: current.length, added });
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
    const removed = current.length - kept.length;
    for (const vehicle of remove) {
      const remainsRegistered = [...this.collections.values()].some(items => items.includes(vehicle));
      if (!remainsRegistered) this.membership.delete(vehicle);
    }
    if (kept.length) this.collections.set(category, kept);
    else this.collections.delete(category);
    if (removed) this.events?.emit('vehicles:unregistered', { category, count: removed });
    return removed;
  }

  getCollection(category) { return [...(this.collections.get(category) || [])]; }

  getAll() {
    const result = [];
    const seen = new Set();
    for (const vehicles of this.collections.values()) {
      for (const vehicle of vehicles) {
        if (seen.has(vehicle)) continue;
        seen.add(vehicle);
        result.push(vehicle);
      }
    }
    return result;
  }

  getAssetRoots() { return this.getAll().filter(vehicle => vehicle.g).map(vehicle => vehicle); }
  getMetadata(vehicle) { return this.membership.get(vehicle) || null; }

  getStats() {
    const categories = Object.fromEntries([...this.collections].map(([name, vehicles]) => [name, vehicles.length]));
    return {
      total: this.getAll().length,
      categories,
      assetRoots: this.getAssetRoots().length,
    };
  }

  clear() {
    const previous = this.getStats();
    this.collections.clear();
    this.events?.emit('vehicles:cleared', previous);
  }
}
