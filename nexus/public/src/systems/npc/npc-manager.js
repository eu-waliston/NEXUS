/**
 * NPCManager — coordena o spawn dos NPCs adicionais e os percursos de pedestres.
 * Os NPCs dos distritos ainda existentes são preservados pelo callback anterior.
 */
export class NPCManager {
  constructor({ runtime, questSystem, profiles = [], routes = [], events = null, target = globalThis.window }) {
    if (!runtime) throw new TypeError('NPCManager precisa de runtime.');
    if (!target) throw new TypeError('NPCManager precisa de um target de navegador.');
    this.runtime = runtime;
    this.questSystem = questSystem;
    this.profiles = profiles;
    this.routes = routes;
    this.events = events;
    this.target = target;
    this.people = [];
    this.colliders = [];
    this.interactions = [];
    this.readyHandler = null;
    this.tickHandler = null;
    this.walkers = [];
    this.spawned = false;
    this.previousReady = null;
    this.previousTick = null;
  }

  install() {
    if (this.installed) return this;
    if (!this.runtime.story) throw new Error('NPCManager precisa do adaptador runtime.story.');
    this.previousReady = this.target.__npcReady;
    this.readyHandler = factory => {
      this.previousReady?.(factory);
      this.spawn(factory);
    };
    this.target.__npcReady = this.readyHandler;

    this.previousTick = this.runtime.story.npcTick;
    this.tickHandler = dt => {
      this.previousTick?.(dt);
      this.update(dt);
    };
    this.runtime.story.npcTick = this.tickHandler;

    this.installed = true;
    this.target.NEXUS_NPC_MANAGER = this;
    this.events?.emit('npcs:manager-installed', {});
    return this;
  }

  spawn(createRobot) {
    if (this.spawned || typeof createRobot !== 'function') return;
    this.spawned = true;

    const talk = profile => {
      const npc = createRobot(profile.id, 'Idle_Neutral', profile.x, profile.z, profile.rotation || 0);
      if (!npc?.root) return null;
      this.people.push({ npc, profile });
      const collider = this.runtime.addCollider(profile.x, profile.z, .72, .72, 2);
      if (collider) this.colliders.push(collider);
      const talkInteraction = this.runtime.addInteraction(
        profile.x, profile.z + (profile.z < 0 ? 2.5 : -2.5), 2.6,
        `Conversar com ${profile.name}`,
        () => {
          const lines = profile.lines || ['A cidade muda de rosto, mas nunca descansa.'];
          const line = lines[Math.floor(Math.random() * lines.length)];
          this.runtime.toast(`${profile.name}: ${line}`);
          this.runtime.beep(420, .09, 'triangle', .07);
        }, 0,
        () => Math.abs(this.runtime.player.position.y) < 8,
        2.5,
      );
      if (talkInteraction) this.interactions.push(talkInteraction);
      if (profile.quest) {
        const quest = this.questSystem?.definitions?.[profile.quest];
        if (quest) {
          const questInteraction = this.runtime.addInteraction(
          profile.x + 1.3, profile.z, 2.7,
          `Aceitar missão: ${quest.name}`,
          () => this.questSystem.start(profile.quest), 0,
          () => Math.abs(this.runtime.player.position.y) < 8,
          2.4,
          );
          if (questInteraction) this.interactions.push(questInteraction);
        }
      }
      return npc;
    };

    this.profiles.forEach(talk);

    this.routes.forEach(route => {
      if (!Array.isArray(route.points) || route.points.length < 2) return;
      const first = route.points[0];
      const npc = createRobot(route.id, 'Walk', first[0], first[1], 0);
      if (npc?.root) this.walkers.push(Object.assign(npc, { points: route.points, index: 1, speed: route.speed }));
    });

    this.target.__nexusV50NPCs = this.people.map(item => item.npc).concat(this.walkers);
    this.events?.emit('npcs:spawned', { static: this.people.length, walkers: this.walkers.length });
  }

  update(dt) {
    if (!this.spawned || this.runtime.isPaused || this.runtime.isTermOpen) return;
    if (!Number.isFinite(dt) || dt <= 0) return;
    dt = Math.min(dt, .1);
    const player = this.runtime.player.position;

    this.people.forEach(({ npc }) => {
      npc.mx?.update(dt);
      const dx = player.x - npc.root.position.x;
      const dz = player.z - npc.root.position.z;
      if (dx * dx + dz * dz < 64 && Math.abs(player.y - npc.root.position.y) < 8) {
        const angle = Math.atan2(dx, dz) - npc.root.rotation.y;
        npc.root.rotation.y += Math.atan2(Math.sin(angle), Math.cos(angle)) * Math.min(1, dt * 3);
      }
    });

    this.walkers.forEach(walker => {
      walker.mx?.update(dt);
      const root = walker.root.position;
      if (Math.hypot(player.x - root.x, player.z - root.z) > 145) return;
      const target = walker.points[walker.index];
      const dx = target[0] - root.x;
      const dz = target[1] - root.z;
      const length = Math.hypot(dx, dz);
      if (length < .45) {
        walker.index = (walker.index + 1) % walker.points.length;
        return;
      }

      const step = Math.min(length, walker.speed * dt);
      const nextX = root.x + dx / length * step;
      const nextZ = root.z + dz / length * step;
      if (this.target.__npcCanMove && !this.target.__npcCanMove(nextX, nextZ, .38, 0)) {
        walker.index = (walker.index + 1) % walker.points.length;
        return;
      }
      root.x = nextX;
      root.z = nextZ;
      const desired = Math.atan2(dx, dz) - walker.root.rotation.y;
      walker.root.rotation.y += Math.atan2(Math.sin(desired), Math.cos(desired)) * Math.min(1, dt * 6);
    });
  }

  getStats() {
    return { static: this.people.length, walkers: this.walkers.length, spawned: this.spawned };
  }

  dispose() {
    if (this.installed) {
      if (this.target.__npcReady === this.readyHandler) this.target.__npcReady = this.previousReady;
      if (this.runtime.story.npcTick === this.tickHandler) this.runtime.story.npcTick = this.previousTick;
    }
    for (const item of this.people) this.runtime.scene?.remove(item.npc.root);
    for (const walker of this.walkers) this.runtime.scene?.remove(walker.root);
    const managed = new Set([
      ...this.people.map(item => item.npc),
      ...this.walkers,
    ]);
    if (Array.isArray(this.target.__nexusNpcInstances)) {
      this.target.__nexusNpcInstances = this.target.__nexusNpcInstances.filter(npc => !managed.has(npc));
    }
    if (Array.isArray(this.target.__nexusV50NPCs)) this.target.__nexusV50NPCs = [];
    if (typeof this.runtime.removeCollider === 'function') this.colliders.forEach(collider => this.runtime.removeCollider(collider));
    if (typeof this.runtime.removeInteraction === 'function') this.interactions.forEach(item => this.runtime.removeInteraction(item));
    this.colliders.length = 0;
    this.interactions.length = 0;
    this.people.length = 0;
    this.walkers.length = 0;
    this.spawned = false;
    this.installed = false;
    if (this.target.NEXUS_NPC_MANAGER === this) delete this.target.NEXUS_NPC_MANAGER;
  }
}
