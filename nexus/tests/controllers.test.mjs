import test from 'node:test';
import assert from 'node:assert/strict';
import { Renderer } from '../public/src/engine/renderer.js';
import { CameraController } from '../public/src/engine/camera-controller.js';
import { PlayerController } from '../public/src/entities/player/player-controller.js';
import { InputManager } from '../public/src/core/input-manager.js';
import { AudioManager } from '../public/src/systems/audio/audio-manager.js';
import { InteractionSystem } from '../public/src/systems/interaction/interaction-system.js';

class FakeTarget {
  constructor() { this.listeners = new Map(); this.children = []; this.dataset = {}; this.style = {}; this.classList = { add() {}, remove() {}, toggle() {} }; }
  addEventListener(type, handler, options = {}) {
    const list = this.listeners.get(type) || [];
    list.push({ handler, capture: options === true || Boolean(options?.capture) });
    this.listeners.set(type, list);
  }
  removeEventListener(type, handler) {
    this.listeners.set(type, (this.listeners.get(type) || []).filter(item => item.handler !== handler));
  }
  dispatchEvent(event) {
    event.target ||= this;
    event.currentTarget = this;
    const listeners = [...(this.listeners.get(event.type) || [])].sort((a, b) => Number(b.capture) - Number(a.capture));
    for (const item of listeners) {
      if (event.immediateStopped) break;
      item.handler.call(this, event);
    }
    return !event.defaultPrevented;
  }
  appendChild(child) { this.children.push(child); child.parentNode = this; return child; }
  getBoundingClientRect() { return { left: 0, top: 0, width: 100, height: 100 }; }
  set innerHTML(value) { this._innerHTML = value; this.children.length = 0; }
  get innerHTML() { return this._innerHTML || ''; }
}

class FakeEvent {
  constructor(type, values = {}) {
    this.type = type;
    Object.assign(this, values);
    this.repeat ||= false;
    this.defaultPrevented = false;
    this.immediateStopped = false;
  }
  preventDefault() { this.defaultPrevented = true; }
  stopImmediatePropagation() { this.immediateStopped = true; }
}

class FakeVector3 {
  constructor(x = 0, y = 0, z = 0) { this.set(x, y, z); }
  set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; }
  copy(value) { return this.set(value.x, value.y, value.z); }
  clone() { return new FakeVector3(this.x, this.y, this.z); }
  addScaledVector(value, scale) { this.x += value.x * scale; this.y += value.y * scale; this.z += value.z * scale; return this; }
  normalize() { const size = Math.hypot(this.x, this.y, this.z) || 1; return this.set(this.x / size, this.y / size, this.z / size); }
  lerp(value, alpha) { this.x += (value.x - this.x) * alpha; this.y += (value.y - this.y) * alpha; this.z += (value.z - this.z) * alpha; return this; }
}

function makeInputEnvironment() {
  const elements = new Map();
  const document = new FakeTarget();
  document.pointerLockElement = null;
  document.getElementById = id => elements.get(id) || null;
  document.createElement = () => new FakeTarget();
  for (const id of ['go', 'resume', 'touch', 'joy', 'bj', 'be', 'br', 'bp', 'keys', 'vol', 'mvol']) elements.set(id, new FakeTarget());
  const window = new FakeTarget();
  window.KeyboardEvent = FakeEvent;
  window.navigator = { getGamepads: () => [] };
  window.matchMedia = () => ({ matches: false });
  const canvas = new FakeTarget();
  canvas.requestPointerLock = () => Promise.resolve();
  return { window, document, canvas, elements };
}

