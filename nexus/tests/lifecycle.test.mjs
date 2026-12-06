import test from 'node:test';
import assert from 'node:assert/strict';
import { ResourceManager } from '../public/src/systems/lifecycle/resource-manager.js';
import { ObjectPool } from '../public/src/systems/lifecycle/object-pool.js';
import { DistrictStreamer } from '../public/src/systems/lifecycle/district-streamer.js';
import { PerformanceMonitor } from '../public/src/systems/performance/performance-monitor.js';
import { WorldBuilder } from '../public/src/world/world-builder.js';
import { VehicleRegistry } from '../public/src/entities/vehicles/vehicle-registry.js';

function disposable(flags = {}) {
  return { ...flags, disposed: 0, dispose() { this.disposed += 1; } };
}

function rootWith(geometry, material) {
  const mesh = { geometry, material };
  return { children: [mesh], traverse(callback) { callback(this); callback(mesh); } };
}

test('ResourceManager mantém recursos compartilhados até o último proprietário liberar', () => {
  const texture = disposable({ isTexture: true, image: { width: 16, height: 16 } });
  const material = disposable({ isMaterial: true, map: texture });
  const geometry = disposable({ isBufferGeometry: true, attributes: { position: { array: new Float32Array(9) } } });
  const manager = new ResourceManager();
  const first = manager.retainObjectTree(rootWith(geometry, material), 'district:a');
  const second = manager.retainObjectTree(rootWith(geometry, material), 'district:b');

  assert.equal(manager.getStats().tracked, 3);
  assert.equal(manager.getStats().leases, 2);
  first.release();
  assert.equal(geometry.disposed, 0);
  assert.equal(material.disposed, 0);
  assert.equal(texture.disposed, 0);
  second.release();
  assert.equal(geometry.disposed, 1);
  assert.equal(material.disposed, 1);
  assert.equal(texture.disposed, 1);
  assert.equal(manager.getStats().tracked, 0);
  assert.equal(manager.dispose(), true);
});

test('ResourceManager libera todos os leases de um owner e estima bytes', () => {
  const geometry = disposable({ isBufferGeometry: true, attributes: { position: { array: new Float32Array(30) } } });
  const manager = new ResourceManager();
  manager.retainResource(geometry, 'temporary-scene');
  manager.retainResource(geometry, 'temporary-scene');
  assert.equal(manager.getStats().estimatedBytes, 120);
  assert.equal(manager.releaseOwner('temporary-scene'), 2);
  assert.equal(geometry.disposed, 1);
  assert.equal(manager.getStats().leases, 0);
});

test('ObjectPool reutiliza instâncias, respeita limite idle e destrói excesso', () => {
  let nextId = 0;
  const destroyed = [];
  const pool = new ObjectPool({
    name: 'test-pool', maxIdlePerKey: 1,
    create: key => ({ id: ++nextId, key, resetCount: 0 }),
    reset: item => { item.resetCount += 1; },
    destroy: item => destroyed.push(item.id),
  });
  const first = pool.acquire('cars');
  pool.release('cars', first);
  const reused = pool.acquire('cars');
  assert.equal(reused, first);
  assert.equal(reused.resetCount, 2);
  const second = pool.acquire('cars');
  pool.release('cars', reused);
  pool.release('cars', second);
  assert.deepEqual(destroyed, [second.id]);
  assert.deepEqual(pool.getStats(), { name: 'test-pool', active: 0, idle: 1, created: 2, reused: 1, released: 3, destroyed: 1, disposed: false });
  pool.dispose();
  assert.deepEqual(destroyed, [second.id, first.id]);
});

function fakeGroup() {
  return {
    children: [], visible: true, position: { set() {} }, rotation: { set() {} }, userData: {},
    add(child) { this.children.push(child); child.parent = this; },
    remove(child) { this.children = this.children.filter(item => item !== child); child.parent = null; },
    removeFromParent() { this.parent?.remove(this); },
    clear() { this.children.splice(0).forEach(child => { child.parent = null; }); },
  };
}

test('VehicleRegistry mantém registros em pool e reaplica o reset ao reutilizar', () => {
  const registry = new VehicleRegistry({ maxPooledPerCategory: 2 });
  let factoryCalls = 0;
  const resetPhases = [];
  const factory = () => { factoryCalls += 1; return { g: fakeGroup(), route: 'unset', speed: 0 }; };
  const reset = (record, phase = {}) => {
    resetPhases.push(phase.phase || 'acquire');
    record.g.clear();
    record.g.visible = false;
    record.route = 'unset';
    record.speed = 0;
  };
  const first = registry.acquireRecord('road', factory, reset);
  first.g.add({ id: 'glb-child' });
  registry.register('road', first);
  registry.unregisterMany('road', [first]);
  assert.equal(registry.getStats().pools.road.idle, 1);
  assert.equal(first.g.children.length, 0);

  const reused = registry.acquireRecord('road', factory, reset);
  assert.equal(reused, first);
  assert.equal(factoryCalls, 1);
  assert.deepEqual(resetPhases, ['release', 'acquire']);
  registry.register('road', reused);
  registry.unregisterMany('road', [reused]);
  registry.clear();
});

