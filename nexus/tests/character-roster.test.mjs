import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveClip, loadCharacterRoster } from '../public/src/systems/npc/character-roster.js';

const clips = names => names.map(name => ({ name }));

test('resolveClip reconhece os nomes do robô Quaternius embutido', () => {
  const c = clips(['Idle_Neutral', 'Walk', 'Run', 'Wave']);
  assert.equal(resolveClip(c, 'Idle_Neutral').name, 'Idle_Neutral');
  assert.equal(resolveClip(c, 'Walk').name, 'Walk');
  assert.equal(resolveClip(c, 'Run').name, 'Run');
  assert.equal(resolveClip(c, 'Wave').name, 'Wave');
});

test('resolveClip tolera nomes de outros packs (loops, Mixamo, jog/sprint)', () => {
  const c = clips(['Idle_Loop', 'Walk_Loop', 'Walk_Bwd_Loop', 'Jog_Fwd_Loop', 'Sprint_Loop', 'Hello', 'Crouch_Idle_Loop']);
  assert.equal(resolveClip(c, 'Idle_Neutral').name, 'Idle_Loop');
  assert.equal(resolveClip(c, 'Walk').name, 'Walk_Loop');
  assert.equal(resolveClip(c, 'Run').name, 'Jog_Fwd_Loop');
  assert.equal(resolveClip(c, 'Wave').name, 'Hello');
  const mixamo = clips(['mixamo.com', 'Standing Idle', 'Walking', 'Running']);
  assert.equal(resolveClip(mixamo, 'Idle_Neutral').name, 'Standing Idle');
  assert.equal(resolveClip(mixamo, 'Walk').name, 'Walking');
  assert.equal(resolveClip(mixamo, 'Run').name, 'Running');
});

test('resolveClip evita variações de costas/agachado e devolve null sem clipes', () => {
  assert.equal(resolveClip(clips(['Walk_Back']), 'Walk').name, 'Walk_Back'); // único disponível ainda é usado
  assert.equal(resolveClip(clips(['Walk_Back', 'Walk']), 'Walk').name, 'Walk');
  assert.equal(resolveClip([], 'Walk'), null);
  assert.equal(resolveClip(undefined, 'Idle_Neutral'), null);
});

test('loadCharacterRoster devolve [] sem manifest ou sem GLTFLoader', async () => {
  const THREE = { GLTFLoader: class {} };
  assert.deepEqual(await loadCharacterRoster({ THREE, fetchImpl: async () => ({ ok: false }) }), []);
  assert.deepEqual(await loadCharacterRoster({ THREE: {}, fetchImpl: async () => ({ ok: true, json: async () => ({}) }) }), []);
  assert.deepEqual(await loadCharacterRoster({ THREE, fetchImpl: async () => { throw new Error('offline'); } }), []);
});