function makeAudioContext() {
  const sources = [];
  const gainParam = () => ({ value: 0, setValueAtTime(value) { this.value = value; }, exponentialRampToValueAtTime(value) { this.value = value; } });
  const node = () => ({ connect() {}, disconnect() {} });
  const context = {
    state: 'running', sampleRate: 8, currentTime: 0, destination: {}, sources,
    listener: {
      positionX: { value: 0 }, positionY: { value: 0 }, positionZ: { value: 0 },
      forwardX: { value: 0 }, forwardY: { value: 0 }, forwardZ: { value: 0 },
      upX: { value: 0 }, upY: { value: 1 }, upZ: { value: 0 },
    },
    createGain() { return Object.assign(node(), { gain: gainParam() }); },
    createBuffer(_channels, length) { const data = new Float32Array(length); return { getChannelData: () => data }; },
    createBufferSource() { const source = Object.assign(node(), { start() {}, stop() { this.stopped = true; } }); sources.push(source); return source; },
    createBiquadFilter() { return Object.assign(node(), { frequency: { value: 0 }, type: 'lowpass' }); },
    createOscillator() { const source = Object.assign(node(), { frequency: { value: 0 }, start() {}, stop() { this.stopped = true; } }); sources.push(source); return source; },
    createPanner() { return Object.assign(node(), { positionX: { value: 0 }, positionY: { value: 0 }, positionZ: { value: 0 }, setPosition() {} }); },
    close() { this.closed = true; return Promise.resolve(); },
    resume() { return Promise.resolve(); },
  };
  return context;
}

test('Renderer owns canvas sizing, quality, composer output and disposal', () => {
  class FakeWebGLRenderer {
    constructor(options) { this.options = options; this.calls = []; this.ratio = 1; this.capabilities = { isWebGL2: true }; this.info = { render: { calls: 0 } }; }
    setSize(width, height, update) { this.size = [width, height, update]; }
    setPixelRatio(value) { this.ratio = value; }
    getPixelRatio() { return this.ratio; }
    getContext() { return { ok: true }; }
    render() { this.calls.push('webgl'); }
    dispose() { this.disposed = true; }
  }
  const win = new FakeTarget(); win.innerWidth = 1280; win.innerHeight = 720;
  const canvas = { clientWidth: 1280, clientHeight: 720 };
  const THREE = { WebGLRenderer: FakeWebGLRenderer, sRGBEncoding: 3001 };
  const renderer = new Renderer({ THREE, canvas, profiles: [{ pr: .6 }, { pr: 1 }, { pr: 2 }], windowRef: win });
  const camera = { aspect: 1, updateProjectionMatrix() { this.updated = true; } };
  renderer.attachCamera(camera);
  renderer.setQuality(2);
  assert.equal(renderer.getPixelRatio(), 2);
  assert.deepEqual(renderer.renderer.size, [1280, 720, false]);
  assert.equal(camera.aspect, 1280 / 720);
  assert.equal(camera.updated, true);
  const scene = {}, composer = { renders: 0, render() { this.renders += 1; }, setPixelRatio() {}, setSize() {} };
  renderer.setComposer(composer);
  renderer.render(scene, camera, { composer, bloom: true });
  assert.equal(composer.renders, 1);
  renderer.render(scene, camera, { bloom: false });
  assert.deepEqual(renderer.renderer.calls, ['webgl']);
  renderer.dispose();
  assert.equal(renderer.renderer.disposed, true);
});

test('CameraController rotates, clamps pitch and updates collision-aware third-person camera', () => {
  const camera = {
    position: new FakeVector3(), fov: 62,
    copyTarget: null,
    positionCopy() {},
    lookAt(target) { this.copyTarget = target.clone(); },
    updateProjectionMatrix() { this.updated = true; },
  };
  camera.position.copy = camera.position.copy.bind(camera.position);
  const player = { position: new FakeVector3(2, 0, 3) };
  const yawPitch = { yaw: 0, pitch: .35, intro: 0 };
  const THREE = {
    Vector3: FakeVector3,
    Raycaster: class { set() {} intersectObjects() { return []; } },
  };
  const controller = new CameraController({
    THREE, camera, player,
    getYaw: () => yawPitch.yaw, setYaw: value => { yawPitch.yaw = value; },
    getPitch: () => yawPitch.pitch, setPitch: value => { yawPitch.pitch = value; },
  });
  controller.rotate(100, 10000, { sensitivity: 1 });
  assert.ok(yawPitch.yaw < 0);
  assert.equal(yawPitch.pitch, 1.15);
  controller.update({ dt: .016, moving: true, keys: { ShiftLeft: true, KeyW: true } });
  assert.ok(camera.position.x !== 0 || camera.position.y !== 0 || camera.position.z !== 0);
  assert.equal(camera.updated, true);
  assert.equal(camera.copyTarget.y, 1.6);
  assert.ok(camera.fov > 62);
  controller.dispose();
});

