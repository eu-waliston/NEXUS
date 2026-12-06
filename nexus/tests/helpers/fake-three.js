class FakeVector3 {
  constructor(x = 0, y = 0, z = 0) { this.set(x, y, z); }
  set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; }
  copy(value) { return this.set(value.x, value.y, value.z); }
  multiplyScalar(value) { this.x *= value; this.y *= value; this.z *= value; return this; }
  setScalar(value) { this.x = this.y = this.z = value; return this; }
}
class FakeObject3D {
  constructor() {
    this.children = []; this.position = new FakeVector3(); this.rotation = { x: 0, y: 0, z: 0 };
    this.scale = new FakeVector3(1, 1, 1); this.visible = true; this.userData = {};
  }
  add(...objects) { for (const object of objects) { if (!object) continue; this.children.push(object); object.parent = this; } return this; }
  remove(...objects) { for (const object of objects) { const index = this.children.indexOf(object); if (index >= 0) this.children.splice(index, 1); object.parent = null; } return this; }
  traverse(callback) { callback(this); for (const child of this.children) child.traverse ? child.traverse(callback) : callback(child); }
  lookAt() {}
}
class FakeGeometry {
  constructor(...args) { this.args = args; this.disposed = false; this.attributes = {}; this.drawRange = { start: 0, count: Infinity }; }
  setAttribute(name, value) { this.attributes[name] = value; }
  setDrawRange(start, count) { this.drawRange = { start, count }; }
  dispose() { this.disposed = true; }
}
class FakeMaterial {
  constructor(options = {}) { Object.assign(this, options); this.disposed = false; this.color = { value: options.color, setHex(value) { this.value = value; } }; }
  dispose() { this.disposed = true; }
}
class FakeTexture {
  constructor(source = null) { this.source = source; this.encoding = 0; this.wrapS = 0; this.wrapT = 0; this.repeat = { set: (x, y) => { this.repeat.x = x; this.repeat.y = y; } }; this.disposed = false; }
  clone() { return new FakeTexture(this.source); }
  dispose() { this.disposed = true; }
}
class FakeMesh extends FakeObject3D {
  constructor(geometry = new FakeGeometry(), material = new FakeMaterial()) { super(); this.geometry = geometry; this.material = material; this.isMesh = true; }
}
class FakeBufferAttribute {
  constructor(array, itemSize) { this.array = array; this.itemSize = itemSize; this.needsUpdate = false; }
}
class FakeColor { constructor(value) { this.value = value; } }

export function createFakeTHREE() {
  return {
    Scene: class extends FakeObject3D {}, Group: class extends FakeObject3D {}, Mesh: FakeMesh,
    PlaneGeometry: FakeGeometry, BoxGeometry: FakeGeometry, SphereGeometry: FakeGeometry,
    CylinderGeometry: FakeGeometry, TorusGeometry: FakeGeometry, IcosahedronGeometry: FakeGeometry,
    GridHelper: class extends FakeObject3D {}, HemisphereLight: class extends FakeObject3D { constructor(sky, ground, intensity) { super(); this.intensity = intensity; this.isHemisphereLight = true; } },
    DirectionalLight: class extends FakeObject3D { constructor(color, intensity) { super(); this.color = { value: color, setHex(value) { this.value = value; } }; this.intensity = intensity; } },
    PointLight: class extends FakeObject3D { constructor(color, intensity, distance) { super(); this.color = { value: color, setHex(value) { this.value = value; } }; this.intensity = intensity; this.distance = distance; } },
    MeshStandardMaterial: FakeMaterial, MeshBasicMaterial: FakeMaterial, LineBasicMaterial: FakeMaterial,
    CanvasTexture: FakeTexture, BufferGeometry: FakeGeometry, BufferAttribute: FakeBufferAttribute,
    LineSegments: FakeMesh, Color: FakeColor,
    FogExp2: class { constructor(color, density) { this.color = new FakeColor(color); this.density = density; } },
    PerspectiveCamera: class extends FakeObject3D { constructor(fov, aspect, near, far) { super(); Object.assign(this, { fov, aspect, near, far }); } },
    Vector3: FakeVector3, RepeatWrapping: 1000, AdditiveBlending: 1001, DoubleSide: 2, sRGBEncoding: 3001,
  };
}

export function createFakeDocument() {
  function context2d() {
    const gradient = { addColorStop() {} };
    return {
      fillRect() {}, strokeRect() {}, fillText() {}, createRadialGradient() { return gradient; },
      clearRect() {}, beginPath() {}, arc() {}, stroke() {}, save() {}, restore() {}, translate() {}, rotate() {},
      moveTo() {}, lineTo() {}, fill() {},
    };
  }
  return { createElement(tag) { return tag === 'canvas' ? { width: 0, height: 0, getContext: () => context2d() } : {}; } };
}

export { FakeVector3, FakeObject3D, FakeGeometry, FakeMaterial, FakeTexture };
