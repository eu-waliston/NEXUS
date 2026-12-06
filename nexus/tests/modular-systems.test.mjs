import test from 'node:test';
import assert from 'node:assert/strict';
import { QuestSystem } from '../public/src/systems/quests/quest-system.js';
import { NPCManager } from '../public/src/systems/npc/npc-manager.js';
import { TrafficSystem } from '../public/src/systems/traffic/traffic-system.js';
import { WorldBuilder } from '../public/src/world/world-builder.js';
import { GameEngine } from '../public/src/engine/game-engine.js';
import { RoadNetwork } from '../public/src/world/road-network.js';
import { VehicleRegistry } from '../public/src/entities/vehicles/vehicle-registry.js';
import { createWorldContext } from '../public/src/core/world-context.js';
import { beginDistrictScope } from '../public/src/world/district-scope.js';
import { createEventBus } from '../public/src/core/event-bus.js';

function makeMarkerThree() {
  class Mesh {
    constructor(geometry, material) {
      this.geometry = geometry;
      this.material = material;
      this.visible = true;
      this.position = { set: (x, y, z) => Object.assign(this.position, { x, y, z }) };
    }
  }
  return {
    MeshStandardMaterial: class { constructor(options) { Object.assign(this, options); } },
    OctahedronGeometry: class { constructor(radius, detail) { this.radius = radius; this.detail = detail; } },
    Mesh,
  };
}

const questDefinitions = {
  market: { name: 'Sinais Perdidos', count: 2, reward: 35, items: [[1, 2], [3, 4]], log: 'Fragmentos de sinal' },
  industry: { name: 'Pressão Zero', count: 3, reward: 40, items: [], log: 'Válvulas industriais' },
};

test('QuestSystem controls marker visibility, progress, rewards and reset', () => {
  const scene = { children: [], add(mesh) { this.children.push(mesh); } };
  const interactions = [];
  const state = { cr: 10, inv: {} };
  const flags = { valves: 0 };
  const bus = createEventBus();
  const events = [];
  bus.on('quest:started', payload => events.push(`start:${payload.id}`));
  bus.on('quest:completed', payload => events.push(`complete:${payload.id}`));
  const runtime = {
    THREE: makeMarkerThree(), scene, state, flags,
    addInteraction(...args) { interactions.push(args); },
    wrapObjective(fn) { this.objectiveDecorator = fn; return () => { this.objectiveDecorator = null; }; },
    objective() {}, save() { this.saved = (this.saved || 0) + 1; },
    toast() {}, beep() {},
  };
  const quests = new QuestSystem({ definitions: questDefinitions, runtime, events: bus }).initialize();

  assert.equal(scene.children.length, 2);
  assert.equal(interactions.length, 2);
  assert.equal(scene.children[0].visible, false);
  assert.equal(quests.start('market'), true);
  assert.equal(scene.children[0].visible, true);
  assert.equal(quests.collect('market', 'node-1'), true);
  assert.equal(scene.children[0].visible, false);
  assert.equal(quests.collect('market', 'node-1'), false);
  assert.equal(quests.collect('market', 'node-2'), true);
  assert.equal(quests.getProgress('market').status, 'done');
  assert.equal(state.cr, 45);
  assert.equal(state.inv['Registro: Sinais Perdidos'], 1);
  assert.deepEqual(events, ['start:market', 'complete:market']);
  assert.equal(quests.start('industry'), true);
  flags.valves = 3;
  assert.equal(quests.complete('industry'), true);
  assert.equal(state.cr, 85);
  quests.reset();
  assert.deepEqual(state.sideQuests, {});
  assert.ok(runtime.saved >= 4);
});