test('PlayerController moves, jumps, animates the existing rig and respects inactive state', () => {
  const player = { position: new FakeVector3(), rotation: { y: 0 } };
  const keys = { KeyW: true, Space: false };
  const state = { vy: 0, grounded: true, face: Math.PI };
  const limb = () => ({ rotation: { x: 0 } });
  const beeps = [];
  const controller = new PlayerController({
    player, keys, limbs: { legL: limb(), legR: limb(), armL: limb(), armR: limb() },
    state: {
      getVy: () => state.vy, setVy: value => { state.vy = value; },
      getGrounded: () => state.grounded, setGrounded: value => { state.grounded = value; },
      getFaceAngle: () => state.face, setFaceAngle: value => { state.face = value; },
    },
    beep: (...args) => beeps.push(args),
  });
  const moved = controller.update(.1, { active: true, yaw: 0 });
  assert.equal(moved.moving, true);
  assert.ok(player.position.z < 0);
  assert.ok(Number.isFinite(player.rotation.y));
  keys.KeyW = false; keys.Space = true;
  controller.update(.016, { active: true, yaw: 0 });
  assert.ok(player.position.y > 0);
  assert.equal(state.grounded, false);
  const before = player.position.z;
  keys.Space = false;
  controller.update(.1, { active: false, yaw: 0 });
  assert.equal(player.position.z, before);
  controller.teleport(8, 0, 9);
  assert.deepEqual([player.position.x, player.position.y, player.position.z], [8, 0, 9]);
  assert.equal(state.vy, 0);
  assert.ok(beeps.length >= 1);
});

test('InputManager tracks simultaneous input sources and applies conflict-safe remapping', () => {
  const { window, document, canvas, elements } = makeInputEnvironment();
  const keys = {};
  let changes = 0;
  const manager = new InputManager({ windowRef: window, documentRef: document, canvas, keys });
  manager.setBindings({ KeyW: 'KeyK' }, {
    labels: { KeyW: 'Frente', KeyS: 'Trás' },
    container: elements.get('keys'), onChange: () => { changes += 1; },
  });
  manager.install();
  window.dispatchEvent(new FakeEvent('keydown', { code: 'KeyK', key: 'k' }));
  manager.setKey('KeyW', true, 'gamepad');
  window.dispatchEvent(new FakeEvent('keyup', { code: 'KeyK', key: 'k' }));
  assert.equal(keys.KeyW, true, 'soltar teclado não deve cancelar o gamepad');
  manager.setKey('KeyW', false, 'gamepad');
  assert.equal(keys.KeyW, false);

  const pad = { connected: true, axes: [-.8, .9, 0, 0], buttons: [] };
  window.navigator.getGamepads = () => [pad];
  manager.update(.016);
  assert.equal(keys.KeyA, true);
  assert.equal(keys.KeyS, true);
  window.navigator.getGamepads = () => [];
  manager.update(.016);
  assert.equal(keys.KeyA, false);
  assert.equal(keys.KeyS, false);

  elements.get('keys').children[0].dispatchEvent(new FakeEvent('click'));
  window.dispatchEvent(new FakeEvent('keydown', { code: 'KeyS', key: 's' }));
  assert.equal(manager.bindings.KeyW, 'KeyK', 'não deve permitir tecla já atribuída a outra ação');
  window.dispatchEvent(new FakeEvent('keydown', { code: 'KeyL', key: 'l' }));
  assert.equal(manager.bindings.KeyW, 'KeyL');
  assert.equal(changes, 1);

  window.dispatchEvent(new FakeEvent('keydown', { code: 'KeyL', key: 'l' }));
  assert.equal(keys.KeyW, true);
  window.dispatchEvent(new FakeEvent('keyup', { code: 'KeyL', key: 'l' }));
  assert.equal(keys.KeyW, false);
  manager.dispose();
  assert.equal(manager.installed, false);
});


