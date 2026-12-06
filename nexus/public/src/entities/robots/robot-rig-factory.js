/** RobotRigFactory: rig único para protagonista e NPCs, com mixers isolados por instância. */
export class RobotRigFactory {
  constructor({ THREE, assets, assetRegistry, core, palettes = [], resolveAssetURL = value => value, loadWorldProps = true, resourceManager = null, events = null, maxPooledNPCsPerVariant = 4, yieldControl = null } = {}) {
    if (!THREE || !assetRegistry || !core?.player) throw new TypeError('RobotRigFactory requer THREE, AssetRegistry e CoreRuntime.');
    this.THREE = THREE;
    this.assets = assets || {};
    this.registry = assetRegistry;
    this.core = core;
    this.palettes = palettes.length ? palettes : [0x00e5ff, 0xff00a8, 0xfcee0a, 0x9d7bff, 0x7bff9d];
    this.resolveAssetURL = resolveAssetURL;
    this.loadWorldProps = Boolean(loadWorldProps);
    this.resourceManager = resourceManager;
    this.maxPooledNPCsPerVariant = Math.max(0, Math.floor(maxPooledNPCsPerVariant));
    this.events = events;
    this.yieldControl = typeof yieldControl === 'function' ? yieldControl : null;
    this.character = null;
    this.playerMixer = null;
    this.playerActions = new Map();
    this.playerCurrentAction = null;
    this.playerInteractTimer = 0;
    this.previousInteract = false;
    this.npcs = new Set();
    this.pooledNPCs = new Map();
    this.worldObjects = new Set();
    this.worldObjectLeases = new Map();
    this.disposed = false;
    this.ready = false;
  }

  async initialize() {
    if (this.ready) return this;
    let gltf = null;
    const customPath = this.resolveAssetURL('models/player-character.glb');
    const custom = await this.registry.loadOptionalURL(customPath);
    if (custom?.scene && this.#hasMinimumAnimations(custom)) {
      gltf = custom;
      gltf.userData = { ...(gltf.userData || {}), custom: true };
    }
    if (!gltf) gltf = await this.registry.loadEmbedded('KB', 'Character');
    this.character = gltf;
    this.#mountPlayer(gltf);
    if (this.loadWorldProps) await this.#mountWorldProps();
    this.ready = true;
    this.events?.emit('robots:ready', { custom: Boolean(gltf.userData?.custom) });
    return this;
  }

