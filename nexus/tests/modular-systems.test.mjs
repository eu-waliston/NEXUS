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
      this.geometry = geometry; this.material = material; this.visible = true;
      this.position = { set: (x, y, z) => Object.assign(this.position, { x, y, z }) };
    }
  }
  return {
    MeshStandardMaterial: class { constructor(options) { Object.assign(this, options); } dispose() {} },
    OctahedronGeometry: class { constructor(radius, detail) { this.radius = radius; this.detail = detail; } dispose() {} },
    Mesh,
  };
}

const questDefinitions = {
  market: { name: 'Sinais Perdidos', count: 2, reward: 35, items: [[1, 2], [3, 4]], log: 'Fragmentos de sinal' },
  industry: { name: 'Pressão Zero', count: 3, reward: 40, items: [], log: 'Válvulas industriais' },
};

test('QuestSystem controla marcadores, progresso, recompensas e reset', () => {
  const scene = { children: [], add(mesh) { this.children.push(mesh); }, remove(mesh) { this.children.splice(this.children.indexOf(mesh), 1); } };
  const interactions = [], state = { cr: 10, inv: {} }, flags = { valves: 0 };
  const bus = createEventBus(), events = [];
  bus.on('quest:started', payload => events.push(`start:${payload.id}`));
  bus.on('quest:completed', payload => events.push(`complete:${payload.id}`));
  const runtime = {
    THREE: makeMarkerThree(), scene, state, flags, addInteraction(...args) { interactions.push(args); return args; },
    removeInteraction() {}, objective() {}, save() { this.saved = (this.saved || 0) + 1; }, toast() {}, beep() {},
  };
  const quests = new QuestSystem({ definitions: questDefinitions, runtime, events: bus }).initialize();
  assert.equal(scene.children.length, 2);
  assert.equal(quests.start('market'), true);
  assert.equal(scene.children[0].visible, true);
  assert.equal(quests.collect('market', 'node-1'), true);
  assert.equal(quests.collect('market', 'node-2'), true);
  assert.equal(quests.getProgress('market').status, 'done');
  assert.equal(state.cr, 45);
  assert.equal(state.inv['Registro: Sinais Perdidos'], 1);
  assert.deepEqual(events, ['start:market', 'complete:market']);
  quests.start('industry'); flags.valves = 3; assert.equal(quests.complete('industry'), true);
  quests.reset(); assert.deepEqual(state.sideQuests, {}); quests.dispose();
  assert.equal(scene.children.length, 0);
});

test('NPCManager cria robôs via factory injetada e descarta entidades/colisores/interações', () => {
  const removed = [], colliders = [], interactions = [], npcInstances = [];
  const runtime = {
    player: { position: { x: 0, y: 0, z: 0 } }, isPaused: false, isTermOpen: false, npcInstances,
    registerUpdate(callback) { this.update = callback; return () => { this.update = null; }; },
    addCollider(...args) { const item = { args }; colliders.push(item); return item; },
    removeCollider(item) { colliders.splice(colliders.indexOf(item), 1); },
    addInteraction(...args) { const item = { args }; interactions.push(item); return item; },
    removeInteraction(item) { interactions.splice(interactions.indexOf(item), 1); },
    toast() {}, beep() {}, canMove: () => true,
  };
  const robotFactory = { createNPC(id, animation, x, z) {
    const npc = { id, root: { position: { x, y: 0, z }, rotation: { y: 0 }, visible: true }, mx: { update() {} }, dispose() { removed.push(id); } };
    return npc;
  } };
  const manager = new NPCManager({ runtime, robotFactory, profiles: [{ id: 1, x: 2, z: 3, name: 'NOVA-3' }], routes: [{ id: 2, points: [[0, 0], [2, 0]] }] }).install();
  assert.deepEqual(manager.getStats(), { static: 1, walkers: 1, pendingStatic: 0, pendingWalkers: 0, spawnedTotal: 2, unloadedTotal: 0, spawned: true });
  runtime.update(0, .016);
  manager.dispose();
  assert.deepEqual(removed, [2, 1]);
  assert.equal(colliders.length, 0);
  assert.equal(interactions.length, 0);
  assert.equal(npcInstances.length, 0);
  assert.equal(runtime.update, null);
});

