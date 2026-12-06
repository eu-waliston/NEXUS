/** BootController owns the boot-screen interaction independently from gameplay input. */
export class BootController {
  constructor({ documentRef, start, isReady = () => true, isStarted = () => false, events = null, onError = () => {} } = {}) {
    if (!documentRef?.addEventListener) throw new TypeError('BootController requer documentRef.');
    if (typeof start !== 'function') throw new TypeError('BootController requer start().');
    this.document = documentRef;
    this.start = start;
    this.isReady = isReady;
    this.isStarted = isStarted;
    this.events = events;
    this.onError = onError;
    this.installed = false;
    this.handleClick = this.handleClick.bind(this);
  }

  install() {
    if (this.installed) return this;
    this.document.addEventListener('click', this.handleClick, true);
    this.installed = true;
    return this;
  }

  handleClick(event) {
    const target = event.target?.closest?.('#go') || (event.target?.id === 'go' ? event.target : null);
    if (!target) return false;
    event.preventDefault?.();

    if (!this.isReady()) {
      this.events?.emit('boot:start-blocked', { reason: 'not-ready' });
      return false;
    }
    if (this.isStarted()) return true;

    target.disabled = true;
    try {
      const result = this.start();
      if (result === false && !this.isStarted()) throw new Error('A solicitação de início não alterou o estado da partida.');
      if (!this.isStarted()) throw new Error('A partida não confirmou o estado iniciado.');
      target.setAttribute?.('aria-busy', 'false');
      this.events?.emit('boot:started', {});
      return true;
    } catch (error) {
      target.disabled = false;
      this.events?.emit('boot:start-failed', { error });
      this.onError(error);
      return false;
    }
  }

  dispose() {
    if (!this.installed) return false;
    this.document.removeEventListener('click', this.handleClick, true);
    this.installed = false;
    return true;
  }
}
