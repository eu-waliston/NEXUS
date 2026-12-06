/** VehicleAssetLoader: monta modelos GLB licenciados sobre raízes de gameplay do VehicleRegistry. */
export class VehicleAssetLoader {
  constructor({ THREE, registry, assetRegistry, resourceManager = null, events = null, assets = null } = {}) {
    if (!THREE || !registry || !assetRegistry) throw new TypeError('VehicleAssetLoader requer THREE, VehicleRegistry e AssetRegistry.');
    this.THREE = THREE;
    this.registry = registry;
    this.assetRegistry = assetRegistry;
    this.resourceManager = resourceManager;
    this.events = events;
    this.assets = assets || [
      { name: 'Mint Cyberpunk Sports Car', url: 'https://cdn.mint.gg/owned-artifacts/46182b549c806b54ce5651fd30923441cdf2ae8084afff13e207e43b3e695d98' },
      { name: 'Mint Black Sports Car', url: 'https://cdn.mint.gg/owned-artifacts/976c83fc5cb1b2fa07eb22a3b938efe95ad8bdb77c5e1650950ce33d3a4da6d6' },
      { name: 'Mint Silver Sports Car', url: 'https://cdn.mint.gg/owned-artifacts/753edc31f9099d776bdec89ead6f6a4b697ec30608512a9e1482f6fb1cfcb6b9' },
    ];
    this.disposed = false;
    this.loaded = 0;
    this.failed = 0;
    this.mounted = new Map();
    this.pending = new Map();
    this.generations = new WeakMap();
    this.unsubscribers = [];
    if (events?.on) {
      this.unsubscribers.push(events.on('vehicles:registered', () => { this.load().catch(error => console.warn('[NEXUS] Falha ao montar veículos recém-registrados:', error)); }));
      this.unsubscribers.push(events.on('vehicles:unregistered', payload => (payload?.vehicles || []).forEach(vehicle => this.#unmount(vehicle))));
    }
  }

  #buildMountedModel(source, index, vehicle) {
    const model = this.assetRegistry.cloneGLTF({ scene: source, animations: [] }).scene;
    model.traverse(object => {
      if (!object.isMesh || !object.material) return;
      const normalize = material => {
        const copy = material.clone();
        copy.emissive?.setHex(0x000000);
        if ('emissiveIntensity' in copy) copy.emissiveIntensity = 0;
        if ('emissiveMap' in copy) copy.emissiveMap = null;
        return copy;
      };
      object.material = Array.isArray(object.material) ? object.material.map(normalize) : normalize(object.material);
    });
    model.updateMatrixWorld(true);
    const bounds = new this.THREE.Box3().setFromObject(model);
    const size = bounds.getSize(new this.THREE.Vector3());
    const longest = Math.max(size.x, size.z) || 1;
    model.scale.setScalar(3.55 / longest);
    model.rotation.y = Math.PI / 2;
    model.updateMatrixWorld(true);
    bounds.setFromObject(model);
    const center = bounds.getCenter(new this.THREE.Vector3());
    model.position.x -= center.x;
    model.position.z -= center.z;
    model.position.y -= bounds.min.y;
    const root = new this.THREE.Group();
    root.add(model);
    const head = new this.THREE.Mesh(new this.THREE.BoxGeometry(.1,.07,.94), new this.THREE.MeshBasicMaterial({ color: 0xeafaff }));
    head.position.set(1.72,.28,0); root.add(head);
    const tail = new this.THREE.Mesh(new this.THREE.BoxGeometry(.09,.075,1.02), new this.THREE.MeshBasicMaterial({ color: 0xff264d }));
    tail.position.set(-1.72,.25,0); root.add(tail);
    if (vehicle?.isPolice) {
      const bar = new this.THREE.Group(); bar.position.set(0,.93,0);
      const base = new this.THREE.Mesh(new this.THREE.BoxGeometry(.82,.075,.25), new this.THREE.MeshStandardMaterial({ color: 0x101827, metalness: .8, roughness: .3 })); bar.add(base);
      const red = new this.THREE.Mesh(new this.THREE.BoxGeometry(.34,.13,.22), new this.THREE.MeshBasicMaterial({ color: 0xff174f })); red.position.x = -.22; bar.add(red);
      const blue = new this.THREE.Mesh(new this.THREE.BoxGeometry(.34,.13,.22), new this.THREE.MeshBasicMaterial({ color: 0x00aaff })); blue.position.x = .22; bar.add(blue);
      root.add(bar); root.userData.policeLights = { red, blue };
    }
    return root;
  }

  async #mount(vehicle, index) {
    if (this.disposed || this.mounted.has(vehicle) || this.pending.has(vehicle)) return false;
    const generation = this.generations.get(vehicle) || 0;
    const assetIndex = Math.abs(Number(vehicle?.fleetIndex ?? vehicle?.i ?? index)) % this.assets.length;
    const asset = this.assets[assetIndex];
    const pending = (async () => {
      try {
        const gltf = await this.assetRegistry.loadURL(asset.url);
        if (this.disposed || this.generations.get(vehicle) !== generation || !this.registry.getAll().includes(vehicle)) return false;
        const mounted = this.#buildMountedModel(gltf.scene, assetIndex + index, vehicle);
        while (vehicle.g.children.length) vehicle.g.remove(vehicle.g.children[0]);
        vehicle.g.add(mounted);
        vehicle.g.userData.nexusAsset = asset.name;
        vehicle.g.userData.assetReady = true;
        vehicle.g.userData.policeLights = mounted.userData.policeLights || null;
        vehicle.g.visible = true;
        const lease = this.resourceManager?.retainObjectTree(mounted, `vehicle-asset:${asset.name}`) || null;
        this.mounted.set(vehicle, { mounted, lease, asset: asset.name });
        this.loaded += 1;
        this.events?.emit('vehicles:assets-loaded', { asset: asset.name, count: 1 });
        return true;
      } catch (error) {
        this.failed += 1;
        if (vehicle?.g) { vehicle.g.visible = false; vehicle.g.userData.assetReady = false; }
        this.events?.emit('vehicles:asset-error', { asset: asset.name, error, count: 1 });
        console.warn('[NEXUS] GLB automotivo indisponível; veículo ocultado para evitar fallback geométrico:', asset.name, error);
        return false;
      }
    })();
    this.pending.set(vehicle, pending);
    try { return await pending; }
    finally {
      this.pending.delete(vehicle);
      // A pooled record may have been registered again while its previous GLB request was pending.
      if (!this.disposed && this.generations.get(vehicle) !== generation && this.registry.getAll().includes(vehicle) && !this.mounted.has(vehicle)) {
        Promise.resolve().then(() => this.#mount(vehicle, this.registry.getAll().indexOf(vehicle))).catch(error => {
          this.events?.emit('vehicles:asset-retry-error', { vehicle, error });
        });
      }
    }
  }