test('NPCManager pode adiar o spawn inicial até a partida ser liberada', () => {
  const created = [], colliders = [], interactions = [], npcInstances = [];
  const runtime = {
    player: { position: { x: 0, y: 0, z: 0 } }, isPaused: true, isTermOpen: false, npcInstances,
    registerUpdate(callback) { this.update = callback; return () => { this.update = null; }; },
    addCollider(...args) { const item = { args }; colliders.push(item); return item; },
    removeCollider(item) { const index = colliders.indexOf(item); if (index >= 0) colliders.splice(index, 1); },
    addInteraction(...args) { const item = { args }; interactions.push(item); return item; },
    removeInteraction(item) { const index = interactions.indexOf(item); if (index >= 0) interactions.splice(index, 1); },
    toast() {}, beep() {}, canMove: () => true,
  };
  const robotFactory = { createNPC(id, animation, x, z) {
    created.push(id);
    return { id, root: { position: { x, y: 0, z }, rotation: { y: 0 }, visible: true }, mx: { update() {} }, dispose() {} };
  } };
  const manager = new NPCManager({
    runtime, robotFactory, deferInitialSpawn: true, maxSpawnsPerUpdate: 1, streamInterval: .2,
    profiles: [{ id: 11, x: 1, z: 1, name: 'BOOT-NPC' }],
    routes: [{ id: 12, points: [[10, 0], [11, 0]] }],
  }).install();
  assert.deepEqual(created, []);
  manager.update(.5);
  assert.deepEqual(created, []);
  runtime.isPaused = false;
  manager.update(.016);
  assert.deepEqual(created, [11]);
  manager.update(.1);
  manager.update(.1);
  assert.deepEqual(created, [11, 12]);
  assert.equal(manager.getStats().static, 1);
  assert.equal(manager.getStats().walkers, 1);
  manager.dispose();
});

test('NPCManager streams NPCs by distance and releases world registrations', () => {
  const colliders = [], interactions = [], npcInstances = [], created = [], removed = [];
  const runtime = {
    player: { position: { x: 0, y: 0, z: 0 } }, isPaused: false, isTermOpen: false, npcInstances,
    registerUpdate(callback) { this.update = callback; return () => { this.update = null; }; },
    addCollider(...args) { const item = { args }; colliders.push(item); return item; },
    removeCollider(item) { const index = colliders.indexOf(item); if (index >= 0) colliders.splice(index, 1); },
    addInteraction(...args) { const item = { args }; interactions.push(item); return item; },
    removeInteraction(item) { const index = interactions.indexOf(item); if (index >= 0) interactions.splice(index, 1); },
    toast() {}, beep() {}, canMove: () => true,
  };
  const robotFactory = { createNPC(id, animation, x, z) {
    created.push(id);
    const npc = { id, root: { position: { x, y: 0, z }, rotation: { y: 0 }, visible: true }, mx: { update() {} }, dispose() { removed.push(id); } };
    return npc;
  } };
  const manager = new NPCManager({
    runtime, robotFactory, activeRadius: 20, unloadRadius: 30, streamInterval: .2, maxSpawnsPerUpdate: 1,
    profiles: [{ id: 41, x: 100, z: 0, name: 'FAR-41' }],
    routes: [{ id: 42, points: [[105, 0], [110, 0]] }],
  }).install();
  assert.equal(manager.getStats().static, 0);
  assert.equal(manager.getStats().walkers, 0);
  assert.equal(manager.getStats().pendingStatic, 1);
  runtime.player.position.x = 100;
  manager.update(.1);
  manager.update(.1);
  assert.equal(manager.getStats().static, 1);
  assert.equal(manager.getStats().walkers, 0); // one spawn per streaming tick
  manager.update(.1);
  manager.update(.1);
  assert.equal(manager.getStats().walkers, 1);
  assert.equal(colliders.length, 1);
  assert.ok(interactions.length >= 1);
  runtime.player.position.x = 200;
  manager.update(.1);
  manager.update(.1);
  assert.equal(manager.getStats().static, 0);
  assert.equal(manager.getStats().walkers, 0);
  assert.equal(colliders.length, 0);
  assert.equal(interactions.length, 0);
  assert.deepEqual(removed, [41, 42]);
  assert.equal(npcInstances.length, 0);
  assert.deepEqual(created, [41, 42]);
  manager.dispose();
});

