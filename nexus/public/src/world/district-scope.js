/** Lifecycle scope: owns scene roots, resource leases, colliders, interactions and updates created by one district. */
function disposeTreeFallback(root) {
  root?.traverse?.(child => {
    child.geometry?.dispose?.();
    const materials = Array.isArray(child.material) ? child.material : [child.material];
    for (const material of materials.filter(Boolean)) {
      for (const value of Object.values(material)) if (value?.isTexture) value.dispose?.();
      material.dispose?.();
    }
  });
}

export function beginDistrictScope(context, name) {
  if (!context?.scene || !Array.isArray(context.scene.children)) throw new TypeError(`Distrito ${name} precisa de context.scene.`);
  const scene = context.scene;
  const resourceManager = context.resourceManager || null;
  const baseline = {
    scene: new Set(scene.children),
    colliders: new Set(context.colliders || []),
    occ: new Set(context.occ || []),
    interactions: new Set(context.interactions || []),
    body: new Set(context.document?.body?.children || []),
  };
  const disposers = [];
  const trackedRoots = new Set();
  const leases = [];
  let disposed = false;

  const trackObject = (object, label = 'object') => {
    if (!object || trackedRoots.has(object)) return object;
    trackedRoots.add(object);
    if (resourceManager) leases.push(resourceManager.retainObjectTree(object, `district:${name}:${label}`));
    return object;
  };

  const capture = () => {
    for (const object of scene.children) if (!baseline.scene.has(object)) trackObject(object, object.name || object.type || 'scene-root');
    return trackedRoots.size;
  };

  return {
    name,
    registerDispose(disposer) { if (typeof disposer === 'function') disposers.push(disposer); return disposer; },
    registerUpdate(callback) { const off = context.registerUpdate(callback); disposers.push(off); return off; },
    trackObject,
    capture,
    getStats() { return { name, trackedRoots: trackedRoots.size, leases: leases.length, disposers: disposers.length, disposed }; },
    dispose() {
      if (disposed) return false;
      disposed = true;
      capture();
      for (const disposer of disposers.splice(0).reverse()) {
        try { disposer(); }
        catch (error) { context.events?.emit('district:dispose-error', { name, error }); }
      }
      const addedRoots = scene.children.filter(object => !baseline.scene.has(object));
      for (const object of addedRoots.reverse()) scene.remove(object);
      for (const [collection, saved] of [[context.colliders, baseline.colliders], [context.occ, baseline.occ], [context.interactions, baseline.interactions]]) {
        if (Array.isArray(collection)) for (let index = collection.length - 1; index >= 0; index -= 1) if (!saved.has(collection[index])) collection.splice(index, 1);
      }
      const body = context.document?.body;
      if (body) [...body.children].forEach(node => { if (!baseline.body.has(node)) node.remove(); });
      if (resourceManager) {
        for (const lease of leases.splice(0).reverse()) lease.release();
      } else {
        for (const object of trackedRoots) disposeTreeFallback(object);
      }
      trackedRoots.clear();
      context.events?.emit('district:disposed', { name });
      return true;
    },
  };
}
