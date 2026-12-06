import test from 'node:test';
import assert from 'node:assert/strict';
import { BootController } from '../public/src/ui/boot-controller.js';

class Target {
  constructor(id = '') { this.id = id; this.listeners = new Map(); this.disabled = false; this.attributes = {}; }
  addEventListener(type, handler, capture = false) {
    const list = this.listeners.get(type) || [];
    list.push({ handler, capture });
    this.listeners.set(type, list);
  }
  removeEventListener(type, handler) {
    this.listeners.set(type, (this.listeners.get(type) || []).filter(entry => entry.handler !== handler));
  }
  dispatchEvent(event) {
    event.target ||= this;
    for (const entry of [...(this.listeners.get(event.type) || [])]) entry.handler.call(this, event);
  }
  setAttribute(name, value) { this.attributes[name] = value; }
}

function click(target) {
  return { type: 'click', target, defaultPrevented: false, preventDefault() { this.defaultPrevented = true; } };
}

test('BootController bloqueia clique antes da prontidão e inicia quando a engine está pronta', () => {
  const documentRef = new Target('document');
  const button = new Target('go');
  let ready = false, started = false, starts = 0;
  const emitted = [];
  const controller = new BootController({
    documentRef,
    start() { starts += 1; started = true; return true; },
    isReady: () => ready,
    isStarted: () => started,
    events: { emit(name) { emitted.push(name); } },
  }).install();

  const early = click(button);
  documentRef.dispatchEvent(early);
  assert.equal(early.defaultPrevented, true);
  assert.equal(starts, 0);
  assert.equal(button.disabled, false);
  assert.deepEqual(emitted, ['boot:start-blocked']);

  ready = true;
  const allowed = click(button);
  documentRef.dispatchEvent(allowed);
  assert.equal(starts, 1);
  assert.equal(started, true);
  assert.equal(button.disabled, true);
  assert.equal(button.attributes['aria-busy'], 'false');
  assert.deepEqual(emitted, ['boot:start-blocked', 'boot:started']);
  assert.equal(controller.dispose(), true);
  assert.equal(controller.dispose(), false);
});

test('BootController recupera o botão e informa falha de start()', () => {
  const documentRef = new Target('document');
  const button = new Target('go');
  const errors = [];
  const controller = new BootController({
    documentRef,
    start() { throw new Error('falha simulada'); },
    isReady: () => true,
    isStarted: () => false,
    onError: error => errors.push(error.message),
  }).install();
  documentRef.dispatchEvent(click(button));
  assert.equal(button.disabled, false);
  assert.deepEqual(errors, ['falha simulada']);
  controller.dispose();
});
