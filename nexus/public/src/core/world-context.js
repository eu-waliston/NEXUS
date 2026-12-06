/**
 * Cria a fronteira explícita entre os builders ES Modules e o runtime legado.
 * O Proxy preserva getters/setters do runtime (ex.: liveTick, yaw e termOpen)
 * sem expor o escopo léxico inteiro dos scripts clássicos.
 */
export function createWorldContext({ core, story, roadNetwork, vehicleRegistry, events, target = globalThis.window } = {}) {
  if (!core || !story) throw new TypeError('WorldContext exige os runtimes core e story.');
  if (!target) throw new Error('WorldContext precisa de window.');

  const services = {
    window: target,
    document: target.document,
    events: events || null,
    roadNetwork: roadNetwork || null,
    vehicleRegistry: vehicleRegistry || null,
    THREE: target.THREE,
    KX: target.NEXUS_ASSETS?.KX,
  };

  const read = property => {
    if (Object.prototype.hasOwnProperty.call(services, property)) return services[property];
    if (property in story) return story[property];
    if (property in core) return core[property];
    return undefined;
  };

  return new Proxy(Object.create(null), {
    get(_object, property) { return read(property); },
    set(_object, property, value) {
      if (Object.prototype.hasOwnProperty.call(services, property)) {
        services[property] = value;
        return true;
      }
      if (property in story) { story[property] = value; return true; }
      if (property in core) { core[property] = value; return true; }
      throw new TypeError(`WorldContext não permite criar dependência implícita: ${String(property)}`);
    },
    has(_object, property) {
      return Object.prototype.hasOwnProperty.call(services, property) || property in story || property in core;
    },
    ownKeys() {
      return [...new Set([...Reflect.ownKeys(services), ...Reflect.ownKeys(story), ...Reflect.ownKeys(core)])];
    },
    getOwnPropertyDescriptor(_object, property) {
      if (Object.prototype.hasOwnProperty.call(services, property)) return { configurable: true, enumerable: true, writable: true, value: services[property] };
      if (property in story || property in core) return { configurable: true, enumerable: true, writable: true, value: read(property) };
      return undefined;
    },
  });
}
