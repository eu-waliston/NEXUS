import test from 'node:test';
import assert from 'node:assert/strict';
import { RobotRigFactory } from '../public/src/entities/robots/robot-rig-factory.js';

class FakeGroup {
  constructor() {
    this.children = [];
    this.position = { x: 0, y: 0, z: 0, set(x, y, z) { this.x = x; this.y = y; this.z = z; } };
    this.rotation = { y: 0 };
    this.scale = { value: 1, multiplyScalar(value) { this.value *= value; } };
  }
  add(object) { this.children.push(object); object.parent = this; }
  remove(object) { this.children = this.children.filter(item => item !== object); object.parent = null; }
  traverse(callback) { callback(this); this.children.forEach(child => child.traverse?.(callback)); }
  updateMatrixWorld() {}
}

class FakeModel extends FakeGroup {
  constructor() {
    super();
    this.animations = [];
    this.userData = {};
  }
}

function makeRigHarness() {
  const player = new FakeGroup();
  const scene = new FakeGroup();
  const urls = [];
  const embedded = [];
  const gltf = { scene: new FakeModel(), animations: [], userData: {} };
  const registry = {
    async loadOptionalURL(url) { urls.push(url); return { available: false, error: new Error('404') }; },
    async loadEmbedded(pack, name) { embedded.push([pack, name]); return gltf; },
    cloneGLTF(source) { return { ...source, scene: new FakeModel() }; },
  };
  const THREE = {
    Group: FakeGroup,
    Box3: class { setFromObject() { return { min: { y: 0 }, max: { y: 1.8 } }; } },
    AnimationMixer: class { update() {} stopAllAction() {} clipAction() { return { reset(){return this;}, setLoop(){return this;}, fadeIn(){return this;}, fadeOut(){return this;}, play(){return this;} }; } },
    LoopRepeat: 1,
    LoopOnce: 2,
  };
  let rig = null;
  const core = { player, scene, setRobotRig(value) { rig = value; } };
  return { player, scene, urls, embedded, gltf, THREE, core, getRig: () => rig, registry };
}

test('RobotRigFactory usa AssetRegistry para modelo custom e fallback embarcado sem GLTFLoader global', async () => {
  const harness = makeRigHarness();
  const factory = new RobotRigFactory({
    THREE: harness.THREE,
    assetRegistry: harness.registry,
    core: harness.core,
    palettes: [0x00e5ff],
    resolveAssetURL: path => `https://game.example.test/${path}`,
    loadWorldProps: false,
  });
  await factory.initialize();
  assert.deepEqual(harness.urls, ['https://game.example.test/models/player-character.glb']);
  assert.deepEqual(harness.embedded, [['KB', 'Character']]);
  assert.equal(factory.getStats().ready, true);
  assert.equal(harness.getRig(), factory);
  assert.equal(harness.player.children.includes(harness.gltf.scene), true);
  assert.equal(harness.player.children[0].scale.value, 1);
  assert.equal(factory.dispose(), true);
  assert.equal(harness.player.children.length, 0);
});
