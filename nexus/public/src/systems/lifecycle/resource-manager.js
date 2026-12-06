/**
 * ResourceManager — ownership/ref-counting for GPU resources.
 * A resource is disposed only after the last tracked owner releases it.
 */
export class ResourceManager {
  constructor({ events = null, onError = null } = {}) {
    this.events = events;
    this.onError = onError || ((error, resource) => console.warn('[NEXUS] Falha ao descartar recurso:', resource, error));
    this.records = new Map();
    this.leases = new Map();
    this.nextLeaseId = 1;
    this.disposedCount = 0;
    this.disposed = false;
  }

  #kind(resource) {
    if (resource?.isBufferGeometry) return 'geometry';
    if (resource?.isMaterial) return 'material';
    if (resource?.isTexture) return 'texture';
    if (resource?.isWebGLRenderTarget) return 'renderTarget';
    if (resource?.isSkeleton) return 'skeleton';
    return 'resource';
  }

  #estimateBytes(resource, kind) {
    try {
      if (kind === 'geometry') {
        let bytes = 0;
        for (const attribute of Object.values(resource.attributes || {})) bytes += attribute.array?.byteLength || 0;
        bytes += resource.index?.array?.byteLength || 0;
        return bytes;
      }
      if (kind === 'texture') {
        const image = resource.image || resource.source?.data;
        const width = Number(image?.width || image?.videoWidth || 0);
        const height = Number(image?.height || image?.videoHeight || 0);
        return width > 0 && height > 0 ? width * height * 4 : 0;
      }
      return 0;
    } catch { return 0; }
  }

  #retain(resource, owner) {
    if (!resource || typeof resource !== 'object' || typeof resource.dispose !== 'function') return null;
    let record = this.records.get(resource);
    if (!record) {
      const kind = this.#kind(resource);
      record = { resource, kind, refs: 0, owners: new Map(), bytes: this.#estimateBytes(resource, kind) };
      this.records.set(resource, record);
    }
    record.refs += 1;
    record.owners.set(owner, (record.owners.get(owner) || 0) + 1);
    return record;
  }

  #release(resource, owner) {
    const record = this.records.get(resource);
    if (!record) return false;
    const ownerRefs = record.owners.get(owner) || 0;
    if (ownerRefs <= 1) record.owners.delete(owner);
    else record.owners.set(owner, ownerRefs - 1);
    record.refs = Math.max(0, record.refs - 1);
    if (record.refs > 0) return true;
    this.records.delete(resource);
    try {
      resource.dispose();
      this.disposedCount += 1;
      this.events?.emit('resources:disposed', { kind: record.kind, bytes: record.bytes });
    } catch (error) { this.onError(error, resource); }
    return true;
  }

  #createLease(resources, owner) {
    if (this.disposed) throw new Error('ResourceManager já foi descartado.');
    const unique = [...new Set(resources)].filter(Boolean);
    const retained = unique.map(resource => this.#retain(resource, owner)).filter(Boolean);
    const id = this.nextLeaseId++;
    let active = true;
    const lease = {
      id,
      owner,
      size: retained.length,
      release: () => {
        if (!active) return false;
        active = false;
        this.leases.delete(id);
        for (const record of retained.reverse()) this.#release(record.resource, owner);
        return true;
      },
    };
    this.leases.set(id, lease);
    return lease;
  }

  retainResource(resource, owner = 'anonymous') {
    if (this.disposed) throw new Error('ResourceManager já foi descartado.');
    const lease = this.#createLease([resource], owner);
    return () => lease.release();
  }

  collectObjectResources(root) {
    const resources = new Set();
    const seen = new Set();
    const visitValue = value => {
      if (!value || typeof value !== 'object' || seen.has(value)) return;
      seen.add(value);
      if (value.isTexture || value.isBufferGeometry || value.isWebGLRenderTarget || value.isSkeleton) {
        resources.add(value);
        if (value.isWebGLRenderTarget && value.texture) resources.add(value.texture);
        return;
      }
      if (value.isMaterial) {
        resources.add(value);
        for (const [key, nested] of Object.entries(value)) if (key !== 'parent') visitValue(nested);
        return;
      }
      if (Array.isArray(value)) { value.forEach(visitValue); return; }
      // Material uniforms may contain textures nested in { value: ... } records.
      if (value.value !== undefined) visitValue(value.value);
      if (value.uniforms) visitValue(value.uniforms);
      if (value.isMaterial) return;
      if (value instanceof Map) { value.forEach(visitValue); return; }
      if (value instanceof Set) { value.forEach(visitValue); return; }
    };
    const visitObject = object => {
      if (!object || typeof object !== 'object') return;
      if (object.geometry) resources.add(object.geometry);
      if (object.skeleton?.boneTexture) resources.add(object.skeleton.boneTexture);
      if (Array.isArray(object.material)) object.material.forEach(visitValue);
      else visitValue(object.material);
      if (object.customDepthMaterial) visitValue(object.customDepthMaterial);
      if (object.customDistanceMaterial) visitValue(object.customDistanceMaterial);
      if (object.background?.isTexture) resources.add(object.background);
      if (object.environment?.isTexture) resources.add(object.environment);
    };
    if (typeof root?.traverse === 'function') root.traverse(visitObject);
    else visitObject(root);
    return resources;
  }

  retainObjectTree(root, owner = 'scene-object') {
    return this.#createLease(this.collectObjectResources(root), owner);
  }

  releaseOwner(owner) {
    let released = 0;
    for (const lease of [...this.leases.values()]) {
      if (lease.owner === owner) released += Number(lease.release());
    }
    return released;
  }

  getStats() {
    const byType = { geometry: 0, material: 0, texture: 0, renderTarget: 0, skeleton: 0, resource: 0 };
    let estimatedBytes = 0;
    for (const record of this.records.values()) {
      byType[record.kind] = (byType[record.kind] || 0) + 1;
      estimatedBytes += record.bytes;
    }
    return {
      tracked: this.records.size,
      leases: this.leases.size,
      estimatedBytes,
      estimatedMB: Number((estimatedBytes / 1048576).toFixed(2)),
      disposed: this.disposedCount,
      owners: new Set([...this.records.values()].flatMap(record => [...record.owners.keys()])).size,
      byType,
      isDisposed: this.disposed,
    };
  }

  dispose() {
    if (this.disposed) return false;
    this.disposed = true;
    for (const lease of [...this.leases.values()].reverse()) lease.release();
    // Defensive cleanup: every tracked resource should have reached zero through its leases.
    for (const record of [...this.records.values()]) {
      this.records.delete(record.resource);
      try { record.resource.dispose(); this.disposedCount += 1; }
      catch (error) { this.onError(error, record.resource); }
    }
    return true;
  }
}
