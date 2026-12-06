import test from 'node:test';
import assert from 'node:assert/strict';
import { createLightingManager } from '../public/src/engine/lighting-manager.js';
import { createEnvironmentBuilder } from '../public/src/world/environment-builder.js';
import { buildInitialEntities } from '../public/src/entities/initial-entities-builder.js';
import { createNarrativeUI } from '../public/src/ui/narrative-ui.js';
import { createCoreRuntime } from '../public/src/core/core-runtime.js';
import { getQualityProfiles } from '../public/src/config/quality.js';
import { createFakeTHREE, createFakeDocument, FakeObject3D } from './helpers/fake-three.js';

class FakeClassList {
  constructor() { this.values = new Set(); }
  add(name) { this.values.add(name); }
  remove(name) { this.values.delete(name); }
  contains(name) { return this.values.has(name); }
}
class FakeElement {
  constructor(id = '') { this.id = id; this.classList = new FakeClassList(); this.style = {}; this.listeners = new Map(); this.dataset = {}; this.children = []; this.isConnected = true; this.textContent = ''; this.innerHTML = ''; this.value = ''; }
  addEventListener(name, handler) { const set = this.listeners.get(name) || new Set(); set.add(handler); this.listeners.set(name, set); }
  removeEventListener(name, handler) { this.listeners.get(name)?.delete(handler); }
  dispatch(name, event = {}) { for (const handler of this.listeners.get(name) || []) handler({ target: this, preventDefault() {}, ...event }); }
  getContext() { return { fillRect() {}, clearRect() {}, save() {}, restore() {}, translate() {}, rotate() {}, beginPath() {}, moveTo() {}, lineTo() {}, fill() {} }; }
}
function makeNarrativeDocument() {
  const ids = ['toast','obj','term','termout','info','mapc','ititle','ilist','shop','tclose','iclose','qsel','sens','c','boot','go','boot-ov','hud','pause','resume','vol','mvol','calm','stat','keys','mini'];
  const elements = new Map(ids.map(id => [id, new FakeElement(id)]));
  const commands = ['status','mapa','diario'].map(command => { const button = new FakeElement(command); button.dataset.c = command; return button; });
  return {
    elements, getElementById: id => elements.get(id) || null,
    querySelectorAll: selector => selector === '#term [data-c]' ? commands : [],
    createElement: createFakeDocument().createElement,
    exitPointerLock() {},
  };
}

 test('LightingManager owns lights, applies storm flashes and releases scheduled thunder', () => {
  const THREE = createFakeTHREE(), scene = new FakeObject3D(), environment = { moonIntensity: 0.35, stormMultiplier: 1 };
  const timers = [], thunder = [];
  const manager = createLightingManager({ THREE, scene, environment, random: () => 0, setTimeoutRef: fn => (timers.push(fn), timers.length), clearTimeoutRef: () => {}, onThunder: () => thunder.push(true) });
  assert.equal(scene.children.length, 2);
  manager.update(1, 0.05);
  assert.ok(manager.moon.intensity >= 1.6);
  timers[0](); assert.deepEqual(thunder, [true]);
  assert.equal(manager.dispose(), true);
  assert.equal(scene.children.length, 0);
  assert.equal(manager.dispose(), false);
});

test('EnvironmentBuilder creates terrain, rain, helpers and disposes owned resources', () => {
  const THREE = createFakeTHREE(), scene = new FakeObject3D(), documentRef = createFakeDocument();
  const colliders = [], occluders = [];
  const builder = createEnvironmentBuilder({ THREE, scene, documentRef, colliders, occluders });
  assert.ok(builder.ground && builder.grid && builder.rain);
  const structure = builder.helpers.building(4, 8, 5, 6, 12);
  const glow = builder.helpers.glow(4, 8, 0x00e5ff, 5);
  const colliderCount = colliders.length;
  builder.setQuality(1, [{ rain: 10, glow: false }, { rain: 20, glow: true }], glow, true);
  assert.equal(builder.rain.geometry.drawRange.count, 40);
  builder.updateRain({ x: 3, z: 5 }, 0.016, 20);
  assert.equal(builder.rain.position.x, 3);
  assert.ok(colliderCount > 0);
  assert.ok(occluders.includes(structure));
  builder.dispose();
  assert.equal(scene.children.length, 0);
  assert.equal(colliders.length, 0);
  assert.equal(occluders.length, 0);
});

test('InitialEntitiesBuilder constructs all starting references and updates ambient entities', () => {
  const THREE = createFakeTHREE(), scene = new FakeObject3D(), documentRef = createFakeDocument();
  const colliders = [], occluders = [];
  const environment = createEnvironmentBuilder({ THREE, scene, documentRef, colliders, occluders });
  const entities = buildInitialEntities({ THREE, scene, helpers: environment.helpers, occ: occluders });
  assert.equal(entities.flyingCars.length, 3);
  assert.equal(entities.player.position.z, 26);
  assert.equal(entities.initialNPC.position.x, -22);
  assert.equal(entities.doorCollider.h, 7);
  entities.update(3, 0.016);
  assert.ok(entities.drone.position.y > 1.4);
  entities.dispose();
  assert.equal(scene.children.includes(entities.player), false);
  environment.dispose();
  assert.equal(colliders.length, 0);
});

