/**
 * RoadNetwork — guarda rotas fechadas de tráfego e gera amostras/tangentes estáveis.
 * As rotas são descrições de dados: a geometria visual das vias continua pertencendo
 * ao builder do distrito que as desenha.
 */
export class RoadNetwork {
  constructor({ events = null } = {}) {
    this.events = events;
    this.routes = new Map();
  }

  static arc(radius, startDegrees, endDegrees, stepDegrees = 12) {
    if (![radius, startDegrees, endDegrees, stepDegrees].every(Number.isFinite) || radius <= 0 || stepDegrees <= 0) {
      throw new TypeError('RoadNetwork.arc recebeu parâmetros inválidos.');
    }
    const direction = endDegrees < startDegrees ? -1 : 1;
    const points = [];
    for (let angle = startDegrees; direction > 0 ? angle <= endDegrees : angle >= endDegrees; angle += direction * stepDegrees) {
      const radians = angle * Math.PI / 180;
      points.push([radius * Math.cos(radians), radius * Math.sin(radians)]);
    }
    return points;
  }

  createClosedRoute(name, vertices, cornerRadius = 0, { samplesPerCorner = 6 } = {}) {
    if (!name || typeof name !== 'string') throw new TypeError('A rota precisa de um nome.');
    if (!Array.isArray(vertices) || vertices.length < 3) throw new TypeError(`A rota ${name} precisa de ao menos três vértices.`);
    if (!Number.isFinite(cornerRadius) || cornerRadius < 0) throw new TypeError(`Raio de curva inválido na rota ${name}.`);
    if (!Number.isInteger(samplesPerCorner) || samplesPerCorner < 2) throw new TypeError('samplesPerCorner precisa ser um inteiro maior ou igual a 2.');
    if (this.routes.has(name)) throw new Error(`Rota duplicada: ${name}`);

    const points = vertices.map((point, index) => {
      if (!Array.isArray(point) || point.length < 2 || !Number.isFinite(point[0]) || !Number.isFinite(point[1])) {
        throw new TypeError(`Vértice ${index} inválido na rota ${name}.`);
      }
      return [Number(point[0]), Number(point[1])];
    });

    const rounded = [];
    for (let index = 0; index < points.length; index += 1) {
      const previous = points[(index + points.length - 1) % points.length];
      const current = points[index];
      const next = points[(index + 1) % points.length];
      const previousLength = Math.hypot(previous[0] - current[0], previous[1] - current[1]) || 1;
      const nextLength = Math.hypot(next[0] - current[0], next[1] - current[1]) || 1;
      const radius = Math.min(cornerRadius, previousLength / 2, nextLength / 2);
      const start = [
        current[0] + (previous[0] - current[0]) / previousLength * radius,
        current[1] + (previous[1] - current[1]) / previousLength * radius,
      ];
      const end = [
        current[0] + (next[0] - current[0]) / nextLength * radius,
        current[1] + (next[1] - current[1]) / nextLength * radius,
      ];

      for (let sample = 0; sample <= samplesPerCorner; sample += 1) {
        const t = sample / samplesPerCorner;
        const inverse = 1 - t;
        rounded.push([
          inverse * inverse * start[0] + 2 * inverse * t * current[0] + t * t * end[0],
          inverse * inverse * start[1] + 2 * inverse * t * current[1] + t * t * end[1],
        ]);
      }
    }

    const segmentLengths = rounded.map((point, index) => {
      const next = rounded[(index + 1) % rounded.length];
      return Math.hypot(next[0] - point[0], next[1] - point[1]);
    });
    const totalLength = segmentLengths.reduce((sum, length) => sum + length, 0);
    const count = Math.floor(totalLength);
    if (!Number.isFinite(totalLength) || count < 3) throw new Error(`A rota ${name} ficou curta ou degenerada.`);

    const samples = [];
    for (let sample = 0; sample < count; sample += 1) {
      let distance = sample * totalLength / count;
      let segment = 0;
      while (segment < segmentLengths.length - 1 && distance > segmentLengths[segment]) {
        distance -= segmentLengths[segment];
        segment += 1;
      }
      const start = rounded[segment];
      const end = rounded[(segment + 1) % rounded.length];
      const fraction = segmentLengths[segment] ? distance / segmentLengths[segment] : 0;
      samples.push([
        start[0] + (end[0] - start[0]) * fraction,
        start[1] + (end[1] - start[1]) * fraction,
      ]);
    }

    const tangents = samples.map((point, index) => {
      const before = samples[(index + count - 2) % count];
      const after = samples[(index + 2) % count];
      const dx = after[0] - before[0];
      const dz = after[1] - before[1];
      const length = Math.hypot(dx, dz) || 1;
      return [dx / length, dz / length];
    });

    const route = Object.freeze({
      name,
      closed: true,
      length: totalLength,
      N: count,
      S: samples,
      tg: tangents,
    });
    this.routes.set(name, route);
    this.events?.emit('roads:route-registered', { name, points: count, length: totalLength });
    return route;
  }

  registerRoute(name, route) {
    if (!name || !route || !Array.isArray(route.S) || !Array.isArray(route.tg)) {
      throw new TypeError('registerRoute espera um nome e uma rota com S/tg.');
    }
    if (route.S.length < 3 || route.S.length !== route.tg.length || route.N !== route.S.length) {
      throw new Error(`Rota inválida: ${name}. S, tg e N precisam ter o mesmo tamanho (mínimo 3).`);
    }
    if (this.routes.has(name)) throw new Error(`Rota duplicada: ${name}`);
    const normalized = Object.freeze({ ...route, name, closed: route.closed !== false });
    this.routes.set(name, normalized);
    this.events?.emit('roads:route-registered', { name, points: normalized.N, length: normalized.length ?? null });
    return normalized;
  }

  removeRoute(name) {
    const removed = this.routes.delete(name);
    if (removed) this.events?.emit('roads:route-removed', { name });
    return removed;
  }

  removeMany(names = []) {
    let removed = 0;
    for (const name of names) if (this.removeRoute(name)) removed += 1;
    return removed;
  }

  getRoute(name) { return this.routes.get(name) || null; }
  hasRoute(name) { return this.routes.has(name); }
  getRouteNames() { return [...this.routes.keys()]; }

  getStats() {
    const routes = [...this.routes.values()];
    return {
      routes: routes.length,
      samples: routes.reduce((sum, route) => sum + route.N, 0),
      names: routes.map(route => route.name),
    };
  }

  clear() {
    const names = this.getRouteNames();
    this.routes.clear();
    this.events?.emit('roads:cleared', { names });
  }
}