test('NPCManager wraps legacy hooks, spawns population and disposes its additions', () => {
  const target = {
    __npcCanMove: () => true,
    __nexusNpcInstances: [],
    legacyReadyCalled: false,
    __npcReady: factory => { target.legacyReadyCalled = typeof factory === 'function'; },
  };
  const scene = { removed: [], remove(root) { this.removed.push(root); } };
  const colliders = [];
  let previousTicks = 0;
  const runtime = {
    scene,
    player: { position: { x: 0, y: 0, z: 0 } },
    isPaused: false, isTermOpen: false,
    story: { npcTick() { previousTicks += 1; } },
    addCollider(x, z, w, d, h) { const collider = { x, z, w, d, h }; colliders.push(collider); return collider; },
    removeCollider(collider) { colliders.splice(colliders.indexOf(collider), 1); },
    addInteraction(...args) { return { args }; },
    removeInteraction() { this.removedInteractions = (this.removedInteractions || 0) + 1; },
    toast() {}, beep() {},
  };
  const questSystem = { definitions: {}, start() {} };
  const manager = new NPCManager({
    runtime, questSystem, target,
    profiles: [{ id: 1, x: 2, z: 3, name: 'NOVA-3', lines: ['online'] }],
    routes: [{ id: 2, points: [[0, 0], [2, 0]], speed: 1 }],
  }).install();
  const created = [];
  const factory = (id, animation, x, z) => {
    const npc = {
      root: { position: { x, y: 0, z }, rotation: { y: 0 }, visible: true },
      mx: { update() {} }, id, animation,
    };
    created.push(npc);
    target.__nexusNpcInstances.push(npc);
    return npc;
  };
  target.__npcReady(factory);
  assert.equal(target.legacyReadyCalled, true);
  assert.equal(manager.getStats().static, 1);
  assert.equal(manager.getStats().walkers, 1);
  assert.equal(colliders.length, 1);
  runtime.story.npcTick(.016);
  assert.equal(previousTicks, 1);
  assert.equal(created.length, 2);
  assert.equal(manager.getStats().spawned, true);
  manager.dispose();
  assert.equal(target.__npcReady, manager.previousReady);
  assert.equal(runtime.story.npcTick, manager.previousTick);
  assert.equal(colliders.length, 0);
  assert.equal(scene.removed.length, 2);
  assert.equal(target.__nexusNpcInstances.length, 0);
  assert.equal(runtime.removedInteractions, 1);
});

test('TrafficSystem advances routed vehicles, updates police lights and reports statistics', () => {
  const makeGroup = () => ({
    position: { x: 0, y: 0, z: 0, set(x, y, z) { Object.assign(this, { x, y, z }); } },
    rotation: { y: 0, z: 0 }, userData: { assetReady: true }, visible: true,
  });
  const car = {
    g: makeGroup(), R: { N: 4, S: [[0, 0], [0, 10], [10, 10], [10, 0]], tg: [[0, 1], [1, 0], [0, -1], [-1, 0]] },
    s: .1, v: 1, vm: 2, a: 0, isPolice: true, fleetIndex: 0,
  };
  car.g.userData.policeLights = { red: { visible: false }, blue: { visible: false } };
  const flyGroup = makeGroup();
  const runtime = {
    cars: [car], fly: [{ g: flyGroup, u: 0, dr: 1, sp: 2, y: 20, i: 0, ax: 'x', fx: 0 }],
    player: { position: { x: 100, y: 0, z: 100 } }, colliders: [], npcInstances: [], beep() {},
  };
  const traffic = new TrafficSystem(runtime);
  traffic.update(1, .016);
  assert.ok(car.s > .1);
  assert.equal(car.g.visible, true);
  assert.equal(car.g.rotation.z, 0);
  assert.ok(flyGroup.position.x > 0);
  assert.deepEqual(traffic.getStats(), { vehicles: 1, moving: 1, stopped: 0, police: 1, flying: 1, updates: 1 });
  traffic.update(1.016, 0);
  assert.equal(traffic.updates, 1);
});

test('WorldBuilder loads and builds registered district stages in order', async () => {
  const target = {};
  const built = [];
  const builder = new WorldBuilder({
    target,
    loader: async paths => {
      assert.deepEqual(paths, ['district-a.js', 'district-b.js']);
      target.NEXUS_WORLD_BUILDERS.register('district-a', () => { built.push('a'); return () => built.push('dispose-a'); });
      target.NEXUS_WORLD_BUILDERS.register('district-b', () => { built.push('b'); return { dispose() { built.push('dispose-b'); } }; });
    },
  });
  await builder.buildStage([
    { name: 'district-a', path: 'district-a.js' },
    { name: 'district-b', path: 'district-b.js' },
  ]);
  assert.deepEqual(built, ['a', 'b']);
  assert.deepEqual(builder.getRegisteredBuilders(), ['district-a', 'district-b']);
  assert.deepEqual(builder.getBuiltStages(), ['district-a', 'district-b']);
  assert.equal(builder.build('district-a'), false);
  assert.equal(builder.dispose('district-a'), true);
  assert.equal(builder.dispose('district-b'), true);
  assert.deepEqual(built, ['a', 'b', 'dispose-a', 'dispose-b']);
  assert.deepEqual(builder.getBuiltStages(), []);
  await builder.buildStage([
    { name: 'district-a', path: 'district-a.js' },
    { name: 'district-b', path: 'district-b.js' },
  ]);
  assert.deepEqual(built, ['a', 'b', 'dispose-a', 'dispose-b', 'a', 'b']);
  assert.throws(() => builder.build('unknown'), /não registrado/);
});

