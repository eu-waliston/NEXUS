/** Visual presentation for traffic: PBR ground and orbital vehicles. */
export class TrafficPresentation {
  constructor({ THREE, renderer, scene, assets = {}, ground = null, beep = () => {}, player = null, colliders = [], resourceManager = null } = {}) {
    if (!THREE || !renderer || !scene) throw new TypeError('TrafficPresentation requer THREE, renderer e scene.');
    this.THREE = THREE; this.renderer = renderer; this.scene = scene; this.assets = assets;
    this.ground = ground; this.beep = beep; this.player = player; this.colliders = colliders; this.resourceManager = resourceManager;
    this.resourceLeases = []; this.textureLeases = new Map(); this.vehicleStyleLeases = new WeakMap();
    this.textureLoader = new THREE.TextureLoader(); this.textures = new Set(); this.disposed = false;
    this.palette = [0x00e5ff, 0xff00a8, 0xfcee0a, 0x00e5ff, 0xff00a8];
    this.paint = [0x18263a, 0x301327, 0x12303a, 0x353018, 0x31151d];
    this.materials = this.#createMaterials();
    if (resourceManager) for (const resource of Object.values(this.materials)) this.resourceLeases.push(resourceManager.retainResource(resource, 'traffic-presentation-shared')) ;
  }