test('DistrictStreamer carrega e descarrega distrito com histerese', () => {
  const worldBuilder = new WorldBuilder();
  let liveObjects = 0;
  worldBuilder.register('market', () => { liveObjects += 1; return () => { liveObjects -= 1; }; });
  const player = { position: { x: 0, z: 0 } };
  const streamer = new DistrictStreamer({
    worldBuilder, context: {}, player, checkInterval: .25,
    regions: [{ name: 'market', builders: ['market'], center: { x: 0, z: 0 }, loadRadius: 10, unloadRadius: 15 }],
  });
  streamer.update(.25);
  assert.equal(liveObjects, 1);
  assert.equal(streamer.getStats()[0].loaded, true);
  player.position.x = 20;
  streamer.update(.25);
  assert.equal(liveObjects, 0);
  assert.equal(streamer.getStats()[0].loaded, false);
  streamer.dispose();
});

test('DistrictStreamer prime carrega apenas regiões próximas ao spawn antes do primeiro frame', () => {
  const worldBuilder = new WorldBuilder();
  const built = [];
  for (const name of ['central', 'underworld']) {
    worldBuilder.register(name, () => { built.push(`load:${name}`); return () => built.push(`unload:${name}`); });
  }
  const streamer = new DistrictStreamer({
    worldBuilder, context: {}, player: { position: { x: 0, z: 0 } },
    regions: [
      { name: 'central', builders: ['central'], center: { x: 0, z: 0 }, loadRadius: 50, unloadRadius: 70 },
      { name: 'underworld', builders: ['underworld'], center: { x: 400, z: 0 }, loadRadius: 80, unloadRadius: 110 },
    ],
  });
  streamer.prime();
  assert.deepEqual(built, ['load:central']);
  assert.equal(streamer.getStats().find(item => item.name === 'central').loaded, true);
  assert.equal(streamer.getStats().find(item => item.name === 'underworld').loaded, false);
  streamer.dispose({ unload: true });
  assert.deepEqual(built, ['load:central', 'unload:central']);
});

test('DistrictStreamer primeAsync cede o controle entre regiões próximas', async () => {
  const worldBuilder = new WorldBuilder();
  const built = [], yielded = [];
  for (const name of ['central', 'props', 'underworld']) {
    worldBuilder.register(name, () => { built.push(name); return () => {}; });
  }
  const streamer = new DistrictStreamer({
    worldBuilder, context: {}, player: { position: { x: 0, z: 0 } },
    regions: [
      { name: 'central', builders: ['central'], center: { x: 0, z: 0 }, loadRadius: 50, unloadRadius: 70 },
      { name: 'props', builders: ['props'], center: { x: 4, z: 0 }, loadRadius: 50, unloadRadius: 70 },
      { name: 'underworld', builders: ['underworld'], center: { x: 400, z: 0 }, loadRadius: 80, unloadRadius: 110 },
    ],
  });
  await streamer.primeAsync({ yieldControl: async info => { yielded.push(info.region); } });
  assert.deepEqual(built, ['central', 'props']);
  assert.deepEqual(yielded, ['central', 'props']);
  assert.equal(streamer.getStats().find(item => item.name === 'underworld').loaded, false);
  streamer.dispose({ unload: true });
});

test('DistrictStreamer reverte builders recém-criados quando uma região falha no meio do load', () => {
  const worldBuilder = new WorldBuilder();
  const state = [];
  worldBuilder.register('region-ground', () => { state.push('built-ground'); return () => state.push('disposed-ground'); });
  worldBuilder.register('region-props', () => { throw new Error('asset builder failed'); });
  const streamer = new DistrictStreamer({
    worldBuilder, context: {}, player: { position: { x: 0, z: 0 } },
    regions: [{ name: 'atomic-region', builders: ['region-ground', 'region-props'], center: { x: 0, z: 0 }, loadRadius: 10, unloadRadius: 15 }],
  });
  streamer.prime();
  assert.deepEqual(state, ['built-ground', 'disposed-ground']);
  assert.deepEqual(worldBuilder.getBuiltStages(), []);
  assert.equal(streamer.getStats()[0].loaded, false);
  streamer.dispose();
});

test('PerformanceMonitor publica FPS, métricas do renderer e heap injetado', () => {
  const events = [];
  const bus = { emit(name, payload) { events.push({ name, payload }); } };
  const monitor = new PerformanceMonitor({
    renderer: { info: { memory: { geometries: 12, textures: 4 }, render: { calls: 30, triangles: 900 } } },
    memoryRef: { memory: { usedJSHeapSize: 4096 } },
    districtStreamer: { getStats: () => [{ name: 'central', loaded: true }] },
    now: () => 1234, events: bus, sampleInterval: 1,
  });
  monitor.update(.5);
  const sample = monitor.update(.5);
  assert.equal(sample.fps, 2);
  assert.equal(sample.renderer.geometries, 12);
  assert.equal(sample.renderer.triangles, 900);
  assert.equal(sample.heapBytes, 4096);
  assert.equal(sample.streaming[0].name, 'central');
  assert.equal(monitor.getSnapshot().timestamp, 1234);
  assert.equal(events[0].name, 'performance:sample');
  monitor.dispose();
  assert.equal(monitor.update(1), null);
});