  #unmount(vehicle) {
    this.generations.set(vehicle, (this.generations.get(vehicle) || 0) + 1);
    const entry = this.mounted.get(vehicle);
    if (entry) {
      vehicle.g?.remove(entry.mounted);
      entry.lease?.release();
      this.mounted.delete(vehicle);
    }
    if (vehicle?.g) {
      while (vehicle.g.children.length) vehicle.g.remove(vehicle.g.children[0]);
      vehicle.g.visible = false;
      vehicle.g.userData.assetReady = false;
      vehicle.g.userData.nexusAsset = null;
      vehicle.g.userData.policeLights = null;
    }
  }

  async load() {
    if (this.disposed) throw new Error('VehicleAssetLoader já foi descartado.');
    const roots = this.registry.getAssetRoots().filter(vehicle => !this.mounted.has(vehicle) && !this.pending.has(vehicle));
    roots.forEach(vehicle => { vehicle.g.visible = false; vehicle.g.userData.assetReady = false; });
    await Promise.all(roots.map((vehicle, index) => this.#mount(vehicle, index)));
    return this.getStats();
  }

  getStats() { return { roots: this.registry.getAssetRoots().length, mounted: this.mounted.size, pending: this.pending.size, loaded: this.loaded, failed: this.failed, disposed: this.disposed }; }
  dispose() {
    if (this.disposed) return false;
    this.disposed = true;
    this.unsubscribers.splice(0).forEach(unsubscribe => unsubscribe?.());
    for (const vehicle of new Set([...this.mounted.keys(), ...this.pending.keys()])) this.#unmount(vehicle);
    this.pending.clear();
    return true;
  }
}
