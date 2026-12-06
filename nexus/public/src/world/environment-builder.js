/** EnvironmentBuilder: terreno, grid, chuva e helpers geométricos compartilhados. */
export function createEnvironmentBuilder({ THREE, scene, documentRef, colliders = [], occluders = [], resourceManager = null } = {}) {
  if (!THREE || !scene || !documentRef) throw new TypeError('EnvironmentBuilder requer THREE, scene e documentRef.');

  const ownedObjects = new Set();
  const ownedColliders = new Set();
  const generatedTextures = new Set();
  const generatedTextureLeases = new Map();
  const objectLeases = new Map();
  const glows = [];
  const own = object => { scene.add(object); ownedObjects.add(object); if (resourceManager) objectLeases.set(object, resourceManager.retainObjectTree(object, 'environment-builder')); return object; };
  const rememberTexture = texture => { generatedTextures.add(texture); if (resourceManager) generatedTextureLeases.set(texture, resourceManager.retainResource(texture, 'environment-texture')); return texture; };

  const palette = ['#00E5FF', '#FF00A8', '#FCEE0A', '#ffd9a0', '#7ee9ff'];
  const baseTex = rememberTexture((() => {
    const canvas = documentRef.createElement('canvas'); canvas.width = 64; canvas.height = 128;
    const context = canvas.getContext('2d');
    context.fillStyle = '#0c1220'; context.fillRect(0, 0, 64, 128);
    for (let y = 0; y < 16; y++) for (let x = 0; x < 8; x++) {
      if (Math.random() < 0.34) { context.fillStyle = palette[Math.random() * palette.length | 0]; context.fillRect(x * 8 + 1, y * 8 + 2, 6, 4); }
    }
    const texture = new THREE.CanvasTexture(canvas); texture.encoding = THREE.sRGBEncoding; return texture;
  })());

  const glowTex = rememberTexture((() => {
    const canvas = documentRef.createElement('canvas'); canvas.width = canvas.height = 128;
    const context = canvas.getContext('2d');
    const gradient = context.createRadialGradient(64, 64, 0, 64, 64, 64);
    gradient.addColorStop(0, 'rgba(255,255,255,.9)'); gradient.addColorStop(1, 'rgba(255,255,255,0)');
    context.fillStyle = gradient; context.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(canvas);
  })());

  function sign(text, color, width = 512, height = 128) {
    const canvas = documentRef.createElement('canvas'); canvas.width = width; canvas.height = height;
    const context = canvas.getContext('2d');
    context.fillStyle = '#05070D'; context.fillRect(0, 0, width, height);
    context.strokeStyle = color; context.lineWidth = 6; context.strokeRect(6, 6, width - 12, height - 12);
    context.fillStyle = color; context.font = `bold ${height * 0.42 | 0}px monospace`;
    context.textAlign = 'center'; context.textBaseline = 'middle'; context.shadowColor = color; context.shadowBlur = 18;
    context.fillText(String(text), width / 2, height / 2 + 3);
    const texture = new THREE.CanvasTexture(canvas); texture.encoding = THREE.sRGBEncoding;
    return rememberTexture(texture);
  }

  function addCollider(x, z, width, depth, height, y0 = 0) {
    const collider = { x0: x - width / 2, x1: x + width / 2, z0: z - depth / 2, z1: z + depth / 2, h: height, y0, off: false };
    colliders.push(collider); ownedColliders.add(collider); return collider;
  }

  function building(x, z, width, depth, height, y0 = 0, collision = true) {
    const texture = baseTex.clone(); rememberTexture(texture);
    texture.needsUpdate = true; texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(Math.max(1, width / 7 | 0), Math.max(1, height / 9 | 0));
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), new THREE.MeshStandardMaterial({
      map: texture, emissiveMap: texture, emissive: 0xffffff, emissiveIntensity: 0.85,
      color: 0x222c44, roughness: 0.8,
    }));
    mesh.position.set(x, y0 + height / 2, z); own(mesh); occluders.push(mesh);
    if (collision) addCollider(x, z, width, depth, y0 + height, y0);
    return mesh;
  }

  function signMesh(text, color, width, height, x, y, z, rotationY = 0) {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshBasicMaterial({ map: sign(text, color) }));
    mesh.position.set(x, y, z); mesh.rotation.y = rotationY; return own(mesh);
  }

  function glow(x, z, color, size = 14) {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({
      map: glowTex, color, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false,
    }));
    mesh.rotation.x = -Math.PI / 2; mesh.position.set(x, 0.04, z); own(mesh); glows.push(mesh); return mesh;
  }

  function pointLight(color, intensity, x, y, z, distance = 26) {
    const light = new THREE.PointLight(color, intensity, distance); light.position.set(x, y, z); return own(light);
  }

  function crate(x, z, width, height, depth, color = 0x151d30) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), new THREE.MeshStandardMaterial({ color, roughness: 0.6, metalness: 0.4 }));
    mesh.position.set(x, height / 2, z); own(mesh); occluders.push(mesh); addCollider(x, z, width, depth, height); return mesh;
  }

  const ground = own(new THREE.Mesh(new THREE.PlaneGeometry(240, 240), new THREE.MeshStandardMaterial({ color: 0x0b0f1a, roughness: 0.35, metalness: 0.35 })));
  ground.rotation.x = -Math.PI / 2;
  const grid = own(new THREE.GridHelper(120, 60, 0x0a4a5a, 0x0a1a28)); grid.position.y = 0.02;

  const rainMax = 5000;
  const rainPositions = new Float32Array(rainMax * 6);
  const rainSpeeds = new Float32Array(rainMax);
  for (let index = 0; index < rainMax; index++) {
    const x = Math.random() * 60 - 30, y = Math.random() * 40, z = Math.random() * 60 - 30;
    rainSpeeds[index] = 28 + Math.random() * 14;
    rainPositions.set([x, y, z, x + 0.08, y + 0.9, z], index * 6);
  }
  const rainGeometry = new THREE.BufferGeometry();
  rainGeometry.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3));
  const rain = own(new THREE.LineSegments(rainGeometry, new THREE.LineBasicMaterial({ color: 0x8fdcff, transparent: true, opacity: 0.35 })));
  rain.frustumCulled = false;

  function updateRain(playerPosition, dt, count = rainMax) {
    if (!playerPosition || !rainGeometry.attributes.position) return;
    rain.position.set(playerPosition.x, 0, playerPosition.z);
    const limit = Math.max(0, Math.min(rainMax, Number(count) || 0));
    for (let index = 0; index < limit; index++) {
      const offset = index * 6;
      let y = rainPositions[offset + 1] - rainSpeeds[index] * Math.max(0, Math.min(0.1, Number(dt) || 0));
      if (y < 0) y += 40;
      rainPositions[offset + 1] = y; rainPositions[offset + 4] = y + 0.9;
    }
    rainGeometry.attributes.position.needsUpdate = true;
  }

  function setQuality(index, profiles, streetGlow = null, streetLightEnabled = true) {
    const qualityIndex = Math.max(0, Math.min(profiles.length - 1, Number(index) | 0));
    const profile = profiles[qualityIndex];
    if (!profile) throw new RangeError(`Perfil de qualidade inválido: ${index}`);
    rainGeometry.setDrawRange(0, profile.rain * 2);
    glows.forEach(mesh => { mesh.visible = Boolean(profile.glow && (mesh !== streetGlow || streetLightEnabled)); });
    return qualityIndex;
  }

  function setRainVisible(visible) { rain.visible = Boolean(visible); }

  function disposeObject(object) {
    object.traverse?.(child => {
      child.geometry?.dispose?.();
      const materials = Array.isArray(child.material) ? child.material : [child.material];
      materials.filter(Boolean).forEach(material => material.dispose?.());
    });
    if (!object.traverse) {
      object.geometry?.dispose?.();
      const materials = Array.isArray(object.material) ? object.material : [object.material];
      materials.filter(Boolean).forEach(material => material.dispose?.());
    }
  }

  function dispose() {
    for (const object of ownedObjects) {
      scene.remove(object);
      const occluderIndex = occluders.indexOf(object);
      if (occluderIndex >= 0) occluders.splice(occluderIndex, 1);
      const lease = objectLeases.get(object);
      if (lease) lease.release(); else if (!resourceManager) disposeObject(object);
      objectLeases.delete(object);
    }
    ownedObjects.clear(); glows.length = 0;
    for (const collider of ownedColliders) { const index = colliders.indexOf(collider); if (index >= 0) colliders.splice(index, 1); }
    ownedColliders.clear();
    for (const texture of generatedTextures) {
      const release = generatedTextureLeases.get(texture);
      if (release) release(); else if (!resourceManager) texture.dispose?.();
    }
    generatedTextureLeases.clear(); generatedTextures.clear();
  }

  return {
    ground, grid, rain, baseTex, glowTex,
    helpers: { addCol: addCollider, building, sign, signMesh, glow, plight: pointLight, crate },
    updateRain, setQuality, setRainVisible, dispose,
    getStats: () => ({ objects: ownedObjects.size, colliders: ownedColliders.size, glows: glows.length, textures: generatedTextures.size, rainCapacity: rainMax }),
  };
}
