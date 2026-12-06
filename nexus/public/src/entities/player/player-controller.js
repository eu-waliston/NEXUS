/** Owns player locomotion, gravity, collider resolution and robot-rig animation. */
export class PlayerController {
  constructor({ player, colliders = [], keys = {}, limbs = {}, getYaw = () => 0, state = {}, beep = () => {}, getSpeed = () => 1 } = {}) {
    if (!player?.position) throw new TypeError('PlayerController precisa do grupo do jogador.');
    this.player = player;
    this.colliders = colliders;
    this.keys = keys;
    this.limbs = limbs;
    this.getYaw = getYaw;
    this.state = state;
    this.beep = beep;
    this.getSpeed = getSpeed;
    this.phase = 0;
    this.stepDistance = 0;
    this.faceAngle = Number(this.state.getFaceAngle?.() ?? Math.PI);
    this.radius = .4;
    this.disposed = false;
    this.lastMovement = { moving: false, running: false, speed: 0 };
  }

  get vy() { return Number(this.state.getVy?.() ?? 0); }
  set vy(value) { this.state.setVy?.(Number(value) || 0); }
  get grounded() { return Boolean(this.state.getGrounded?.() ?? true); }
  set grounded(value) { this.state.setGrounded?.(Boolean(value)); }
  get faceA() { return Number(this.state.getFaceAngle?.() ?? this.faceAngle); }
  set faceA(value) { this.faceAngle = Number(value) || 0; this.state.setFaceAngle?.(this.faceAngle); }

  resolveCollisions(position) {
    for (const collider of this.colliders) {
      if (collider.off || position.y >= collider.h - .1 || position.y < (collider.y0 || 0) - 1.5) continue;
      const nearestX = Math.max(collider.x0, Math.min(position.x, collider.x1));
      const nearestZ = Math.max(collider.z0, Math.min(position.z, collider.z1));
      const dx = position.x - nearestX;
      const dz = position.z - nearestZ;
      const distanceSquared = dx * dx + dz * dz;
      if (distanceSquared >= this.radius * this.radius) continue;
      if (distanceSquared > 1e-6) {
        const distance = Math.sqrt(distanceSquared);
        position.x = nearestX + (dx / distance) * this.radius;
        position.z = nearestZ + (dz / distance) * this.radius;
      } else {
        position.x = collider.x1 + this.radius;
      }
    }
  }

  update(dt, { active = true, yaw = this.getYaw(), speedMultiplier = this.getSpeed() } = {}) {
    if (this.disposed || !active) {
      this.lastMovement = { moving: false, running: false, speed: 0 };
      this.#animate(0);
      return this.lastMovement;
    }

    const keys = this.keys;
    const forward = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0);
    const sideways = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0);
    const running = Boolean(keys.ShiftLeft || keys.ShiftRight);
    let dx = -Math.sin(yaw) * forward + Math.cos(yaw) * sideways;
    let dz = -Math.cos(yaw) * forward - Math.sin(yaw) * sideways;
    const length = Math.hypot(dx, dz);
    const moving = length > 0;
    const speed = (running ? 8 : 4.5) * (Number(speedMultiplier) || 1);

    if (moving) {
      dx /= length;
      dz /= length;
      this.player.position.x += dx * speed * dt;
      this.player.position.z += dz * speed * dt;
      const targetAngle = Math.atan2(dx, dz);
      let currentAngle = this.faceA;
      let deltaAngle = targetAngle - currentAngle;
      deltaAngle = Math.atan2(Math.sin(deltaAngle), Math.cos(deltaAngle));
      currentAngle += deltaAngle * Math.min(1, dt * 12);
      this.faceA = currentAngle;
      this.player.rotation.y = currentAngle;
      this.phase += dt * speed * 1.6;
      this.stepDistance += dt * speed;
      if (this.stepDistance > 3.2 && this.grounded) {
        this.stepDistance = 0;
        this.beep(80 + Math.random() * 30, .05, 'triangle', .05);
      }
    }

    if (keys.Space && this.grounded) {
      this.vy = 6.5;
      this.grounded = false;
      this.beep(260, .08, 'sine', .08);
    }

    this.vy -= 18 * dt;
    this.player.position.y += this.vy * dt;
    if (this.player.position.y <= 0) {
      this.player.position.y = 0;
      this.vy = 0;
      this.grounded = true;
    }

    for (const collider of this.colliders) {
      if (collider.off) continue;
      if (this.player.position.y < collider.h && this.player.position.y >= collider.h - .3
        && this.vy <= 0 && this.player.position.x > collider.x0 && this.player.position.x < collider.x1
        && this.player.position.z > collider.z0 && this.player.position.z < collider.z1) {
        this.player.position.y = collider.h;
        this.vy = 0;
        this.grounded = true;
      }
    }

    this.resolveCollisions(this.player.position);
    const x = this.player.position.x;
    const zLimit = x > 300 ? 68 : x > 100 ? 58 : 118;
    this.player.position.x = x > 300 ? Math.max(332, Math.min(468, x))
      : x > 100 ? Math.max(181, Math.min(219, x)) : Math.max(-118, Math.min(118, x));
    this.player.position.z = Math.max(-zLimit, Math.min(zLimit, this.player.position.z));

    this.#animate(moving ? Math.sin(this.phase) * .8 : 0);
    this.lastMovement = { moving, running, speed: moving ? speed : 0 };
    return this.lastMovement;
  }

  #animate(swing) {
    const { legL, legR, armL, armR } = this.limbs;
    if (legL) legL.rotation.x = swing;
    if (legR) legR.rotation.x = -swing;
    if (armL) armL.rotation.x = -swing * .8;
    if (armR) armR.rotation.x = swing * .8;
  }

  teleport(x, y, z, { resetVelocity = true } = {}) {
    this.player.position.set(x, y, z);
    if (resetVelocity) { this.vy = 0; this.grounded = y <= 0; }
  }

  dispose() { this.disposed = true; this.colliders = []; this.keys = {}; }
}
