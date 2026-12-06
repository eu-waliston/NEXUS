/**
 * NPCManager streams static NPCs and pedestrian routes around the player.
 * RobotRigFactory owns the pooled character instances; this manager owns only
 * active-world registration (colliders, interactions and route state).
 */
export class NPCManager {
  constructor({
    runtime,
    robotFactory,
    questSystem = null,
    profiles = [],
    routes = [],
    events = null,
    activeRadius = 165,
    unloadRadius = 215,
    streamInterval = 0.75,
    maxSpawnsPerUpdate = 4,
    deferInitialSpawn = false,
  } = {}) {
    if (!runtime || typeof runtime.registerUpdate !== 'function') throw new TypeError('NPCManager exige runtime.registerUpdate.');
    if (!robotFactory || typeof robotFactory.createNPC !== 'function') throw new TypeError('NPCManager exige RobotRigFactory.');
    this.runtime = runtime;
    this.robotFactory = robotFactory;
    this.questSystem = questSystem;
    this.profiles = profiles;
    this.routes = routes;
    this.events = events;
    this.activeRadius = Math.max(20, Number(activeRadius) || 165);
    this.unloadRadius = Math.max(this.activeRadius + 10, Number(unloadRadius) || 215);
    this.streamInterval = Math.max(0.2, Number(streamInterval) || 0.75);
    this.maxSpawnsPerUpdate = Math.max(1, Math.floor(maxSpawnsPerUpdate));
    this.deferInitialSpawn = Boolean(deferInitialSpawn);
    this.people = [];
    this.walkers = [];
    this.colliders = [];
    this.interactions = [];
    this.activeProfiles = new Map();
    this.activeRoutes = new Map();
    this.spawned = false;
    this.installed = false;
    this.disposed = false;
    this.elapsed = 0;
    this.spawnedTotal = 0;
    this.unloadedTotal = 0;
    this.unregisterUpdate = null;
  }

  install() {
    if (this.installed) return this;
    this.spawn();
    this.unregisterUpdate = this.runtime.registerUpdate((time, dt) => this.update(dt));
    this.installed = true;
    this.events?.emit('npcs:manager-installed', this.getStats());
    return this;
  }