test('TrafficSystem avança carros de rota, viaturas e veículos aéreos', () => {
  const group = () => ({ position: { x: 0, y: 0, z: 0, set(x, y, z) { Object.assign(this, { x, y, z }); } }, rotation: { y: 0, z: 0 }, userData: { assetReady: true }, visible: true });
  const car = { g: group(), R: { N: 4, S: [[0, 0], [0, 10], [10, 10], [10, 0]], tg: [[0, 1], [1, 0], [0, -1], [-1, 0]] }, s: .1, v: 1, vm: 2, a: 0, isPolice: true, fleetIndex: 0 };
  car.g.userData.policeLights = { red: { visible: false }, blue: { visible: false } };
  const fly = group();
  const traffic = new TrafficSystem({ cars: [car], fly: [{ g: fly, u: 0, dr: 1, sp: 2, y: 20, i: 0, ax: 'x', fx: 0 }], player: { position: { x: 100, y: 0, z: 100 } }, colliders: [], npcInstances: [], beep() {} });
  traffic.update(1, .016);
  assert.ok(car.s > .1); assert.equal(car.g.visible, true); assert.ok(fly.position.x > 0);
  assert.deepEqual(traffic.getStats(), { vehicles: 1, moving: 1, stopped: 0, police: 1, flying: 1, updates: 1 });
});

test('WorldBuilder executa builders ES Modules em ordem e desfaz etapas com erro', async () => {
  const built = [], builder = new WorldBuilder();
  const context = { id: 'ctx' };
  await builder.buildStage([
    { name: 'district-a', build(received) { assert.equal(received, context); built.push('a'); return () => built.push('dispose-a'); } },
    { name: 'district-b', build() { built.push('b'); return { dispose() { built.push('dispose-b'); } }; } },
  ], context);
  assert.deepEqual(built, ['a', 'b']);
  assert.equal(builder.disposeAll(), 2);
  assert.deepEqual(built, ['a', 'b', 'dispose-b', 'dispose-a']);
  await assert.rejects(builder.buildStage([
    { name: 'ok', build() { built.push('ok'); return () => built.push('rollback-ok'); } },
    { name: 'bad', build() { throw new Error('broken district'); } },
  ], context), /Falha ao construir bad/);
  assert.ok(built.includes('rollback-ok'));
  assert.deepEqual(builder.getBuiltStages(), []);
});

test('WorldBuilder permite ceder o controle entre builders durante o boot', async () => {
  const calls = [], builder = new WorldBuilder();
  await builder.buildStage([
    { name: 'first', build() { calls.push('build:first'); } },
    { name: 'second', build() { calls.push('build:second'); } },
  ], {}, {
    yieldControl: async ({ name }) => calls.push(`yield:${name}`),
    onProgress: ({ name }) => calls.push(`progress:${name}`),
  });
  assert.deepEqual(calls, [
    'yield:first', 'build:first', 'progress:first',
    'yield:second', 'build:second', 'progress:second',
  ]);
});

test('GameEngine mantém um único RAF e cancela ao parar', () => {
  let id = 0; const queued = new Map(), frames = [], canceled = [];
  const engine = new GameEngine({ frame: time => frames.push(time) }, {
    requestFrame(callback) { const next = ++id; queued.set(next, callback); return next; },
    cancelFrame(next) { canceled.push(next); queued.delete(next); },
  });
  assert.equal(engine.start(), true); assert.equal(engine.start(), false);
  const [frameId, callback] = [...queued.entries()][0]; queued.delete(frameId); callback(16.7);
  assert.deepEqual(frames, [16.7]); assert.equal(queued.size, 1);
  engine.stop(); assert.equal(queued.size, 0); assert.deepEqual(canceled, [2]);
});

