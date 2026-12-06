/** AssetRegistry: carrega assets embarcados/externos, compartilha cache e controla descarte. */
export class AssetRegistry {
  constructor({ THREE, embedded = {}, loaderFactory = null, fetchRef = null, resourceManager = null } = {}) {
    if (!THREE) throw new TypeError('AssetRegistry requer Three.js.');
    this.THREE = THREE;
    this.embedded = embedded;
    this.loaderFactory = loaderFactory || (() => new THREE.GLTFLoader());
    this.fetchRef = fetchRef;
    this.resourceManager = resourceManager;
    this.cacheLeases = new Map();
    this.loader = null;
    this.cache = new Map();
    this.pending = new Map();
    this.disposed = false;
  }

  #getLoader() {
    if (this.disposed) throw new Error('AssetRegistry já foi descartado.');
    if (!this.loader) this.loader = this.loaderFactory();
    if (!this.loader?.parse) throw new Error('GLTFLoader.parse indisponível.');
    return this.loader;
  }

  #toArrayBuffer(value) {
    if (value instanceof ArrayBuffer) return value;
    if (ArrayBuffer.isView(value)) return value.buffer.slice(value.byteOffset, value.byteOffset + value.byteLength);
    if (typeof value !== 'string') throw new TypeError('Asset GLTF embarcado possui formato inválido.');
    if (value.trimStart().startsWith('{')) return value;
    const raw = typeof atob === 'function' ? atob(value) : Buffer.from(value, 'base64').toString('binary');
    const bytes = new Uint8Array(raw.length);
    for (let index = 0; index < raw.length; index += 1) bytes[index] = raw.charCodeAt(index);
    return bytes.buffer;
  }

  parse(source, resourcePath = '') {
    return new Promise((resolve, reject) => {
      try { this.#getLoader().parse(this.#toArrayBuffer(source), resourcePath, resolve, reject); }
      catch (error) { reject(error); }
    });
  }

  loadEmbedded(pack, name, { clone = false } = {}) {
    const source = this.embedded?.[pack]?.[name];
    if (!source) return Promise.reject(new Error(`Asset embarcado não encontrado: ${pack}.${name}`));
    const key = `embedded:${pack}:${name}`;
    return this.#loadCached(key, () => this.parse(source)).then(gltf => clone ? this.cloneGLTF(gltf) : gltf);
  }

  loadURL(url, { clone = false, credentials = 'same-origin' } = {}) {
    if (typeof url !== 'string' || !/^https?:\/\//i.test(url)) return Promise.reject(new TypeError('URL GLTF inválida.'));
    const key = `url:${url}`;
    return this.#loadCached(key, async () => {
      if (!this.fetchRef) throw new Error('fetch indisponível para carregar asset remoto.');
      const response = await this.fetchRef(url, { mode: 'cors', credentials });
      if (!response.ok) throw new Error(`Falha HTTP ${response.status} ao carregar ${url}`);
      const buffer = await response.arrayBuffer();
      return this.parse(buffer, new URL('.', url).href);
    }).then(gltf => clone ? this.cloneGLTF(gltf) : gltf);
  }

  async loadOptionalURL(url) {
    try { return await this.loadURL(url, { clone: false }); }
    catch (error) { return { available: false, error }; }
  }

  #loadCached(key, factory) {
    if (this.cache.has(key)) return Promise.resolve(this.cache.get(key));
    if (this.pending.has(key)) return this.pending.get(key);
    const pending = Promise.resolve().then(factory).then(value => {
      if (this.disposed) { this.disposeGLTF(value); throw new Error('AssetRegistry foi descartado durante o carregamento.'); }
      this.cache.set(key, value);
      if (this.resourceManager && value?.scene) this.cacheLeases.set(key, this.resourceManager.retainObjectTree(value.scene, `asset-cache:${key}`));
      this.pending.delete(key);
      return value;
    }, error => { this.pending.delete(key); throw error; });
    this.pending.set(key, pending);
    return pending;
  }

  cloneGLTF(gltf) {
    if (!gltf?.scene) throw new TypeError('GLTF sem scene para clonar.');
    const cloneScene = this.THREE.SkeletonUtils?.clone
      ? this.THREE.SkeletonUtils.clone(gltf.scene)
      : gltf.scene.clone(true);
    return { ...gltf, scene: cloneScene, animations: [...(gltf.animations || [])] };
  }

  disposeGLTF(gltf) {
    if (!gltf?.scene) return;
    gltf.scene.traverse?.(object => {
      object.geometry?.dispose?.();
      const materials = Array.isArray(object.material) ? object.material : [object.material];
      materials.filter(Boolean).forEach(material => {
        for (const value of Object.values(material)) if (value?.isTexture) value.dispose?.();
        material.dispose?.();
      });
    });
  }

  getStats() { return { cached: this.cache.size, pending: this.pending.size, disposed: this.disposed }; }

  dispose() {
    if (this.disposed) return false;
    this.disposed = true;
    for (const [key, value] of this.cache) {
      const lease = this.cacheLeases.get(key);
      if (lease) lease.release();
      else this.disposeGLTF(value);
    }
    this.cache.clear();
    this.cacheLeases.clear();
    this.pending.clear();
    this.loader = null;
    return true;
  }
}
