import { beginDistrictScope } from '../district-scope.js';

/** Kenney Retro Urban Kit: props carregados pelo AssetRegistry, sem builder global. */
export function build(context) {
  const scope = beginDistrictScope(context, 'kenney-props');
  const placements = context.data.kenneyPropPlacement || {};
  const jobs = [];
  let disposed = false;
  const H = Math.PI / 2;
  const glow = context.glow;
  for (const [name, entries] of Object.entries(placements)) {
    jobs.push(context.assetRegistry.loadEmbedded('KA', name).then(gltf => {
      if (disposed) return;
      gltf.scene.traverse(object => {
        if (!object.isMesh || !object.material) return;
        const normalize = material => {
          const copy = material.clone();
          if (copy.map) { copy.map.magFilter = context.THREE.NearestFilter; copy.map.encoding = context.THREE.sRGBEncoding; }
          return new context.THREE.MeshStandardMaterial({ map: copy.map || null, color: 0x8a9bc8, roughness: .8, metalness: .15, emissive: 0xffffff, emissiveMap: copy.map || null, emissiveIntensity: .3 });
        };
        object.material = Array.isArray(object.material) ? object.material.map(normalize) : normalize(object.material);
      });
      for (const [x, z, scale, rotation = 0, collidable = 0, glowType = 0] of entries) {
        if (disposed) break;
        const object = context.assetRegistry.cloneGLTF(gltf).scene;
        object.scale.setScalar(scale); object.position.set(x, 0, z); object.rotation.y = rotation || (name === 'detail-light-double' ? H : 0);
        context.scene.add(object);
        scope.trackObject(object, `kenney:${name}`);
        if (collidable) {
          object.updateMatrixWorld(true);
          const bounds = new context.THREE.Box3().setFromObject(object);
          const collider = context.addCollider((bounds.min.x + bounds.max.x) / 2, (bounds.min.z + bounds.max.z) / 2, bounds.max.x - bounds.min.x, bounds.max.z - bounds.min.z, bounds.max.y);
          scope.registerDispose(() => context.removeCollider(collider));
        }
        if (glowType) glow?.(x, z, glowType === 1 ? 0x00e5ff : 0xff00a8, 9);
      }
      context.events?.emit('assets:district-props-loaded', { district: 'kenney-props', asset: name, count: entries.length });
    }).catch(error => context.events?.emit('assets:optional-error', { pack: 'KA', name, error })));
  }
  // Asset loading is asynchronous; the scope remains valid and ignores late completions after disposal.
  Promise.allSettled(jobs).then(() => { if (!disposed) context.events?.emit('district:assets-ready', { name: 'kenney-props' }); });
  return () => { disposed = true; scope.dispose(); };
}
