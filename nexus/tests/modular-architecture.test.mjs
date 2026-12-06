import test from 'node:test';
import assert from 'node:assert/strict';
import { createStorageAdapter } from '../public/src/systems/persistence/storage.js';
import { createEventBus } from '../public/src/core/event-bus.js';
import { getQualityProfiles, getRecommendedQuality } from '../public/src/config/quality.js';
import { SIDE_QUESTS } from '../public/src/data/side-quests.js';
import { CENTRAL_NPC_DIALOGUES, ROBOT_PALETTES } from '../public/src/data/npc-config.js';
import { KENNEY_PROP_PLACEMENT } from '../public/src/data/prop-placement.js';
import { EMBEDDED_ASSETS } from '../public/src/data/embedded-assets.js';

test('storage adapter reads, writes and removes JSON safely', () => {
  const values = new Map();
  const fakeStorage = {
    getItem: key => values.has(key) ? values.get(key) : null,
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: key => values.delete(key),
  };
  const storage = createStorageAdapter(() => fakeStorage);
  assert.equal(storage.write('nexus-settings', { quality: 2 }), true);
  assert.deepEqual(storage.read('nexus-settings'), { quality: 2 });
  values.set('invalid', '{not json');
  assert.equal(storage.read('invalid', 'fallback'), 'fallback');
  storage.removeMany(['nexus-settings', 'invalid']);
  assert.equal(storage.read('nexus-settings'), null);
});

test('event bus supports subscription, emit and unsubscribe', () => {
  const bus = createEventBus();
  const received = [];
  const off = bus.on('npc:spawned', payload => received.push(payload.id));
  bus.emit('npc:spawned', { id: 7 });
  off();
  bus.emit('npc:spawned', { id: 8 });
  assert.deepEqual(received, [7]);
});

test('quality profiles keep the three supported levels', () => {
  const profiles = getQualityProfiles(3);
  assert.equal(profiles.length, 3);
  assert.deepEqual(profiles.map(x => x.rain), [600, 1800, 2800]);
  assert.equal(profiles[2].pr, 1.25);
});

test('mission, NPC and prop definitions are now data-only modules', () => {
  assert.deepEqual(Object.keys(SIDE_QUESTS), ['market', 'industry', 'underworld']);
  assert.ok(CENTRAL_NPC_DIALOGUES.length >= 3);
  assert.ok(ROBOT_PALETTES.length >= 5);
  assert.ok(Array.isArray(KENNEY_PROP_PLACEMENT['detail-dumpster-closed']));
});

test('embedded asset packages remain available after extraction', () => {
  assert.ok(Object.keys(EMBEDDED_ASSETS.KC).length > 0);
  assert.ok(Object.keys(EMBEDDED_ASSETS.KX).length > 0);
  assert.ok(Object.keys(EMBEDDED_ASSETS.KB).length > 0);
  assert.ok(Object.keys(EMBEDDED_ASSETS.KA).length > 0);
  assert.ok(EMBEDDED_ASSETS.KB.Character);
});


test('qualidade automática considera GPU, memória e dispositivo em vez de confiar só nos núcleos', () => {
  assert.equal(getRecommendedQuality({ hardwareConcurrency: 8, gpuRenderer: 'Mesa Intel(R) HD Graphics 4000' }), 0);
  assert.equal(getRecommendedQuality({ hardwareConcurrency: 8, deviceMemory: 4, gpuRenderer: 'desconhecida' }), 0);
  assert.equal(getRecommendedQuality({ hardwareConcurrency: 8, gpuRenderer: 'desconhecida' }), 1);
  assert.equal(getRecommendedQuality({ hardwareConcurrency: 8, deviceMemory: 16, gpuRenderer: 'NVIDIA GeForce RTX 3060' }), 2);
  assert.equal(getRecommendedQuality({ hardwareConcurrency: 8, pointerCoarse: true }), 0);
});