  #hasMinimumAnimations(gltf) {
    const names = (gltf?.animations || []).map(clip => clip.name.toLowerCase());
    return names.some(name => ['idle_neutral', 'idle', 'stand', 'standing'].includes(name))
      && names.some(name => ['walk', 'walking', 'move'].includes(name));
  }

  #normalizeModel(model, targetHeight = 1.8) {
    model.updateMatrixWorld(true);
    const bounds = new this.THREE.Box3().setFromObject(model);
    const height = Math.max(.001, bounds.max.y - bounds.min.y);
    const scale = targetHeight / height;
    model.scale.multiplyScalar(scale);
    model.position.y -= bounds.min.y * scale;
    model.updateMatrixWorld(true);
    return model;
  }

  #mountPlayer(gltf) {
    const player = this.core.player;
    player.children.forEach(child => { child.visible = false; });
    const model = gltf.scene;
    this.#normalizeModel(model, 1.8);
    player.add(model);
    this.playerMixer = new this.THREE.AnimationMixer(model);
    const aliases = {
      Idle_Neutral: ['Idle_Neutral', 'Idle', 'idle', 'Stand', 'Standing'],
      Walk: ['Walk', 'Walking', 'walk', 'Move'],
      Run: ['Run', 'Running', 'run', 'Sprint'],
      Interact: ['Interact', 'Use', 'Wave', 'Greet'],
    };
    for (const [key, names] of Object.entries(aliases)) {
      const clip = gltf.animations?.find(item => names.includes(item.name))
        || gltf.animations?.find(item => names.some(name => item.name.toLowerCase() === name.toLowerCase()));
      if (clip) this.playerActions.set(key, this.playerMixer.clipAction(clip));
    }
    this.#playPlayerAction('Idle_Neutral');
    this.core.setRobotRig(this);
    this.events?.emit('robot:player-mounted', { height: 1.8, animations: [...this.playerActions.keys()] });
  }

  #playPlayerAction(name, loop = true) {
    const action = this.playerActions.get(name) || this.playerActions.get('Idle_Neutral');
    if (!action || action === this.playerCurrentAction) return;
    action.reset().setLoop(loop ? this.THREE.LoopRepeat : this.THREE.LoopOnce, Infinity);
    action.clampWhenFinished = true;
    action.fadeIn(.18).play();
    this.playerCurrentAction?.fadeOut(.18);
    this.playerCurrentAction = action;
  }

  updatePlayer(dt, { paused = false, termOpen = false, keys = {}, focus = null } = {}) {
    if (!this.playerMixer || this.disposed) return;
    if (paused || termOpen) return;
    const moving = Boolean(keys.KeyW || keys.KeyA || keys.KeyS || keys.KeyD || keys.ArrowUp || keys.ArrowDown || keys.ArrowLeft || keys.ArrowRight);
    const running = Boolean(keys.ShiftLeft || keys.ShiftRight);
    const interacting = Boolean(keys.KeyE && !this.previousInteract && focus);
    this.previousInteract = Boolean(keys.KeyE);
    if (interacting && this.playerActions.has('Interact')) {
      this.playerInteractTimer = .85;
      this.#playPlayerAction('Interact', false);
    }
    if (this.playerInteractTimer > 0) this.playerInteractTimer = Math.max(0, this.playerInteractTimer - dt);
    else this.#playPlayerAction(moving ? (running ? 'Run' : 'Walk') : 'Idle_Neutral');
    this.playerMixer.update(dt);
  }

  #npcPoolKey(index) {
    const paletteIndex = Math.abs(index) % this.palettes.length;
    return `${paletteIndex}:${Math.abs(index) % 3}`;
  }

  #playNPCAnimation(npc, animation) {
    const aliases = {
      Idle_Neutral: ['Idle_Neutral', 'Idle', 'idle', 'Stand', 'Standing'],
      Walk: ['Walk', 'Walking', 'walk', 'Move'],
      Run: ['Run', 'Running', 'run', 'Sprint'],
      Wave: ['Wave', 'Greet', 'Interact'],
      Interact: ['Interact', 'Use', 'Wave'],
    };
    const names = aliases[animation] || [animation];
    const clip = this.character.animations?.find(item => names.includes(item.name))
      || this.character.animations?.find(item => names.some(name => item.name.toLowerCase() === name.toLowerCase()));
    const action = clip ? npc.mixer.clipAction(clip) : null;
    if (action && action !== npc.currentAction) {
      action.reset().setLoop(this.THREE.LoopRepeat, Infinity).fadeIn(.12).play();
      npc.currentAction?.fadeOut?.(.12);
      npc.currentAction = action;
    }
    npc.action = action;
  }

  #buildNPC(index, poolKey) {
    const root = new this.THREE.Group();
    const model = this.registry.cloneGLTF(this.character).scene;
    this.#normalizeModel(model, 1.8);
    const palette = this.palettes[Math.abs(index) % this.palettes.length];
    model.traverse(object => {
      if (!object.isMesh || !object.material) return;
      const tint = material => {
        const copy = material.clone();
        if (copy.color) copy.color.lerp(new this.THREE.Color(palette), .22);
        return copy;
      };
      object.material = Array.isArray(object.material) ? object.material.map(tint) : tint(object.material);
    });
    root.add(model);
    const accessory = new this.THREE.MeshStandardMaterial({ color: palette, metalness: .72, roughness: .34, emissive: palette, emissiveIntensity: .12 });
    if (Math.abs(index) % 3 === 0) {
      const pack = new this.THREE.Mesh(new this.THREE.BoxGeometry(.34, .42, .22), new this.THREE.MeshStandardMaterial({ color: 0x172131, roughness: .45, metalness: .8 }));
      pack.position.set(0, 1.02, -.34); root.add(pack);
    } else if (Math.abs(index) % 3 === 1) {
      const antenna = new this.THREE.Mesh(new this.THREE.CylinderGeometry(.025, .035, .22, 6), accessory);
      antenna.position.set(-.18, 1.88, 0); root.add(antenna);
      const tip = new this.THREE.Mesh(new this.THREE.SphereGeometry(.055, 8, 6), new this.THREE.MeshBasicMaterial({ color: palette }));
      tip.position.set(-.18, 2.01, 0); root.add(tip);
    } else {
      const badge = new this.THREE.Mesh(new this.THREE.BoxGeometry(.2, .16, .045), accessory);
      badge.position.set(.22, 1.12, .28); root.add(badge);
    }
    const mixer = new this.THREE.AnimationMixer(model);
    const npc = {
      root, model, mixer, action: null, currentAction: null, index, animation: 'Idle_Neutral', poolKey,
      mx: { update: delta => mixer.update(delta) },
      dispose: () => this.disposeNPC(npc),
    };
    if (this.resourceManager) npc.resourceLease = this.resourceManager.retainObjectTree(root, `robot-npc:${poolKey}`);
    return npc;
  }

  createNPC(index, animation, x, z, rotation = 0) {
    if (!this.character?.scene || this.disposed) throw new Error('RobotRigFactory ainda não está pronto.');
    const poolKey = this.#npcPoolKey(index);
    const bucket = this.pooledNPCs.get(poolKey) || [];
    let npc = bucket.pop();
    const reused = Boolean(npc);
    if (bucket.length) this.pooledNPCs.set(poolKey, bucket); else this.pooledNPCs.delete(poolKey);
    if (npc) {
      npc.mixer.stopAllAction?.();
      npc.mixer.time = 0;
      npc.index = index;
      npc.root.visible = true;
      this.core.scene.add(npc.root);
      this.events?.emit('pool:reused', { pool: 'robots', key: poolKey });
    } else {
      npc = this.#buildNPC(index, poolKey);
      this.core.scene.add(npc.root);
      this.events?.emit('pool:created', { pool: 'robots', key: poolKey });
    }
    npc.root.position.set(x, 0, z);
    npc.root.rotation.y = rotation;
    npc.animation = animation;
    this.#playNPCAnimation(npc, animation);
    this.npcs.add(npc);
    this.events?.emit('robot:npc-created', { index, animation, position: { x, z }, pooled: reused });
    return npc;
  }

  disposeNPC(npc, { permanent = false } = {}) {
    if (!npc || !this.npcs.has(npc)) return false;
    this.npcs.delete(npc);
    npc.mixer?.stopAllAction?.();
    npc.currentAction = null;
    npc.action = null;
    npc.root.visible = false;
    npc.root.removeFromParent?.();
    const bucket = this.pooledNPCs.get(npc.poolKey) || [];
    if (!permanent && !this.disposed && bucket.length < this.maxPooledNPCsPerVariant) {
      bucket.push(npc);
      this.pooledNPCs.set(npc.poolKey, bucket);
      this.events?.emit('pool:released', { pool: 'robots', key: npc.poolKey, idle: bucket.length });
    } else {
      this.#destroyNPC(npc);
    }
    return true;
  }

  #destroyNPC(npc) {
    npc.root.removeFromParent?.();
    npc.mixer?.stopAllAction?.();
    if (npc.resourceLease) npc.resourceLease.release();
    else if (!this.resourceManager) npc.root.traverse(object => {
      if (!object.isMesh || !object.material) return;
      const materials = Array.isArray(object.material) ? object.material : [object.material];
      materials.forEach(material => material?.dispose?.());
    });
    npc.resourceLease = null;
  }

  #registerWorldObject(model) {
    this.worldObjects.add(model);
    if (this.resourceManager) this.worldObjectLeases.set(model, this.resourceManager.retainObjectTree(model, 'robot-world-prop'));
    return model;
  }

  async #mountWorldProps() {
    const placements = [
      ['Light_Street_1', [[-15,0,-1,1.5,Math.PI/2,1],[15,0,3,1.5,-Math.PI/2,2]]],
      ['Light_Street_2', [[-4.5,0,-18,1.5,0,2],[-30,0,36,1.5,0,1]]],
      ['Sign_1', [[-27.7,9,22,5,Math.PI/2],[-27.7,12,-26,5,Math.PI/2]]],
      ['Sign_4', [[28.8,7,-14,5,-Math.PI/2],[28.8,7,14,5,-Math.PI/2]]],
      ['AC', [[28.6,3,2,2.5,-Math.PI/2]]],
      ['Prop_Barrel1', [[-17,0,-16,1.6,0],[-15.5,0,-17.5,1.6,1],[21,0,-19,1.6,2]]],
      ['Prop_Locker', [[26.5,0,-30,1.2,Math.PI]]],
    ];
    for (const [name, list] of placements) {
      if (this.yieldControl) await this.yieldControl({ stage: 'robot-props', asset: name });
      try {
        const gltf = await this.registry.loadEmbedded('KB', name);
        for (const [x,y,z,scale,rotation,glowMode] of list) {
          const model = this.registry.cloneGLTF(gltf).scene;
          model.scale.setScalar(scale); model.position.set(x,y,z); model.rotation.y = rotation;
          this.core.scene.add(model); this.#registerWorldObject(model);
          if (glowMode) this.core.glow?.(x,z,glowMode === 1 ? 0x00e5ff : 0xff00a8,9);
        }
      } catch (error) { console.warn(`[NEXUS] Prop Quaternius indisponível: ${name}`, error); }
    }
    for (const [name, x, z, scale] of [['Computer_Large',7,0, .75],['Lootbox',-18,0,1.4]]) {
      if (this.yieldControl) await this.yieldControl({ stage: 'robot-props', asset: name });
      try {
        const gltf = await this.registry.loadEmbedded('KB', name);
        const model = this.registry.cloneGLTF(gltf).scene;
        model.scale.setScalar(scale); model.position.set(x, 0, z);
        this.core.scene.add(model); this.#registerWorldObject(model);
        if (name === 'Computer_Large') { this.core.terminal.visible = false; this.core.terminalScreen.visible = false; }
        if (name === 'Lootbox') this.core.keycardMarker.visible = false;
      } catch (error) { console.warn(`[NEXUS] Prop opcional indisponível: ${name}`, error); }
    }
    if (this.yieldControl) await this.yieldControl({ stage: 'robot-props', asset: 'Enemy_Flying' });
    try {
      const gltf = await this.registry.loadEmbedded('KB', 'Enemy_Flying');
      const model = this.registry.cloneGLTF(gltf).scene;
      model.scale.setScalar(1.1); model.position.y = -.2;
      this.core.drone.children.forEach(child => { child.visible = false; });
      this.core.drone.add(model); this.#registerWorldObject(model);
    } catch (error) { console.warn('[NEXUS] Drone GLB indisponível; mantendo drone nativo.', error); }
  }

  getStats() { return { ready: this.ready, npcs: this.npcs.size, pooledNPCs: [...this.pooledNPCs.values()].reduce((sum, bucket) => sum + bucket.length, 0), poolVariants: this.pooledNPCs.size, worldProps: this.worldObjects.size, playerAnimations: [...this.playerActions.keys()] }; }

  dispose() {
    if (this.disposed) return false;
    this.disposed = true;
    for (const npc of [...this.npcs]) this.disposeNPC(npc, { permanent: true });
    for (const [key, bucket] of this.pooledNPCs) for (const npc of bucket) this.#destroyNPC(npc);
    this.pooledNPCs.clear();
    for (const object of this.worldObjects) {
      this.core.scene.remove(object);
      const lease = this.worldObjectLeases.get(object);
      if (lease) lease.release();
    }
    this.worldObjectLeases.clear();
    this.worldObjects.clear();
    this.playerMixer?.stopAllAction?.();
    if (this.character?.scene) this.core.player.remove(this.character.scene);
    this.playerMixer = null;
    return true;
  }
}