test('InputManager só pausa quando perde um Pointer Lock que estava ativo', () => {
  const { window, document, canvas } = makeInputEnvironment();
  let paused = 0;
  const state = { started: true, paused: false, termOpen: false };
  const manager = new InputManager({
    windowRef: window, documentRef: document, canvas,
    getState: () => state,
    actions: { pause() { paused += 1; state.paused = true; } },
  });
  manager.install();

  // Tentativa inicial recusada não pode pausar uma partida recém-iniciada.
  document.pointerLockElement = null;
  document.dispatchEvent(new FakeEvent('pointerlockchange'));
  assert.equal(paused, 0);

  // Captura obtida e perdida depois: aí sim pausa.
  document.pointerLockElement = canvas;
  document.dispatchEvent(new FakeEvent('pointerlockchange'));
  document.pointerLockElement = null;
  document.dispatchEvent(new FakeEvent('pointerlockchange'));
  assert.equal(paused, 1);
  manager.dispose();
});

test('AudioManager initializes gracefully, manages volumes, sound and listener, then disposes', () => {
  const { window, document, elements } = makeInputEnvironment();
  let timerId = 0;
  const timers = new Map();
  window.setInterval = callback => { const id = ++timerId; timers.set(id, callback); return id; };
  window.clearInterval = id => timers.delete(id);
  window.AudioContext = class { constructor() { return makeAudioContext(); } };
  elements.get('vol').value = .5; elements.get('mvol').value = .25;
  const manager = new AudioManager({ THREE: { Vector3: FakeVector3 }, windowRef: window, documentRef: document });
  assert.equal(manager.initialize(), true);
  assert.equal(manager.setVolume(.3), undefined);
  assert.equal(manager.master.gain.value, .3);
  assert.equal(manager.startMusic(), true);
  manager.setMusicVolume(.6);
  assert.equal(manager.musicGain.gain.value, .3);
  assert.equal(timers.size, 1);
  assert.equal(manager.beep(), true);
  manager.updateListener({ position: new FakeVector3(1, 2, 3), getWorldDirection(direction) { direction.set(0, 0, -1); } });
  assert.equal(manager.context.listener.positionX.value, 1);
  assert.equal(manager.dispose(), true);
  assert.equal(timers.size, 0);
  assert.equal(manager.dispose(), false);
});

test('InteractionSystem manages proximity, marker state, activation and cleanup', () => {
  const scene = { children: [], add(item) { this.children.push(item); }, remove(item) { this.children.splice(this.children.indexOf(item), 1); } };
  class FakeMesh {
    constructor(geometry, material) {
      this.geometry = geometry; this.material = material; this.visible = true;
      this.position = new FakeVector3(); this.rotation = { y: 0 }; this.scale = { setScalar(value) { this.value = value; } };
    }
  }
  const THREE = {
    Vector3: FakeVector3,
    Mesh: FakeMesh,
    OctahedronGeometry: class { dispose() { this.disposed = true; } },
    MeshBasicMaterial: class { constructor(options) { Object.assign(this, options); } dispose() { this.disposed = true; } },
  };
  const classes = new Set(['hide']);
  const prompt = { textContent: '', classList: { add(name) { classes.add(name); }, remove(name) { classes.delete(name); } } };
  const player = { position: new FakeVector3(1, 0, 1) };
  let activations = 0;
  const events = [];
  const system = new InteractionSystem({
    THREE, scene, player, prompt,
    events: { emit(name) { events.push(name); } },
  });
  const entry = system.add(1, 1, 3, 'Conversar com NPC', () => { activations += 1; });
  assert.equal(scene.children.length, 1);
  assert.equal(system.update(.016, 1), entry);
  assert.equal(prompt.textContent, '[E] Conversar com NPC');
  assert.equal(classes.has('hide'), false);
  assert.equal(system.interact(), true);
  assert.equal(activations, 1);
  assert.equal(system.remove(entry), true);
  assert.equal(scene.children.length, 0);
  assert.deepEqual(events, ['interaction:registered', 'interaction:activated']);
  system.dispose();
});