test('GameEngine owns one RAF loop and cancels it when stopped', () => {
  let nextId = 0;
  const queued = new Map();
  const canceled = [];
  const requestFrame = callback => { const id = ++nextId; queued.set(id, callback); return id; };
  const cancelFrame = id => { canceled.push(id); queued.delete(id); };
  const frames = [];
  const engine = new GameEngine({ frame: time => frames.push(time) }, { requestFrame, cancelFrame });
  assert.equal(engine.start(), true);
  assert.equal(engine.start(), false);
  const [firstId, firstCallback] = [...queued.entries()][0];
  queued.delete(firstId);
  firstCallback(16.7);
  assert.deepEqual(frames, [16.7]);
  assert.equal(queued.size, 1);
  assert.equal(engine.stop(), true);
  assert.equal(queued.size, 0);
  assert.deepEqual(canceled, [2]);
  assert.equal(engine.running, false);
});

test('GameEngine stops and emits an error when a frame callback throws', () => {
  let scheduled = null;
  let canceled = null;
  const received = [];
  const events = createEventBus();
  events.on('engine:error', ({ error }) => received.push(error.message));
  const engine = new GameEngine(
    { frame() { throw new Error('render failure'); } },
    {
      events,
      requestFrame(callback) { scheduled = callback; return 17; },
      cancelFrame(id) { canceled = id; },
    },
  );
  engine.start();
  const originalConsoleError = console.error;
  console.error = () => {};
  try { scheduled(33.3); } finally { console.error = originalConsoleError; }
  assert.equal(engine.running, false);
  assert.deepEqual(received, ['render failure']);
  assert.equal(canceled, null);
});


test('RoadNetwork creates smoothed closed routes and supports deterministic disposal', () => {
  const events = createEventBus();
  const received = [];
  events.on('roads:route-registered', payload => received.push(`add:${payload.name}`));
  events.on('roads:route-removed', payload => received.push(`remove:${payload.name}`));
  const roads = new RoadNetwork({ events });
  const route = roads.createClosedRoute('central-loop', [[0, 0], [30, 0], [30, 30], [0, 30]], 5);
  assert.equal(route.closed, true);
  assert.ok(route.N > 30);
  assert.equal(route.S.length, route.tg.length);
  assert.equal(route.N, route.S.length);
  assert.ok(route.tg.every(([x, z]) => Math.abs(Math.hypot(x, z) - 1) < 1e-6));
  assert.deepEqual(roads.getRouteNames(), ['central-loop']);
  assert.equal(roads.removeMany(['central-loop', 'missing']), 1);
  assert.deepEqual(received, ['add:central-loop', 'remove:central-loop']);
  assert.equal(roads.getStats().routes, 0);
  assert.throws(() => roads.createClosedRoute('bad', [[0, 0], [1, 1]], 2), /ao menos três vértices/);
});

test('VehicleRegistry deduplicates all vehicle categories and disposes registrations', () => {
  const events = createEventBus();
  const received = [];
  events.on('vehicles:registered', payload => received.push(payload.added));
  const registry = new VehicleRegistry({ events });
  const first = { g: {} }, second = { g: {} };
  const dispose = registry.registerMany('road', [first, second, first], { assetGroup: 'mint' });
  registry.register('police', first, { role: 'police' });
  assert.deepEqual(received, [2, 1]);
  assert.equal(registry.getAll().length, 2);
  assert.equal(registry.getAssetRoots().length, 2);
  assert.deepEqual(registry.getStats().categories, { road: 2, police: 1 });
  assert.equal(registry.getMetadata(second).assetGroup, 'mint');
  assert.equal(dispose(), 2);
  assert.equal(registry.getCollection('road').length, 0);
  assert.equal(registry.getAll().length, 1);
});

