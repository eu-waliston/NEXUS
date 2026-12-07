/**
 * walker-nav — navegação local compartilhada pelos caminhantes dos distritos e do NPCManager.
 *
 * Problema original: ao colidir, o caminhante só pulava para o próximo waypoint e ficava preso
 * para sempre (principalmente quando nascia dentro de um collider). Aqui o caminhante:
 *  1. realoca waypoints/posição inicial que estejam dentro de colliders;
 *  2. contorna obstáculos testando desvios angulares (lado preferido memorizado);
 *  3. se não consegue avançar, pula o waypoint e, em último caso, é realocado ao ponto livre mais próximo.
 *
 * Aceita os dois formatos usados no projeto: { pts, k, v } e { points, index, speed }.
 */
const OFFSETS = [0, .55, -.55, 1.1, -1.1, 1.75, -1.75, 2.4, -2.4];

const pick = (w, ...keys) => keys.find(key => w[key] !== undefined);

function findFree(canMove, x, z, radius, y, maxRadius = 6) {
  if (canMove(x, z, radius, y)) return [x, z];
  for (let ring = .5; ring <= maxRadius; ring += .5) {
    const steps = Math.max(8, Math.round(ring * 10));
    for (let i = 0; i < steps; i += 1) {
      const a = i / steps * Math.PI * 2;
      const px = x + Math.cos(a) * ring;
      const pz = z + Math.sin(a) * ring;
      if (canMove(px, pz, radius, y)) return [px, pz];
    }
  }
  return null;
}

export function stepWalker(w, dt, { radius = .38, canMove = globalThis.__npcCanMove, arrive = .4, turn = 6 } = {}) {
  const ptsKey = pick(w, 'pts', 'points');
  const idxKey = pick(w, 'k', 'index');
  const spdKey = pick(w, 'v', 'speed');
  if (!ptsKey || !idxKey || !spdKey || !w.root) return false;
  const free = typeof canMove === 'function' ? canMove : () => true;
  const root = w.root.position;
  const y = root.y || 0;
  const nav = w._nav || (w._nav = { stuck: 0, side: 1, ready: false });

  if (!nav.ready) {
    // Copia a rota (os dados de origem são compartilhados) e tira da parede o que estiver dentro de collider.
    w[ptsKey] = w[ptsKey].map(point => {
      const spot = findFree(free, point[0], point[1], radius, y, 5);
      return spot || point;
    });
    const home = findFree(free, root.x, root.z, radius, y, 6);
    if (home) { root.x = home[0]; root.z = home[1]; }
    nav.ready = true;
  }

  const pts = w[ptsKey];
  const target = pts[w[idxKey] % pts.length];
  const dx = target[0] - root.x;
  const dz = target[1] - root.z;
  const length = Math.hypot(dx, dz);
  if (length < arrive) {
    w[idxKey] = (w[idxKey] + 1) % pts.length;
    nav.stuck = 0;
    return true;
  }

  const step = Math.min(length, w[spdKey] * dt);
  const base = Math.atan2(dx, dz);
  const order = nav.side > 0 ? OFFSETS : OFFSETS.map((o, i) => (i === 0 ? 0 : -o));
  for (const offset of order) {
    const heading = base + offset;
    const nx = root.x + Math.sin(heading) * step;
    const nz = root.z + Math.cos(heading) * step;
    if (!free(nx, nz, radius, y)) continue;
    root.x = nx;
    root.z = nz;
    if (offset !== 0) nav.side = Math.sign(offset) * (nav.side > 0 ? 1 : -1);
    nav.stuck = 0;
    const desired = (offset === 0 ? base : heading) - w.root.rotation.y;
    w.root.rotation.y += Math.atan2(Math.sin(desired), Math.cos(desired)) * Math.min(1, dt * turn);
    return true;
  }

  nav.stuck += dt;
  if (nav.stuck > .3 && !free(root.x, root.z, radius, y)) {
    // Já está dentro da margem de um collider: nenhum passo pequeno consegue sair dali.
    const spot = findFree(free, root.x, root.z, radius, y, 6);
    if (spot) { root.x = spot[0]; root.z = spot[1]; nav.stuck = 0; return false; }
  }
  if (nav.stuck > 1.2) {
    w[idxKey] = (w[idxKey] + 1) % pts.length;
    if (nav.stuck > 3.5) {
      const spot = findFree(free, root.x, root.z, radius, y, 6);
      if (spot) { root.x = spot[0]; root.z = spot[1]; }
      nav.stuck = 0;
      nav.side *= -1;
    }
  }
  return false;
}