  #texture(key, repeatX, repeatY, srgb = true) {
    const src = this.assets?.KX?.[key];
    if (!src) return null;
    const texture = this.textureLoader.load(src);
    texture.wrapS = texture.wrapT = this.THREE.RepeatWrapping;
    if (srgb) texture.encoding = this.THREE.sRGBEncoding;
    texture.anisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
    texture.repeat.set(repeatX, repeatY);
    this.textures.add(texture);
    if (this.resourceManager) this.textureLeases.set(texture, this.resourceManager.retainResource(texture, 'traffic-presentation-texture'));
    return texture;
  }

  #createMaterials() {
    const THREE = this.THREE;
    return {
      body: new THREE.BoxGeometry(3.55,.42,1.55),
      nose: new THREE.BoxGeometry(1.08,.24,1.48), rear: new THREE.BoxGeometry(.9,.23,1.48),
      cabin: new THREE.BoxGeometry(1.55,.58,1.16), wheel: new THREE.CylinderGeometry(.29,.29,.18,14),
      hub: new THREE.CylinderGeometry(.12,.12,.19,12),
      glass: new THREE.MeshStandardMaterial({ color: 0x071322, emissive: 0x0b5368, emissiveIntensity: .38, metalness: .75, roughness: .14 }),
      white: new THREE.MeshBasicMaterial({ color: 0xe8fbff }), red: new THREE.MeshBasicMaterial({ color: 0xff244f }),
      rubber: new THREE.MeshStandardMaterial({ color: 0x080b12, roughness: .95 }),
      chrome: new THREE.MeshStandardMaterial({ color: 0x8799ad, metalness: .9, roughness: .22 }),
    };
  }

  applySurfaceTextures() {
    const THREE = this.THREE;
    const asp = this.#texture('asp', 80, 80);
    if (asp && this.ground?.material) {
      this.ground.material.map = asp; this.ground.material.color.setHex(0x6c7488);
      this.ground.material.metalness = .15; this.ground.material.roughness = .7; this.ground.material.needsUpdate = true;
    }
    const rough = this.#texture('aspr', 80, 80, false);
    this.scene.traverse(object => {
      const material = object.material, geometry = object.geometry;
      if (!object.isMesh || !material?.isMeshStandardMaterial || !geometry) return;
      const color = material.color?.getHex?.() || 0;
      const params = geometry.parameters || {};
      if (color === 0x06080f || color === 0x0a1020) {
        const copy = material.clone(); copy.map = asp; copy.roughnessMap = rough;
        copy.roughness = .58; copy.metalness = .25; copy.needsUpdate = true; object.material = copy;
        if (this.resourceManager) this.resourceLeases.push(this.resourceManager.retainResource(copy, 'traffic-presentation-surface')); 
      } else if (color === 0x151b2b && geometry.type === 'PlaneGeometry') {
        const copy = material.clone(); copy.map = this.#texture('gra', (params.width || 12)/3, (params.height || 12)/3);
        copy.color.setHex(0x8c94a8); copy.roughness = .75; copy.needsUpdate = true; object.material = copy;
        if (this.resourceManager) this.resourceLeases.push(this.resourceManager.retainResource(copy, 'traffic-presentation-surface'));
      }
    });
  }

  styleVehicle(vehicle, index = 0) {
    const THREE = this.THREE, root = vehicle.g;
    this.vehicleStyleLeases.get(vehicle)?.release?.();
    while (root.children.length) root.remove(root.children[0]);
    const accent = new THREE.MeshBasicMaterial({ color: this.palette[index % this.palette.length] });
    const paint = new THREE.MeshStandardMaterial({ color: this.paint[index % this.paint.length], metalness: .82, roughness: .24 });
    const add = (geometry, material, x, y, z, rz = 0) => { const mesh = new THREE.Mesh(geometry, material); mesh.position.set(x,y,z); mesh.rotation.z = rz; root.add(mesh); return mesh; };
    add(this.materials.body, paint, 0, .12, 0);
    add(this.materials.nose, paint, 1.18, .18, 0, -.035);
    add(this.materials.rear, paint, -1.22, .18, 0, .025);
    add(this.materials.cabin, this.materials.glass, -.18, .57, 0);
    add(new THREE.BoxGeometry(.42,.11,1.18), paint, -.18,.9,0);
    add(new THREE.BoxGeometry(.48,.035,1.2), this.materials.chrome, -.95,.88,0);
    add(new THREE.BoxGeometry(.32,.07,1.68), accent, -.98,.48,0);
    [[1.12,.62],[1.12,-.62],[-1.12,.62],[-1.12,-.62]].forEach(([x,z]) => {
      const wheel = add(this.materials.wheel, this.materials.rubber, x,-.12,z); wheel.rotation.x = Math.PI/2;
      const hub = add(this.materials.hub, this.materials.chrome, x,-.12,z); hub.rotation.x = Math.PI/2;
    });
    add(new THREE.BoxGeometry(.1,.12,.34), this.materials.white, 1.78,.18,0);
    add(new THREE.BoxGeometry(.08,.12,1.08), this.materials.red, -1.79,.15,0);
    if (vehicle.isPolice) this.#addPoliceBar(root);
    root.userData.assetReady = true;
    if (this.resourceManager) this.vehicleStyleLeases.set(vehicle, this.resourceManager.retainObjectTree(root, 'traffic-vehicle-style')) ;
    return root;
  }

  #addPoliceBar(root) {
    const THREE = this.THREE, bar = new THREE.Group(); bar.position.y = .88;
    const base = new THREE.Mesh(new THREE.BoxGeometry(.82,.07,.25), new THREE.MeshStandardMaterial({ color: 0x101827, metalness: .8, roughness: .3 })); bar.add(base);
    const red = new THREE.Mesh(new THREE.BoxGeometry(.34,.13,.22), new THREE.MeshBasicMaterial({ color: 0xff174f })); red.position.x = -.22; bar.add(red);
    const blue = new THREE.Mesh(new THREE.BoxGeometry(.34,.13,.22), new THREE.MeshBasicMaterial({ color: 0x00aaff })); blue.position.x = .22; bar.add(blue);
    root.add(bar); root.userData.policeLights = { red, blue };
  }

  updateOrbitalCars(cars, dt) {
    if (!Array.isArray(cars) || !Number.isFinite(dt)) return;
    const lanes = direction => direction > 0 ? [10.6,11.7] : [12.7,13.7];
    const blocked = (vehicle, radius, angle) => {
      const x = Math.cos(angle)*radius, z = Math.sin(angle)*radius;
      for (const collider of this.colliders) {
        if (collider.off || collider.h < .4 || collider.x0 > 100) continue;
        if (x > collider.x0-.9 && x < collider.x1+.9 && z > collider.z0-.9 && z < collider.z1+.9) return true;
      }
      const p = this.player?.position;
      if (p && p.y < 2 && Math.hypot(p.x-x,p.z-z) < 1.7) return true;
      return cars.some(other => other !== vehicle && other.dir === vehicle.dir && Math.hypot(other.g.position.x-x,other.g.position.z-z)<2.8);
    };
    cars.forEach(vehicle => {
      const check = radius => [1.5,3,5,3+vehicle.v*.9].some(distance => blocked(vehicle,radius,vehicle.a+vehicle.dir*distance/radius));
      const stop = check(vehicle.rt);
      if (stop) { const alternate = lanes(vehicle.dir).find(radius => Math.abs(radius-vehicle.rt)>.5&&!check(radius)); if (alternate !== undefined) vehicle.rt = alternate; }
      const target = stop ? 0 : vehicle.cr, acceleration = stop ? 14 : 4;
      vehicle.v += Math.sign(target-vehicle.v)*Math.min(Math.abs(target-vehicle.v),acceleration*dt);
      vehicle.r += (vehicle.rt-vehicle.r)*Math.min(1,dt*2.2);
      vehicle.a += vehicle.dir*(vehicle.v/vehicle.r)*dt;
      vehicle.g.position.set(Math.cos(vehicle.a)*vehicle.r,.35,Math.sin(vehicle.a)*vehicle.r);
      vehicle.g.rotation.y = vehicle.dir > 0 ? vehicle.a-Math.PI/2 : vehicle.a+Math.PI/2;
    });
  }

  dispose() {
    if (this.disposed) return false;
    this.disposed = true;
    for (const release of this.textureLeases.values()) release?.();
    this.textureLeases.clear(); this.textures.clear();
    for (const lease of this.resourceLeases.splice(0).reverse()) lease?.release?.();
    return true;
  }
}