  #distanceTo(x, z, position) {
    return Math.hypot(position.x - x, position.z - z);
  }

  #routeDistance(route, position) {
    let nearest = Number.POSITIVE_INFINITY;
    for (const point of route.points || []) nearest = Math.min(nearest, this.#distanceTo(point[0], point[1], position));
    return nearest;
  }

  #spawnRobot(index, animation, x, z, rotation = 0, y = 0) {
    const npc = this.robotFactory.createNPC(index, animation, x, z, rotation);
    npc.root.position.y = y;
    this.runtime.npcInstances?.push(npc);
    this.spawnedTotal += 1;
    return npc;
  }

  #trackCollider(collider, record) {
    if (!collider) return;
    record.colliders.push(collider);
    this.colliders.push(collider);
  }

  #trackInteraction(interaction, record) {
    if (!interaction) return;
    record.interactions.push(interaction);
    this.interactions.push(interaction);
  }

  #createProfile(profile) {
    const npc = this.#spawnRobot(profile.id, 'Idle_Neutral', profile.x, profile.z, profile.rotation || 0);
    const record = { npc, profile, colliders: [], interactions: [] };
    this.people.push(record);
    this.activeProfiles.set(profile.id, record);
    this.#trackCollider(this.runtime.addCollider?.(profile.x, profile.z, .72, .72, 2), record);
    const interact = this.runtime.addInteraction?.(
      profile.x, profile.z + (profile.z < 0 ? 2.5 : -2.5), 2.6,
      `Conversar com ${profile.name}`,
      () => {
        const lines = profile.lines || ['A cidade muda de rosto, mas nunca descansa.'];
        this.runtime.toast(`${profile.name}: ${lines[Math.floor(Math.random() * lines.length)]}`);
        this.runtime.beep(420, .09, 'triangle', .07);
      }, 0, () => Math.abs(this.runtime.player.position.y) < 8, 2.5,
    );
    this.#trackInteraction(interact, record);
    const quest = profile.quest && this.questSystem?.definitions?.[profile.quest];
    if (quest) {
      const questInteraction = this.runtime.addInteraction?.(
        profile.x + 1.3, profile.z, 2.7, `Aceitar missão: ${quest.name}`,
        () => this.questSystem.start(profile.quest), 0,
        () => Math.abs(this.runtime.player.position.y) < 8, 2.4,
      );
      this.#trackInteraction(questInteraction, record);
    }
    this.events?.emit('npc:spawned', { id: profile.id, name: profile.name, kind: 'static' });
    return record;
  }

  #createWalker(route) {
    if (!Array.isArray(route.points) || route.points.length < 2) return null;
    const [x, z] = route.points[0];
    const npc = this.#spawnRobot(route.id, 'Walk', x, z, 0);
    const record = { ...npc, npc, routeId: route.id, points: route.points, index: 1, speed: route.speed || 1.15 };
    this.walkers.push(record);
    this.activeRoutes.set(route.id, record);
    this.events?.emit('npc:spawned', { id: route.id, kind: 'walker' });
    return record;
  }

  #removeRecord(record) {
    for (const collider of record.colliders || []) {
      this.runtime.removeCollider?.(collider);
      const index = this.colliders.indexOf(collider);
      if (index >= 0) this.colliders.splice(index, 1);
    }
    for (const interaction of record.interactions || []) {
      this.runtime.removeInteraction?.(interaction);
      const index = this.interactions.indexOf(interaction);
      if (index >= 0) this.interactions.splice(index, 1);
    }
    const npc = record.npc || record;
    if (Array.isArray(this.runtime.npcInstances)) {
      const index = this.runtime.npcInstances.indexOf(npc);
      if (index >= 0) this.runtime.npcInstances.splice(index, 1);
    }
    npc.dispose?.();
    this.unloadedTotal += 1;
  }

  #removeProfile(record) {
    this.activeProfiles.delete(record.profile.id);
    const index = this.people.indexOf(record);
    if (index >= 0) this.people.splice(index, 1);
    this.#removeRecord(record);
    this.events?.emit('npc:unloaded', { id: record.profile.id, kind: 'static' });
  }

  #removeWalker(record) {
    this.activeRoutes.delete(record.routeId);
    const index = this.walkers.indexOf(record);
    if (index >= 0) this.walkers.splice(index, 1);
    this.#removeRecord(record);
    this.events?.emit('npc:unloaded', { id: record.routeId, kind: 'walker' });
  }

  #syncStreaming({ initial = false } = {}) {
    const player = this.runtime.player.position;
    for (const record of [...this.people]) {
      const { x, z } = record.profile;
      if (this.#distanceTo(x, z, player) > this.unloadRadius) this.#removeProfile(record);
    }
    for (const record of [...this.walkers]) {
      if (this.#routeDistance(record, player) > this.unloadRadius) this.#removeWalker(record);
    }

    const candidates = [];
    for (const profile of this.profiles) {
      if (this.activeProfiles.has(profile.id)) continue;
      const distance = this.#distanceTo(profile.x, profile.z, player);
      if (distance <= this.activeRadius) candidates.push({ kind: 'static', definition: profile, distance });
    }
    for (const route of this.routes) {
      if (this.activeRoutes.has(route.id) || !Array.isArray(route.points) || route.points.length < 2) continue;
      const distance = this.#routeDistance(route, player);
      if (distance <= this.activeRadius) candidates.push({ kind: 'walker', definition: route, distance });
    }
    candidates.sort((a, b) => a.distance - b.distance);
    const limit = initial ? Number.POSITIVE_INFINITY : this.maxSpawnsPerUpdate;
    let created = 0;
    for (const candidate of candidates) {
      if (created >= limit) break;
      if (candidate.kind === 'static') this.#createProfile(candidate.definition);
      else this.#createWalker(candidate.definition);
      created += 1;
    }
    if (created || initial) {
      this.events?.emit('npcs:stream-updated', {
        created, activeStatic: this.people.length, activeWalkers: this.walkers.length,
        pendingStatic: this.profiles.length - this.activeProfiles.size,
        pendingWalkers: this.routes.length - this.activeRoutes.size,
      });
    }
    return created;
  }

  spawn() {
    if (this.spawned || this.disposed) return false;
    this.spawned = true;
    if (this.deferInitialSpawn) {
      // The first small batch is created by update() after startGame unpauses the runtime.
      this.elapsed = this.streamInterval;
      this.events?.emit('npcs:spawned', {
        static: 0, walkers: 0, queuedStatic: this.profiles.length,
        queuedWalkers: this.routes.length, streamed: true, deferred: true,
      });
      return true;
    }
    this.#syncStreaming({ initial: true });
    this.events?.emit('npcs:spawned', { static: this.people.length, walkers: this.walkers.length, streamed: true });
    return true;
  }

  update(dt) {
    if (!this.spawned || this.disposed || this.runtime.isPaused || this.runtime.isTermOpen || !Number.isFinite(dt) || dt <= 0) return;
    dt = Math.min(dt, .1);
    this.elapsed += dt;
    if (this.elapsed >= this.streamInterval) {
      this.elapsed %= this.streamInterval;
      this.#syncStreaming();
    }
    const player = this.runtime.player.position;
    this.people.forEach(({ npc }) => {
      npc.mx?.update(dt);
      const dx = player.x - npc.root.position.x, dz = player.z - npc.root.position.z;
      if (dx * dx + dz * dz < 64 && Math.abs(player.y - npc.root.position.y) < 8) {
        const angle = Math.atan2(dx, dz) - npc.root.rotation.y;
        npc.root.rotation.y += Math.atan2(Math.sin(angle), Math.cos(angle)) * Math.min(1, dt * 3);
      }
    });
    this.walkers.forEach(walker => {
      walker.mx?.update(dt);
      const target = walker.points[walker.index], root = walker.root.position;
      const dx = target[0] - root.x, dz = target[1] - root.z, length = Math.hypot(dx, dz);
      if (length < .45) { walker.index = (walker.index + 1) % walker.points.length; return; }
      const step = Math.min(length, walker.speed * dt), nx = root.x + dx / length * step, nz = root.z + dz / length * step;
      if (this.runtime.canMove && !this.runtime.canMove(nx, nz, .38, root.y || 0)) { walker.index = (walker.index + 1) % walker.points.length; return; }
      root.x = nx; root.z = nz;
      const angle = Math.atan2(dx, dz) - walker.root.rotation.y;
      walker.root.rotation.y += Math.atan2(Math.sin(angle), Math.cos(angle)) * Math.min(1, dt * 6);
    });
  }

  getStats() {
    return {
      static: this.people.length,
      walkers: this.walkers.length,
      pendingStatic: Math.max(0, this.profiles.length - this.activeProfiles.size),
      pendingWalkers: Math.max(0, this.routes.length - this.activeRoutes.size),
      spawnedTotal: this.spawnedTotal,
      unloadedTotal: this.unloadedTotal,
      spawned: this.spawned,
    };
  }

  dispose() {
    if (this.disposed) return false;
    this.disposed = true;
    this.unregisterUpdate?.(); this.unregisterUpdate = null;
    for (const record of [...this.walkers]) this.#removeWalker(record);
    for (const record of [...this.people]) this.#removeProfile(record);
    this.people.length = this.walkers.length = this.colliders.length = this.interactions.length = 0;
    this.activeProfiles.clear();
    this.activeRoutes.clear();
    this.spawned = this.installed = false;
    this.events?.emit('npcs:disposed', {});
    return true;
  }
}
