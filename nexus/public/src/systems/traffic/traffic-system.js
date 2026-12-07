/** TrafficSystem — simulação de tráfego terrestre por rotas e tráfego aéreo. */
export class TrafficSystem {
  constructor(runtime, { events = null } = {}) {
    if (!runtime || typeof runtime !== 'object') throw new TypeError('TrafficSystem precisa do contexto de tráfego.');
    this.runtime = runtime;
    this.events = events;
    this.updates = 0;
  }

  update(time, dt) {
    const { cars, fly, player } = this.runtime;
    const colliders = this.runtime.colliders || [];
    if (!Array.isArray(cars) || !Array.isArray(fly) || !player?.position) return;
    if (!Number.isFinite(time) || !Number.isFinite(dt) || dt <= 0) return;
    dt = Math.min(dt, .05);
    const pedestrians = this.runtime.npcInstances || [];

    const blockedAt = (x, z, tangent = [1, 0]) => {
      const worldBlocked = colliders.some(obstacle => {
        if (obstacle.off || (obstacle.h || 0) < .45 || (obstacle.y0 || 0) > 1.15) return false;
        if (obstacle.x1 < x - 7 || obstacle.x0 > x + 7 || obstacle.z1 < z - 7 || obstacle.z0 > z + 7) return false;
        const tx = Math.abs(tangent[0]);
        const tz = Math.abs(tangent[1]);
        // Meia-extensão do CARRO (comprimento 1.88 ao longo do trajeto, largura .96, folga .24).
        // Antes somava também a meia-largura do obstáculo, que já está em x0..x1: prédios grandes
        // bloqueavam a faixa muito além da própria parede e travavam as rotas inteiras.
        const halfX = tx * 1.88 + tz * .96 + .24;
        const halfZ = tz * 1.88 + tx * .96 + .24;
        return x > obstacle.x0 - halfX && x < obstacle.x1 + halfX && z > obstacle.z0 - halfZ && z < obstacle.z1 + halfZ;
      });
      if (worldBlocked) return true;
      const pedestrianBlocked = pedestrians.some(npc => {
        const root = npc?.root;
        if (!root || !root.visible || Math.abs(root.position.y || 0) > 1.5) return false;
        return Math.abs(x - root.position.x) < 2.45 && Math.abs(z - root.position.z) < 2.45;
      });
      return pedestrianBlocked;
    };

    cars.forEach(car => {
      const route = car?.R;
      const count = route?.N;
      if (!car?.g?.position?.set || !Number.isInteger(count) || count < 3 || !Array.isArray(route.S) || !Array.isArray(route.tg)) return;
      let index = Math.floor(car.s) % count;
      let next = (index + 1) % count;
      let fraction = car.s - Math.floor(car.s);
      let tangent = route.tg[index];
      car.x = route.S[index][0] + (route.S[next][0] - route.S[index][0]) * fraction;
      car.z = route.S[index][1] + (route.S[next][1] - route.S[index][1]) * fraction;

      // Se uma rota tiver um objeto recém-criado sobre a faixa, procura o próximo ponto livre.
      if (blockedAt(car.x, car.z, tangent)) {
        let clear = false;
        for (let skip = 1; skip < count; skip += 1) {
          const candidate = (index + skip) % count;
          const point = route.S[candidate];
          const direction = route.tg[candidate];
          if (!blockedAt(point[0], point[1], direction)) {
            car.s = candidate;
            car.x = point[0];
            car.z = point[1];
            index = candidate;
            next = (index + 1) % count;
            fraction = 0;
            tangent = direction;
            clear = true;
            break;
          }
        }
        if (!clear) {
          car.v = 0;
          car.g.visible = false;
          return;
        }
      }

      car.g.visible = car.g.userData.assetReady === true;
      const lookPoint = route.tg[(index + 8) % count];
      const curvature = 1 - (tangent[0] * lookPoint[0] + tangent[1] * lookPoint[1]);
      const lookAhead = 6 + car.v * 1.12;
      let blocked = false;

      for (const other of cars) {
        if (other === car) continue;
        const dx = other.x - car.x;
        const dz = other.z - car.z;
        const forward = dx * tangent[0] + dz * tangent[1];
        const lateral = Math.abs(dx * tangent[1] - dz * tangent[0]);
        if (forward > 0 && forward < lookAhead && lateral < 2.05) {
          blocked = true;
          break;
        }
      }

      if (!blocked) {
        const horizon = Math.min(lookAhead + 5, 22);
        for (let step = .6; step <= horizon; step += .65) {
          const targetIndex = (index + Math.max(0, Math.round(step))) % count;
          const point = route.S[targetIndex];
          if (blockedAt(point[0], point[1], route.tg[targetIndex])) {
            blocked = true;
            break;
          }
        }
      }

      if (player.position.y < 2) {
        const dx = player.position.x - car.x;
        const dz = player.position.z - car.z;
        const forward = dx * tangent[0] + dz * tangent[1];
        const lateral = Math.abs(dx * tangent[1] - dz * tangent[0]);
        if (forward > 0 && forward < lookAhead + 1.5 && lateral < 2.05) {
          blocked = true;
          if (car.v < .5 && (car.honk = (car.honk || 0) - dt) < 0) {
            this.runtime.beep(280, .25, 'square', .05);
            car.honk = 3;
          }
        }
      }

      car.stuck = blocked && car.v < .3 ? car.stuck + dt : 0;
      const targetSpeed = blocked ? 0 : car.vm * (1 - Math.min(.55, curvature * 4));
      car.v += Math.max(-14 * dt, Math.min(2.6 * dt, targetSpeed - car.v));
      car.v = Math.max(0, car.v);
      car.s = (car.s + car.v * dt) % count;

      const desiredAngle = -Math.atan2(tangent[1], tangent[0]);
      let angleDelta = desiredAngle - car.a;
      angleDelta = Math.atan2(Math.sin(angleDelta), Math.cos(angleDelta));
      car.a += angleDelta * Math.min(1, dt * 7.5);
      car.g.position.set(car.x, car.g.userData.nexusAsset ? .02 : .44, car.z);
      car.g.rotation.y = car.a;
      car.g.rotation.z = 0;

      const policeLights = car.g.userData.policeLights;
      if (policeLights) {
        const flash = Math.sin(time * 8 + car.fleetIndex) > 0;
        policeLights.red.visible = flash;
        policeLights.blue.visible = !flash;
      }

      const dx = player.position.x - car.x;
      const dz = player.position.z - car.z;
      const distance = Math.hypot(dx, dz);
      if (player.position.y < 1.4 && distance < 1.8 && distance > .01) {
        player.position.x += dx / distance * (1.8 - distance);
        player.position.z += dz / distance * (1.8 - distance);
      }
    });

    fly.forEach(vehicle => {
      vehicle.u += vehicle.dr * vehicle.sp * dt;
      if (vehicle.u > 175) vehicle.u = -175;
      if (vehicle.u < -175) vehicle.u = 175;
      const y = vehicle.y + Math.sin(time * .7 + vehicle.i) * 1.2;
      if (vehicle.ax === 'x') {
        vehicle.g.position.set(vehicle.u, y, vehicle.fx);
        vehicle.g.rotation.y = vehicle.dr > 0 ? 0 : Math.PI;
      } else {
        vehicle.g.position.set(vehicle.fx, y, vehicle.u);
        vehicle.g.rotation.y = vehicle.dr > 0 ? -Math.PI / 2 : Math.PI / 2;
      }
      vehicle.g.rotation.z = Math.sin(time * .9 + vehicle.i) * .05;
    });

    this.updates += 1;
    if (this.updates === 1) this.events?.emit('traffic:started', this.getStats());
  }

  getStats() {
    const cars = this.runtime.cars || [];
    return {
      vehicles: cars.length,
      moving: cars.filter(car => (car.v || 0) > .15).length,
      stopped: cars.filter(car => (car.v || 0) <= .15).length,
      police: cars.filter(car => car.isPolice).length,
      flying: (this.runtime.fly || []).length,
      updates: this.updates,
    };
  }
}
