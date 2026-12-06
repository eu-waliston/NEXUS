import test from 'node:test';
import assert from 'node:assert/strict';
import { AssetRegistry } from '../public/src/assets/runtime/asset-registry.js';

function makeGltf(label = 'asset') {
  const counts = { geometry: 0, material: 0, texture: 0 };
  const texture = { isTexture: true, dispose() { counts.texture += 1; } };
  const material = { map: texture, dispose() { counts.material += 1; } };
  const geometry = { dispose() { counts.geometry += 1; } };
  const node = { geometry, material, name: label };
  const scene = {
    children: [node],
    traverse(callback) { callback(node); },
    clone() { return makeGltf(`${label}-clone`).scene; },
  };
  return { scene, animations: [], userData: {}, counts };
}

function makeRegistry({ fetchRef = async () => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(4) }) } = {}) {
  let parseCount = 0;
  const parsed = makeGltf();
  const registry = new AssetRegistry({
    THREE: { GLTFLoader: class {} },
    embedded: { PACK: { ROBOT: '{}' } },
    fetchRef,
    loaderFactory: () => ({ parse(_source, _path, resolve) { parseCount += 1; resolve(parsed); } }),
  });
  return { registry, parsed, getParseCount: () => parseCount };
}

test('AssetRegistry deduplica carregamentos embarcados e compartilha o cache', async () => {
  const { registry, getParseCount } = makeRegistry();
  const [first, second] = await Promise.all([
    registry.loadEmbedded('PACK', 'ROBOT'),
    registry.loadEmbedded('PACK', 'ROBOT'),
  ]);
  assert.equal(first, second);
  assert.equal(getParseCount(), 1);
  assert.deepEqual(registry.getStats(), { cached: 1, pending: 0, disposed: false });
  registry.dispose();
});

test('AssetRegistry clona a cena sem substituir o asset original em cache', async () => {
  const { registry } = makeRegistry();
  const original = await registry.loadEmbedded('PACK', 'ROBOT');
  const clone = await registry.loadEmbedded('PACK', 'ROBOT', { clone: true });
  assert.notEqual(clone.scene, original.scene);
  assert.equal((await registry.loadEmbedded('PACK', 'ROBOT')).scene, original.scene);
  registry.dispose();
});

test('AssetRegistry carrega URL com CORS e base path absoluto', async () => {
  const calls = [];
  const { registry, getParseCount } = makeRegistry({
    fetchRef: async (url, options) => {
      calls.push({ url, options });
      return { ok: true, arrayBuffer: async () => new ArrayBuffer(8) };
    },
  });
  const gltf = await registry.loadURL('https://cdn.example.test/models/robot.glb');
  assert.ok(gltf.scene);
  assert.equal(calls[0].options.mode, 'cors');
  assert.equal(calls[0].options.credentials, 'same-origin');
  assert.equal(getParseCount(), 1);
  registry.dispose();
});

test('AssetRegistry transforma asset remoto opcional ausente em resultado recuperável', async () => {
  const { registry } = makeRegistry({ fetchRef: async () => ({ ok: false, status: 404 }) });
  const result = await registry.loadOptionalURL('https://cdn.example.test/models/missing.glb');
  assert.equal(result.available, false);
  assert.match(result.error.message, /HTTP 404/);
  registry.dispose();
});

test('AssetRegistry libera geometria, material e textura ao descartar o cache', async () => {
  const { registry, parsed } = makeRegistry();
  await registry.loadEmbedded('PACK', 'ROBOT');
  assert.equal(registry.dispose(), true);
  assert.equal(parsed.counts.geometry, 1);
  assert.equal(parsed.counts.material, 1);
  assert.equal(parsed.counts.texture, 1);
  assert.equal(registry.loadEmbedded('PACK', 'ROBOT').catch(() => null) instanceof Promise, true);
  assert.equal(registry.dispose(), false);
});