test('NarrativeUI manages objective, toast, terminal, discoveries and map without globals', () => {
  const documentRef = makeNarrativeDocument();
  const state = { term: false, card: false, door: false, done: false, ramen: 0, cr: 40, inv: {} };
  const flags = { npc: 0, chip: false, sky: false, tree: false };
  let termOpen = false, infoMode = null, exited = 0, locked = 0;
  const callbacks = [];
  const ui = createNarrativeUI({
    documentRef, windowRef: { setTimeout: callback => (callbacks.push(callback), callbacks.length), clearTimeout() {} },
    player: { position: { x: 2, y: 0, z: 3 } }, state, flags,
    interactions: [{ p: { x: 4, z: 5 }, active: () => true }], colliders: [{ x0: 1, x1: 2, z0: 1, z1: 2, h: 24 }],
    getFaceAngle: () => 1, getExtraObjectives: () => 'Explorar o mercado',
    getTermOpen: () => termOpen, setTermOpen: value => { termOpen = value; },
    getInfoMode: () => infoMode, setInfoMode: value => { infoMode = value; },
    exitPointerLock: () => exited++, lockPointer: () => locked++, beep() {},
  });
  ui.objective(); assert.match(documentRef.getElementById('obj').innerHTML, /terminal NX-01/);
  ui.toast('Teste'); assert.equal(documentRef.getElementById('toast').textContent, 'Teste');
  ui.openTerminal(); assert.equal(termOpen, true); assert.equal(state.term, true); assert.equal(exited, 1);
  documentRef.elements.get('term').dispatch('click');
  ui.closeTerminal();
  ui.openInfo('discoveries'); assert.equal(infoMode, 'discoveries');
  assert.match(documentRef.getElementById('ilist').innerHTML, /Terminal NX-01 acessado/);
  ui.openInfo('map'); assert.equal(documentRef.getElementById('mapc').style.display, 'block');
  ui.closeTerminal(); assert.equal(termOpen, false); assert.equal(infoMode, null);
  documentRef.getElementById('iclose').dispatch('click'); assert.equal(locked, 1);
  assert.equal(ui.dispose(), true); assert.equal(ui.dispose(), false);
});

test('CoreRuntime delegates environment and geometry to dedicated components', async () => {
  const fs = await import('node:fs/promises');
  const source = await fs.readFile(new URL('../public/src/core/core-runtime.js', import.meta.url), 'utf8');
  assert.match(source, /createLightingManager/);
  assert.match(source, /createEnvironmentBuilder/);
  assert.match(source, /buildInitialEntities/);
  assert.match(source, /createNarrativeUI/);
  assert.doesNotMatch(source, /new THREE\.(?:BoxGeometry|PlaneGeometry|CylinderGeometry|HemisphereLight|DirectionalLight)/);
  assert.doesNotMatch(source, /function drawMap\s*\(/);
});


test('CoreRuntime composes extracted components and flushes queued interactions into InteractionSystem', () => {
  const THREE = createFakeTHREE();
  const documentRef = makeNarrativeDocument();
  const timers = new Map(); let nextTimer = 1;
  const windowRef = {
    navigator: { hardwareConcurrency: 8 }, performance: { now: () => 1000 },
    matchMedia: () => ({ matches: false }), setTimeout: callback => { const id = nextTimer++; timers.set(id, callback); return id; },
    clearTimeout: id => timers.delete(id),
  };
  const rendererService = {
    renderer: { getContext: () => ({ getExtension: () => null }) },
    attachCamera() {}, setQuality() {}, render() {}, resize() {},
  };
  const bundle = createCoreRuntime({ THREE, rendererService, qualityProfiles: getQualityProfiles(1), windowRef, documentRef });
  assert.equal(bundle.core.interactions.length, 0, 'marcadores aguardam a injeção do InteractionSystem');
  const registered = [];
  bundle.core.setControllers({ interactions: { add(...args) { const entry = { args }; registered.push(entry); bundle.core.interactions.push(entry); return entry; }, getFocused: () => null, update() {} } });
  assert.equal(registered.length, 11);
  assert.equal(registered[0].args[3], 'Usar terminal NX-01');
  assert.equal(bundle.core.started, false);
  let gameplayUpdates = 0;
  bundle.core.registerUpdate(() => { gameplayUpdates += 1; });
  bundle.frame(1008);
  assert.equal(gameplayUpdates, 0, 'callbacks de gameplay não rodam na cena inicial');
  assert.equal(bundle.core.startGame(), true);
  assert.equal(bundle.core.started, true);
  assert.equal(bundle.core.paused, false);
  assert.equal(documentRef.getElementById('boot-ov').classList.values.has('hide'), true);
  assert.equal(documentRef.getElementById('hud').classList.values.has('hide'), false);
  assert.equal(bundle.core.startGame(), false, 'início duplicado deve ser ignorado');
  bundle.frame(1016);
  assert.equal(gameplayUpdates, 1, 'callbacks de gameplay iniciam após o clique');
  bundle.core.pause();
  bundle.frame(1032);
  assert.equal(gameplayUpdates, 1, 'callbacks de gameplay param quando o jogo é pausado');
  assert.equal(bundle.dispose(), true);
  assert.equal(timers.size, 0, 'timers da tela de boot são cancelados no descarte');
  assert.equal(bundle.dispose(), false);
});
