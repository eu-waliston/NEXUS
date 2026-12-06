/** InputManager owns keyboard, pointer, gamepad and touch input with per-source key state. */
export class InputManager {
  constructor({ windowRef, documentRef, canvas, keys = {}, camera, interactions, getState = () => ({}), getSensitivity = () => 1, actions = {}, events = null } = {}) {
    if (!windowRef || !documentRef) throw new TypeError('InputManager requer windowRef e documentRef injetados.');
    if (!canvas) throw new TypeError('InputManager precisa do canvas do jogo.');
    this.window = windowRef;
    this.document = documentRef;
    this.canvas = canvas;
    this.keys = keys;
    this.camera = camera;
    this.interactions = interactions;
    this.getState = getState;
    this.getSensitivity = getSensitivity;
    this.actions = actions;
    this.events = events;
    this.sources = new Map();
    this.previousButtons = new Map();
    this.dragging = false;
    this.pointerWasLocked = false;
    this.joystickId = null;
    this.joystickCenter = null;
    this.cameraTouch = null;
    this.runTouch = false;
    this.bindings = null;
    this.bindingLabels = {};
    this.bindingContainer = null;
    this.bindingOnChange = () => {};
    this.rebinding = null;
    this.installed = false;
    this.listeners = [];
  }

  #listen(target, type, handler, options) {
    target?.addEventListener?.(type, handler, options);
    this.listeners.push(() => target?.removeEventListener?.(type, handler, options));
  }

  setKey(code, pressed, source = 'keyboard') {
    let owners = this.sources.get(code);
    if (!owners) { owners = new Set(); this.sources.set(code, owners); }
    if (pressed) owners.add(source); else owners.delete(source);
    this.keys[code] = owners.size > 0;
    if (!owners.size) this.sources.delete(code);
  }

  releaseSource(source) {
    for (const [code, owners] of this.sources) {
      owners.delete(source);
      this.keys[code] = owners.size > 0;
      if (!owners.size) this.sources.delete(code);
    }
  }

  #lockPointer() {
    try {
      const result = this.canvas.requestPointerLock?.();
      result?.catch?.(() => {});
    } catch { /* Pointer Lock pode ser bloqueado pelo navegador. */ }
  }

  #interact() {
    const state = this.getState();
    if (!state.started || state.paused) return false;
    if (state.termOpen) { this.actions.closeTerm?.(); this.#lockPointer(); return true; }
    return this.interactions?.interact?.() || false;
  }

  #toggleMap(mode) {
    const state = this.getState();
    if (!state.started || state.paused || state.termOpen) return;
    if (state.infoMode === mode) { this.actions.closeInfo?.(); this.#lockPointer(); }
    else this.actions.openInfo?.(mode);
  }

  install() {
    if (this.installed) return false;
    this.installed = true;
    const keydown = event => {
      this.setKey(event.code, true, 'keyboard');
      const state = this.getState();
      if (!event.repeat && event.code === 'Escape') {
        event.preventDefault();
        if (state.termOpen || state.infoMode) { this.actions.closeTerm?.(); this.actions.closeInfo?.(); this.#lockPointer(); }
        else if (state.started) state.paused ? this.actions.resume?.() : this.actions.pause?.();
      } else if (!event.repeat && event.code === 'KeyE') {
        if (state.termOpen) { this.actions.closeTerm?.(); this.#lockPointer(); }
        else this.#interact();
      } else if (!event.repeat && (event.code === 'Tab' || event.code === 'KeyM')) {
        event.preventDefault();
        this.#toggleMap(event.code === 'Tab' ? 'inv' : 'map');
      }
      if (event.code === 'Space' && state.started) event.preventDefault();
    };
    const keyup = event => this.setKey(event.code, false, 'keyboard');
    const mousedown = () => {
      this.dragging = true;
      const state = this.getState();
      if (state.started && !state.paused && !state.termOpen) this.#lockPointer();
    };
    const mouseup = () => { this.dragging = false; };
    const mousemove = event => {
      const state = this.getState();
      if (!state.started || state.paused || state.termOpen) return;
      if (this.document.pointerLockElement === this.canvas || this.dragging) {
        this.camera?.rotate?.(event.movementX, event.movementY, { sensitivity: this.getSensitivity(), scale: .0024 });
      }
    };
    const pointerLockChange = () => {
      const hasPointerLock = this.document.pointerLockElement === this.canvas;
      const lostPointerLock = this.pointerWasLocked && !hasPointerLock;
      this.pointerWasLocked = hasPointerLock;
      const state = this.getState();
      // A primeira tentativa pode ser recusada pelo navegador; só pause quando
      // o jogador realmente perder uma captura que já estava ativa.
      if (lostPointerLock && state.started && !state.termOpen && !state.paused) this.actions.pause?.();
    };
    this.#listen(this.window, 'keydown', keydown);
    this.#listen(this.window, 'keyup', keyup);
    this.#listen(this.canvas, 'mousedown', mousedown);
    this.#listen(this.window, 'mouseup', mouseup);
    this.#listen(this.window, 'mousemove', mousemove);
    this.#listen(this.document, 'pointerlockchange', pointerLockChange);
    this.#listen(this.window, 'keydown', event => this.#handleBindingEvent(event), true);
    this.#listen(this.window, 'keyup', event => this.#handleBindingEvent(event), true);
    // O botão de boot pertence ao BootController; InputManager cuida apenas
    // de entrada durante a partida e dos controles de pausa/retomada.
    this.#listen(this.document?.getElementById('resume'), 'click', () => this.actions.resume?.());

    if (this.window.matchMedia?.('(pointer:coarse)').matches) this.document?.getElementById('touch')?.classList.remove('hide');
    this.#installTouch();
    return true;
  }

  #installTouch() {
    const joy = this.document?.getElementById('joy');
    this.#listen(joy, 'touchstart', event => {
      const touch = event.changedTouches[0];
      const rect = joy.getBoundingClientRect();
      this.joystickId = touch.identifier;
      this.joystickCenter = [rect.left + rect.width / 2, rect.top + rect.height / 2];
      event.preventDefault();
    }, { passive: false });
    this.#listen(joy, 'touchmove', event => {
      for (const touch of event.changedTouches) {
        if (touch.identifier !== this.joystickId) continue;
        const dx = (touch.clientX - this.joystickCenter[0]) / 50;
        const dy = (touch.clientY - this.joystickCenter[1]) / 50;
        this.setKey('KeyA', dx < -.3, 'touch-stick'); this.setKey('KeyD', dx > .3, 'touch-stick');
        this.setKey('KeyW', dy < -.3, 'touch-stick'); this.setKey('KeyS', dy > .3, 'touch-stick');
      }
      event.preventDefault();
    }, { passive: false });
    const endJoystick = () => { this.joystickId = null; this.releaseSource('touch-stick'); };
    this.#listen(joy, 'touchend', endJoystick);
    this.#listen(joy, 'touchcancel', endJoystick);

    this.#listen(this.canvas, 'touchstart', event => {
      const touch = event.changedTouches[0];
      this.cameraTouch = [touch.identifier, touch.clientX, touch.clientY];
    }, { passive: true });
    this.#listen(this.canvas, 'touchmove', event => {
      if (!this.cameraTouch) return;
      const state = this.getState();
      if (!state.started || state.paused || state.termOpen) return;
      for (const touch of event.changedTouches) {
        if (touch.identifier !== this.cameraTouch[0]) continue;
        this.camera?.rotate?.(touch.clientX - this.cameraTouch[1], touch.clientY - this.cameraTouch[2], {
          sensitivity: this.getSensitivity(), scale: .005,
        });
        this.cameraTouch[1] = touch.clientX;
        this.cameraTouch[2] = touch.clientY;
      }
      event.preventDefault();
    }, { passive: false });
    this.#listen(this.canvas, 'touchend', () => { this.cameraTouch = null; });

    const bindTouchButton = (id, handler, release = null) => {
      const element = this.document?.getElementById(id);
      this.#listen(element, 'touchstart', event => { handler(); event.preventDefault(); }, { passive: false });
      if (release) this.#listen(element, 'touchend', release);
      if (release) this.#listen(element, 'touchcancel', release);
    };
    bindTouchButton('bj', () => this.setKey('Space', true, 'touch-jump'), () => this.setKey('Space', false, 'touch-jump'));
    bindTouchButton('br', () => {
      this.runTouch = !this.runTouch;
      this.setKey('ShiftLeft', this.runTouch, 'touch-run');
      const button = this.document.getElementById('br');
      button.style.background = this.runTouch ? '#00E5FF' : '';
      button.style.color = this.runTouch ? '#05070D' : '';
    });
    bindTouchButton('be', () => this.#interact());
    bindTouchButton('bp', () => { if (this.getState().started) this.actions.pause?.(); });
  }


  setBindings(bindings = {}, { labels = {}, container = this.document?.getElementById('keys'), onChange = () => {} } = {}) {
    this.bindings = bindings;
    this.bindingLabels = labels;
    this.bindingContainer = container;
    this.bindingOnChange = onChange;
    this.#renderBindings();
    return this;
  }

  #renderBindings() {
    if (!this.bindingContainer || !this.bindings) return;
    this.bindingContainer.innerHTML = '';
    for (const action of Object.keys(this.bindingLabels)) {
      const button = this.document.createElement('button');
      const code = this.bindings[action] || action;
      const label = this.bindingLabels[action];
      button.dataset.action = action;
      button.textContent = `${label}: ${this.#keyLabel(code)}`;
      button.addEventListener('click', () => {
        this.rebinding = action;
        button.textContent = `${label}: pressione uma tecla…`;
      });
      this.bindingContainer.appendChild(button);
    }
  }

  #keyLabel(code) { return String(code).replace('Key', '').replace('Arrow', 'Seta '); }

  #handleBindingEvent(event) {
    if (!this.bindings || event._nexusRemapped) return;
    if (this.rebinding && event.type === 'keydown') {
      event.stopImmediatePropagation();
      event.preventDefault();
      if (event.code === 'Escape') {
        this.rebinding = null;
        this.#renderBindings();
        return;
      }
      const action = this.rebinding;
      const conflict = Object.keys(this.bindingLabels).find(otherAction =>
        otherAction !== action && (this.bindings[otherAction] || otherAction) === event.code,
      );
      if (conflict) {
        if (this.bindingContainer) {
          const button = [...this.bindingContainer.children].find(node => node.dataset?.action === action);
          if (button) button.textContent = `${this.bindingLabels[action]}: tecla já utilizada`;
        }
        return;
      }
      this.setKey(action, false, 'keyboard');
      this.bindings[action] = event.code;
      this.rebinding = null;
      this.#renderBindings();
      this.bindingOnChange();
      this.events?.emit('input:binding-changed', { action, code: event.code });
      return;
    }
    const remappedAction = Object.keys(this.bindings).find(action => this.bindings[action] === event.code && this.bindings[action] !== action);
    if (remappedAction) {
      event.stopImmediatePropagation();
      event.preventDefault();
      const forwarded = new this.window.KeyboardEvent(event.type, {
        code: remappedAction, key: event.key, bubbles: true, cancelable: true,
      });
      Object.defineProperty(forwarded, '_nexusRemapped', { value: true });
      this.window.dispatchEvent(forwarded);
      return;
    }
    const blockedDefaults = Object.keys(this.bindings).filter(action => this.bindings[action] && this.bindings[action] !== action);
    if (blockedDefaults.includes(event.code)) event.stopImmediatePropagation();
  }

  update(dt = 0) {
    if (!this.installed) return;
    const gamepad = (this.window.navigator?.getGamepads?.() || []).find(pad => pad?.connected);
    if (!gamepad) {
      this.releaseSource('gamepad');
      this.previousButtons.clear();
      return;
    }
    const axes = gamepad.axes || [];
    const buttons = gamepad.buttons || [];
    const pressed = index => Boolean(buttons[index]?.pressed);
    this.setKey('KeyA', axes[0] < -.3, 'gamepad');
    this.setKey('KeyD', axes[0] > .3, 'gamepad');
    this.setKey('KeyW', axes[1] < -.3, 'gamepad');
    this.setKey('KeyS', axes[1] > .3, 'gamepad');
    this.setKey('Space', pressed(0), 'gamepad');
    this.setKey('ShiftLeft', pressed(6) || pressed(7) || pressed(10), 'gamepad');
    const state = this.getState();
    if (state.started && !state.paused && !state.termOpen) {
      this.camera?.rotateAxes?.(axes[2] || 0, axes[3] || 0, dt, { sensitivity: this.getSensitivity() });
    }
    const edge = (index, callback) => {
      const next = pressed(index);
      if (next && !this.previousButtons.get(index)) callback();
      this.previousButtons.set(index, next);
    };
    edge(2, () => this.#interact());
    edge(3, () => this.#toggleMap('map'));
    edge(9, () => { if (state.started) state.paused ? this.actions.resume?.() : this.actions.pause?.(); });
  }

  dispose() {
    if (!this.installed) return false;
    this.installed = false;
    for (const remove of this.listeners.splice(0)) remove();
    this.releaseSource('keyboard'); this.releaseSource('gamepad'); this.releaseSource('touch-stick');
    this.releaseSource('touch-jump'); this.releaseSource('touch-run');
    return true;
  }
}
