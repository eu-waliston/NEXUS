// Event bus pequeno para comunicação desacoplada entre módulos novos.
export function createEventBus() {
  const listeners = new Map();
  return {
    on(event, listener) {
      if (typeof listener !== 'function') throw new TypeError('listener precisa ser uma função');
      const bucket = listeners.get(event) || new Set(); bucket.add(listener); listeners.set(event, bucket);
      return () => { bucket.delete(listener); if (!bucket.size) listeners.delete(event); };
    },
    emit(event, payload) { for (const listener of [...(listeners.get(event) || [])]) listener(payload); },
    clear(event) { if (event === undefined) listeners.clear(); else listeners.delete(event); },
  };
}
