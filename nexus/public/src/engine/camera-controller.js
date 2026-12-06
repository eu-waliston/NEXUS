/** Third-person camera: input rotation, collision avoidance, intro and FOV. */
export class CameraController {
  constructor({ THREE, camera, player, occluders = [], cameraPosition = null, getYaw, setYaw, getPitch, setPitch, getIntro = () => 0, setIntro = () => {}, distance = 5.5 } = {}) {
    if (!THREE || !camera || !player) throw new TypeError('CameraController exige THREE, camera e player.');
    this.THREE = THREE;
    this.camera = camera;
    this.player = player;
    this.occluders = occluders;
    this.position = cameraPosition || new THREE.Vector3(5, 6, 32);
    this.target = new THREE.Vector3();
    this.direction = new THREE.Vector3();
    this.raycaster = new THREE.Raycaster();
    this.getYaw = getYaw || (() => 0);
    this.setYaw = setYaw || (() => {});
    this.getPitch = getPitch || (() => .35);
    this.setPitch = setPitch || (() => {});
    this.getIntro = getIntro;
    this.setIntro = setIntro;
    this.distance = distance;
    this.disposed = false;
  }

  rotate(deltaX, deltaY, { sensitivity = 1, scale = .0024 } = {}) {
    this.setYaw(this.getYaw() - deltaX * scale * sensitivity);
    this.setPitch(Math.max(-.15, Math.min(1.15, this.getPitch() + deltaY * scale * sensitivity)));
  }

  rotateAxes(x, y, dt, { sensitivity = 1, speedX = 2.6, speedY = 1.8, deadzone = .2 } = {}) {
    const dz = value => Math.abs(value) > deadzone ? value : 0;
    this.setYaw(this.getYaw() - dz(x || 0) * dt * speedX * sensitivity);
    this.setPitch(Math.max(-.15, Math.min(1.15, this.getPitch() + dz(y || 0) * dt * speedY * sensitivity)));
  }

  update({ dt = 0, keys = {}, calm = false, moving = false } = {}) {
    if (this.disposed) return;
    const playerPosition = this.player.position;
    this.target.set(playerPosition.x, playerPosition.y + 1.6, playerPosition.z);
    const pitch = this.getPitch();
    const yaw = this.getYaw();
    const cp = Math.cos(pitch);
    this.direction.set(Math.sin(yaw) * cp, Math.sin(pitch), Math.cos(yaw) * cp).normalize();

    let distance = this.distance;
    this.raycaster.set(this.target, this.direction);
    this.raycaster.far = this.distance;
    const hits = this.raycaster.intersectObjects(this.occluders, false);
    if (hits.length) distance = Math.max(1.2, hits[0].distance - .4);

    const desired = this.target.clone().addScaledVector(this.direction, distance);
    const smoothing = calm ? 1 : 1 - Math.exp(-9 * Math.max(0, dt));
    this.position.lerp(desired, smoothing);
    this.camera.position.copy(this.position);
    this.camera.lookAt(this.target);

    let intro = this.getIntro();
    if (intro > 0) {
      intro = Math.max(0, intro - dt);
      this.setIntro(intro);
      const progress = 1 - intro / 3.2;
      this.camera.position.set(30 - progress * 30, 26 - progress * 20, 60 - progress * 30)
        .lerp(this.position, progress * progress);
      this.camera.lookAt(this.target);
    }

    const wantsSprintFov = !calm && (keys.ShiftLeft || keys.ShiftRight) && (keys.KeyW || keys.ArrowUp);
    const targetFov = wantsSprintFov && moving ? 70 : 62;
    this.camera.fov += (targetFov - this.camera.fov) * Math.min(1, dt * 10);
    this.camera.updateProjectionMatrix();
  }

  setPosition(x, y, z) { this.position.set(x, y, z); }
  get yaw() { return this.getYaw(); }
  set yaw(value) { this.setYaw(Number(value) || 0); }
  get pitch() { return this.getPitch(); }
  set pitch(value) { this.setPitch(Math.max(-.15, Math.min(1.15, Number(value) || 0))); }
  dispose() { this.disposed = true; this.occluders = []; }
}
