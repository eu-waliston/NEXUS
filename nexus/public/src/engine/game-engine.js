/** GameEngine — controla o ciclo requestAnimationFrame e o ciclo de vida da engine. */
export class GameEngine {
  constructor(runtime, { events = null, requestFrame = globalThis.requestAnimationFrame?.bind(globalThis), cancelFrame = globalThis.cancelAnimationFrame?.bind(globalThis) } = {}) {
    if (!runtime || typeof runtime.frame !== 'function') throw new TypeError('GameEngine precisa de runtime.frame(now).');
    if (typeof requestFrame !== 'function') throw new Error('requestAnimationFrame não está disponível.');
    this.runtime = runtime;
    this.events = events;
    this.requestFrame = requestFrame;
    this.cancelFrame = cancelFrame;
    this.frameId = null;
    this.running = false;
    this.boundFrame = this.#frame.bind(this);
  }

  start() {
    if (this.running) return false;
    this.running = true;
    if (!this.#schedule()) return false;
    this.events?.emit('engine:started', {});
    return true;
  }

  #frame(now) {
    if (!this.running) return;
    this.frameId = null;
    try {
      this.runtime.frame(now);
    } catch (error) {
      this.stop();
      this.events?.emit('engine:error', { error });
      console.error('[NEXUS] Erro no frame da engine:', error);
      return;
    }
    if (this.running) this.#schedule();
  }

  #schedule() {
    try {
      this.frameId = this.requestFrame(this.boundFrame);
      return true;
    } catch (error) {
      this.running = false;
      this.frameId = null;
      this.events?.emit('engine:error', { error });
      console.error('[NEXUS] Não foi possível agendar o próximo frame:', error);
      return false;
    }
  }

  stop() {
    if (!this.running) return false;
    this.running = false;
    if (this.frameId !== null) this.cancelFrame?.(this.frameId);
    this.frameId = null;
    this.events?.emit('engine:stopped', {});
    return true;
  }

  dispose() {
    this.stop();
    this.events?.emit('engine:disposed', {});
  }
}
