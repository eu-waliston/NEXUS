/** Generic keyed pool with deterministic reset/destroy hooks and hard idle limits. */
export class ObjectPool {
  constructor({ create, reset = () => {}, destroy = () => {}, maxIdlePerKey = 8, events = null, name = 'pool' } = {}) {
    if (typeof create !== 'function') throw new TypeError('ObjectPool requer create().');
    this.createItem = create;
    this.resetItem = reset;
    this.destroyItem = destroy;
    this.maxIdlePerKey = Math.max(0, Math.floor(maxIdlePerKey));
    this.events = events;
    this.name = name;
    this.available = new Map();
    this.active = new Set();
    this.created = 0;
    this.reused = 0;
    this.released = 0;
    this.destroyed = 0;
    this.disposed = false;
  }

  acquire(key = 'default', ...args) {
    if (this.disposed) throw new Error(`${this.name} já foi descartado.`);
    const bucket = this.available.get(key) || [];
    let item = bucket.pop();
    const wasReused = item !== undefined;
    if (bucket.length) this.available.set(key, bucket); else this.available.delete(key);
    if (item === undefined) {
      item = this.createItem(key, ...args);
      this.created += 1;
    } else {
      this.reused += 1;
      this.resetItem(item, key, ...args);
    }
    this.active.add(item);
    this.events?.emit('pool:acquired', { pool: this.name, key, reused: wasReused });
    return item;
  }

  release(key, item) {
    if (this.disposed || !this.active.has(item)) return false;
    this.active.delete(item);
    this.released += 1;
    const bucket = this.available.get(key) || [];
    const pooled = bucket.length < this.maxIdlePerKey;
    if (!pooled) {
      this.destroyItem(item, key);
      this.destroyed += 1;
    } else {
      this.resetItem(item, key, { pooling: true, phase: 'release' });
      bucket.push(item);
      this.available.set(key, bucket);
    }
    this.events?.emit('pool:released', { pool: this.name, key, pooled, idle: bucket.length });
    return true;
  }

  destroy(item, key = 'default') {
    if (!this.active.delete(item)) {
      const bucket = this.available.get(key) || [];
      const index = bucket.indexOf(item);
      if (index < 0) return false;
      bucket.splice(index, 1);
      if (!bucket.length) this.available.delete(key);
    }
    this.destroyItem(item, key);
    this.destroyed += 1;
    return true;
  }

  getStats() {
    const idle = [...this.available.values()].reduce((sum, bucket) => sum + bucket.length, 0);
    return { name: this.name, active: this.active.size, idle, created: this.created, reused: this.reused, released: this.released, destroyed: this.destroyed, disposed: this.disposed };
  }

  dispose() {
    if (this.disposed) return false;
    this.disposed = true;
    for (const [key, bucket] of this.available) for (const item of bucket) { this.destroyItem(item, key); this.destroyed += 1; }
    for (const item of this.active) { this.destroyItem(item, 'active'); this.destroyed += 1; }
    this.available.clear();
    this.active.clear();
    return true;
  }
}