test('WorldContext exposes explicit services and forwards mutable runtime hooks', () => {
  const scene = { children: [] };
  const core = { scene, yaw: 0, vy: 0, get paused() { return true; } };
  const story = { flags: { visited: false }, liveTick: null, npcTick: null };
  const target = { document: { body: {} }, THREE: { revision: 'mock' }, NEXUS_ASSETS: { KX: { asp: 'texture' } } };
  const roadNetwork = { id: 'roads' };
  const vehicleRegistry = { id: 'vehicles' };
  const context = createWorldContext({ core, story, target, roadNetwork, vehicleRegistry });
  assert.equal(context.scene, scene);
  assert.equal(context.THREE.revision, 'mock');
  assert.equal(context.KX.asp, 'texture');
  assert.equal(context.roadNetwork, roadNetwork);
  assert.equal(context.vehicleRegistry, vehicleRegistry);
  assert.equal(context.paused, true);
  const tick = () => {};
  context.liveTick = tick;
  context.yaw = 1.25;
  assert.equal(story.liveTick, tick);
  assert.equal(core.yaw, 1.25);
  assert.throws(() => { context.unregisteredDependency = true; }, /não permite criar dependência implícita/);
});

test('WorldBuilder runs native build(context) modules and rolls back failed stages', async () => {
  const target = {};
  const log = [];
  const builder = new WorldBuilder({ target, loader: async () => { throw new Error('unexpected legacy load'); } });
  const context = { id: 'world-context' };
  await builder.buildStage([
    { name: 'native-a', build(received) { assert.equal(received, context); log.push('build-a'); return () => log.push('dispose-a'); } },
    { name: 'native-b', build(received) { assert.equal(received, context); log.push('build-b'); return { dispose() { log.push('dispose-b'); } }; } },
  ], context);
  assert.deepEqual(log, ['build-a', 'build-b']);
  assert.deepEqual(builder.getBuiltStages(), ['native-a', 'native-b']);
  assert.equal(builder.disposeAll(), 2);
  assert.deepEqual(log, ['build-a', 'build-b', 'dispose-b', 'dispose-a']);

  await assert.rejects(builder.buildStage([
    { name: 'native-good', build() { log.push('build-good'); return () => log.push('rollback-good'); } },
    { name: 'native-bad', build() { throw new Error('broken district'); } },
  ], context), /Falha ao construir native-bad/);
  assert.ok(log.includes('rollback-good'));
  assert.deepEqual(builder.getBuiltStages(), []);
});


test('DistrictScope disposes owned objects and restores only globals/hooks it still owns', () => {
  const originalTick = () => 'original';
  const districtTick = () => 'district';
  const externalTick = () => 'external';
  const target = {
    legacySlot: 'before-district',
    document: { body: { children: [] } },
  };
  const scene = {
    children: [],
    add(object) { this.children.push(object); },
    remove(object) { this.children.splice(this.children.indexOf(object), 1); },
  };
  const colliders = [];
  const occ = [];
  const interactions = [];
  const emitted = [];
  const context = {
    scene, colliders, occ, interactions, window: target,
    liveTick: originalTick, npcTick: null, npcInit: null,
    events: { emit(name, payload) { emitted.push([name, payload]); } },
  };
  const scope = beginDistrictScope(context, 'market', { globalKeys: ['legacySlot'] });
  const geometry = { disposed: false, dispose() { this.disposed = true; } };
  const root = {
    geometry,
    traverse(callback) { callback(this); },
  };
  const collider = { id: 'market-collider' };
  const occluder = { id: 'market-occluder' };
  const interaction = { id: 'market-interaction' };
  const domNode = { removed: false, remove() { this.removed = true; target.document.body.children.splice(target.document.body.children.indexOf(this), 1); } };

  target.legacySlot = 'market-owned';
  context.liveTick = districtTick;
  scene.add(root);
  colliders.push(collider);
  occ.push(occluder);
  interactions.push(interaction);
  target.document.body.children.push(domNode);
  scope.captureGlobals();

  // Another subsystem takes ownership after the district has finished building.
  target.legacySlot = 'new-subsystem-owner';
  context.liveTick = externalTick;

  assert.equal(scope.dispose(), true);
  assert.equal(scope.dispose(), false);
  assert.equal(target.legacySlot, 'new-subsystem-owner');
  assert.equal(context.liveTick, externalTick);
  assert.deepEqual(scene.children, []);
  assert.equal(geometry.disposed, true);
  assert.deepEqual(colliders, []);
  assert.deepEqual(occ, []);
  assert.deepEqual(interactions, []);
  assert.equal(domNode.removed, true);
  assert.deepEqual(emitted, [['district:disposed', { name: 'market' }]]);
});
