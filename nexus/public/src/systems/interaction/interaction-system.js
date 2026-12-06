/** Owns interaction registration, proximity focus, marker animation and activation. */
export class InteractionSystem {
  constructor({ THREE, scene, player, entries = [], prompt = null, getActive = () => true, events = null } = {}) {
    if (!THREE || !scene || !player) throw new TypeError('InteractionSystem exige THREE, scene e player.');
    this.THREE = THREE;
    this.scene = scene;
    this.player = player;
    this.entries = entries;
    this.prompt = prompt;
    this.getActive = getActive;
    this.events = events;
    this.focus = null;
    this.disposed = false;
  }

  add(x, z, radius, label, action, _mark, active = () => true, y = 2.6) {
    const marker = new this.THREE.Mesh(
      new this.THREE.OctahedronGeometry(.18),
      new this.THREE.MeshBasicMaterial({ color: 0x00e5ff }),
    );
    marker.position.set(x, y, z);
    this.scene.add(marker);
    const entry = { p: new this.THREE.Vector3(x, 0, z), r: radius, label, act: action, m: marker, active, y };
    this.entries.push(entry);
    this.events?.emit('interaction:registered', { label, position: { x, z } });
    return entry;
  }

  remove(entry) {
    const index = this.entries.indexOf(entry);
    if (index < 0) return false;
    this.entries.splice(index, 1);
    this.scene.remove(entry.m);
    entry.m?.geometry?.dispose?.();
    if (Array.isArray(entry.m?.material)) entry.m.material.forEach(material => material.dispose?.());
    else entry.m?.material?.dispose?.();
    if (this.focus === entry) this.focus = null;
    return true;
  }

  update(_dt, time = 0, { active = this.getActive() } = {}) {
    if (this.disposed) return null;
    if (active) {
      let best = null;
      let bestDistance = Infinity;
      for (const entry of this.entries) {
        if (!entry.active.call(entry)) continue;
        const distance = Math.hypot(entry.p.x - this.player.position.x, entry.p.z - this.player.position.z);
        if (distance < entry.r && distance < bestDistance) { best = entry; bestDistance = distance; }
      }
      this.focus = best;
    } else {
      this.focus = null;
    }

    for (const entry of this.entries) {
      const visible = Boolean(entry.active.call(entry));
      entry.m.visible = visible;
      entry.m.position.y = entry.y + Math.sin(time * 2.4 + entry.p.x) * .08;
      entry.m.rotation.y = time * 1.5;
      entry.m.scale.setScalar(entry === this.focus ? 1.8 : 1);
    }

    if (this.prompt) {
      if (this.focus && active) {
        this.prompt.textContent = '[E] ' + this.focus.label;
        this.prompt.classList.remove('hide');
      } else this.prompt.classList.add('hide');
    }
    return this.focus;
  }

  interact() {
    if (this.disposed || !this.focus || !this.focus.active.call(this.focus)) return false;
    const entry = this.focus;
    entry.act.call(entry);
    this.events?.emit('interaction:activated', { label: entry.label });
    return true;
  }

  getFocused() { return this.focus; }

  dispose() {
    if (this.disposed) return false;
    this.disposed = true;
    for (const entry of [...this.entries]) this.remove(entry);
    this.focus = null;
    return true;
  }
}
