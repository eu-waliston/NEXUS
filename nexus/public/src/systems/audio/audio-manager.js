/** AudioManager owns WebAudio lifecycle, UI volumes, synth effects and spatial listener. */
export class AudioManager {
  constructor({ THREE = null, windowRef, documentRef, onSave = () => {} } = {}) {
    if (!windowRef || !documentRef) throw new TypeError('AudioManager requer windowRef e documentRef injetados.');
    this.THREE = THREE;
    this.window = windowRef;
    this.document = documentRef;
    this.onSave = onSave;
    this.context = null;
    this.master = null;
    this.musicGain = null;
    this.musicTimer = null;
    this.ambientSources = [];
    this.disposed = false;
    this.handleSfxVolume = event => { this.setVolume(Number(event.target.value)); this.onSave(); };
    this.handleMusicVolume = event => { this.setMusicVolume(Number(event.target.value)); this.onSave(); };
    this.bindUI();
  }

  initialize() {
    if (this.disposed) return false;
    if (this.context) {
      if (this.context.state === 'suspended') this.context.resume().catch(() => {});
      return true;
    }
    const AudioContextClass = this.window?.AudioContext || this.window?.webkitAudioContext;
    if (!AudioContextClass) return false;
    try {
      const context = new AudioContextClass();
      const master = context.createGain();
      const volume = Number(this.document?.getElementById('vol')?.value ?? .6);
      master.gain.value = Number.isFinite(volume) ? volume : .6;
      master.connect(context.destination);
      this.context = context;
      this.master = master;
      this.#startAmbientBed();
      this.bindUI();
      return true;
    } catch (error) {
      console.warn('[NEXUS] Áudio indisponível:', error);
      this.context = null;
      this.master = null;
      return false;
    }
  }

  bindUI() {
    const sfx = this.document?.getElementById('vol');
    const music = this.document?.getElementById('mvol');
    sfx?.removeEventListener('input', this.handleSfxVolume);
    music?.removeEventListener('input', this.handleMusicVolume);
    sfx?.addEventListener('input', this.handleSfxVolume);
    music?.addEventListener('input', this.handleMusicVolume);
    if (music) this.setMusicVolume(Number(music.value));
  }

  #startAmbientBed() {
    const context = this.context;
    if (!context || !this.master) return;
    const length = context.sampleRate * 2;
    const buffer = context.createBuffer(1, length, context.sampleRate);
    const samples = buffer.getChannelData(0);
    for (let index = 0; index < length; index += 1) samples[index] = Math.random() * 2 - 1;
    const noise = context.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;
    const highpass = context.createBiquadFilter();
    highpass.type = 'highpass';
    highpass.frequency.value = 1800;
    const hiss = context.createGain();
    hiss.gain.value = .09;
    noise.connect(highpass); highpass.connect(hiss); hiss.connect(this.master);
    noise.start();
    this.ambientSources.push(noise);

    const oscillator = context.createOscillator();
    oscillator.type = 'sawtooth';
    oscillator.frequency.value = 55;
    const lowpass = context.createBiquadFilter();
    lowpass.type = 'lowpass'; lowpass.frequency.value = 180;
    const hum = context.createGain(); hum.gain.value = .07;
    oscillator.connect(lowpass); lowpass.connect(hum); hum.connect(this.master);
    oscillator.start();
    this.ambientSources.push(oscillator);
  }

  beep(frequency = 660, duration = .12, type = 'sine', volume = .2) {
    const context = this.context;
    if (!context || !this.master || this.disposed) return false;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = type;
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(Math.max(.0001, volume), context.currentTime);
    gain.gain.exponentialRampToValueAtTime(.001, context.currentTime + Math.max(.02, duration));
    oscillator.connect(gain); gain.connect(this.master);
    oscillator.start(); oscillator.stop(context.currentTime + Math.max(.02, duration));
    return true;
  }

  setVolume(value) { if (this.master) this.master.gain.value = Math.max(0, Math.min(1, Number(value) || 0)); }
  setMusicVolume(value) { if (this.musicGain) this.musicGain.gain.value = Math.max(0, Math.min(1, Number(value) || 0)) * .5; }

  hum(x, y, z, frequency, type = 'sine') {
    const context = this.context;
    if (!context || !this.master) return null;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    const panner = context.createPanner();
    oscillator.type = type;
    oscillator.frequency.value = frequency;
    gain.gain.value = .04;
    panner.panningModel = 'HRTF';
    panner.refDistance = 3;
    panner.rolloffFactor = 1.5;
    if (panner.positionX) {
      panner.positionX.value = x; panner.positionY.value = y; panner.positionZ.value = z;
    } else panner.setPosition(x, y, z);
    oscillator.connect(gain); gain.connect(panner); panner.connect(this.master);
    oscillator.start();
    this.ambientSources.push(oscillator);
    return oscillator;
  }

  startMusic() {
    if (!this.context || this.musicTimer !== null || this.disposed) return false;
    const context = this.context;
    this.musicGain = context.createGain();
    const slider = Number(this.document?.getElementById('mvol')?.value ?? .6);
    this.musicGain.gain.value = (Number.isFinite(slider) ? slider : .6) * .5;
    this.musicGain.connect(context.destination);
    const scale = [110, 130.8, 164.8, 196, 220, 261.6, 329.6];
    const sequence = [0, 2, 4, 6, 4, 2, 3, 5];
    let index = 0;
    this.musicTimer = this.window.setInterval(() => {
      if (!this.context || this.context.state !== 'running' || !this.musicGain) return;
      const frequency = scale[sequence[index % sequence.length]] * (index % 32 < 16 ? 1 : .75);
      index += 1;
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = 'triangle'; oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(.18, context.currentTime);
      gain.gain.exponentialRampToValueAtTime(.001, context.currentTime + .45);
      oscillator.connect(gain); gain.connect(this.musicGain);
      oscillator.start(); oscillator.stop(context.currentTime + .5);
    }, 260);
    this.hum(22, 3, -8, 120, 'sawtooth');
    this.hum(-25.5, 2, 5, 60, 'square');
    this.hum(7, 1, 19, 200, 'sine');
    return true;
  }

  updateListener(camera) {
    if (!this.context?.listener || !camera) return;
    const listener = this.context.listener;
    const direction = this.THREE ? new this.THREE.Vector3(0, 0, -1) : { x: 0, y: 0, z: -1 };
    camera.getWorldDirection?.(direction);
    const position = camera.position;
    if (listener.positionX) {
      listener.positionX.value = position.x; listener.positionY.value = position.y; listener.positionZ.value = position.z;
      listener.forwardX.value = direction.x; listener.forwardY.value = direction.y; listener.forwardZ.value = direction.z;
      listener.upX.value = 0; listener.upY.value = 1; listener.upZ.value = 0;
    } else listener.setPosition?.(position.x, position.y, position.z);
  }

  dispose() {
    if (this.disposed) return false;
    this.disposed = true;
    if (this.musicTimer !== null) this.window.clearInterval(this.musicTimer);
    this.musicTimer = null;
    for (const source of this.ambientSources) { try { source.stop(); } catch { /* já encerrado */ } }
    this.ambientSources.length = 0;
    this.document?.getElementById('vol')?.removeEventListener('input', this.handleSfxVolume);
    this.document?.getElementById('mvol')?.removeEventListener('input', this.handleMusicVolume);
    Promise.resolve(this.context?.close?.()).catch(() => {});
    return true;
  }
}