test('RoadNetwork cria rotas fechadas suavizadas e remove registros', () => {
  const roads = new RoadNetwork();
  const route = roads.createClosedRoute('central-loop', [[0, 0], [30, 0], [30, 30], [0, 30]], 5);
  assert.equal(route.closed, true); assert.ok(route.N > 30); assert.equal(route.S.length, route.tg.length);
  assert.equal(roads.removeMany(['central-loop']), 1); assert.equal(roads.getStats().routes, 0);
});

test('VehicleRegistry deduplica veículos entre categorias', () => {
  const registry = new VehicleRegistry(); const first = { g: {} }, second = { g: {} };
  const unregister = registry.registerMany('road', [first, second, first]);
  registry.register('police', first);
  assert.equal(registry.getAll().length, 2); assert.equal(registry.getStats().categories.road, 2);
  assert.equal(unregister(), 2); assert.equal(registry.getAll().length, 1);
});

test('WorldContext injeta serviços explícitos sem Proxy nem alvo global', () => {
  const scene = { children: [] }, events = createEventBus(), assets = { KX: { asp: 'texture' } };
  const core = { scene, THREE: { revision: 'mock' }, player: {}, colliders: [], registerUpdate() {}, addCollider() {}, removeCollider() {}, addInteraction() {}, removeInteraction() {}, yaw: 0 };
  const story = { flags: { visited: false }, npc: null };
  const doc = { body: { children: [] } }, registry = { id: 'assets' }, storage = { id: 'storage' };
  const imageConstructor = class ImageMock {};
  const timers = [], now = () => 123;
  const setTimeoutRef = (callback, delay) => { const timer = { callback, delay }; timers.push(timer); return timer; };
  const clearTimeoutRef = timer => { const index = timers.indexOf(timer); if (index >= 0) timers.splice(index, 1); };
  const context = createWorldContext({ core, story, events, assets, assetRegistry: registry, storage, documentRef: doc, ImageCtor: imageConstructor, setTimeoutRef, clearTimeoutRef, now });
  assert.equal(context.THREE.revision, 'mock'); assert.equal(context.KX.asp, 'texture');
  assert.equal(context.assetRegistry, registry); assert.equal(context.storage, storage); assert.equal(context.document, doc); assert.equal(context.ImageCtor, imageConstructor); assert.equal(context.setTimeoutRef, setTimeoutRef); assert.equal(context.clearTimeoutRef, clearTimeoutRef); assert.equal(context.now(), 123); assert.equal('windowRef' in context, false);
  assert.equal(context.canNPCMove(10, 10), true);
  assert.equal(Object.getPrototypeOf(context), Object.prototype);
});

test('DistrictScope descarta apenas objetos, colisores e interações que pertencem ao distrito', () => {
  const scene = { children: [], add(object) { this.children.push(object); }, remove(object) { this.children.splice(this.children.indexOf(object), 1); } };
  const colliders = [], occ = [], interactions = [], updates = new Set();
  const context = { scene, colliders, occ, interactions, document: { body: { children: [] } }, events: createEventBus(), registerUpdate(fn) { updates.add(fn); return () => updates.delete(fn); }, removeCollider(item) { colliders.splice(colliders.indexOf(item), 1); }, removeInteraction(item) { interactions.splice(interactions.indexOf(item), 1); } };
  const scope = beginDistrictScope(context, 'market');
  const geometry = { disposed: false, dispose() { this.disposed = true; } };
  scene.add({ geometry, traverse(callback) { callback(this); } });
  colliders.push({ id: 'market' }); occ.push({ id: 'market' }); interactions.push({ id: 'market' });
  scope.registerUpdate(() => {});
  assert.equal(scope.dispose(), true); assert.equal(scope.dispose(), false);
  assert.equal(scene.children.length, 0); assert.equal(geometry.disposed, true);
  assert.deepEqual(colliders, []); assert.deepEqual(occ, []); assert.deepEqual(interactions, []); assert.equal(updates.size, 0);
});
