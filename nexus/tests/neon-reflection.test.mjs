import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createNeonReflectionTexture } from '../public/src/systems/gameplay/neon-reflection.js';

test('cubemap neon estático cria seis faces pequenas sem depender de renderização da cena', () => {
  const canvases = [];
  const documentRef = {
    createElement(tag) {
      assert.equal(tag, 'canvas');
      const canvas = {
        width: 0, height: 0,
        getContext(type) {
          assert.equal(type, '2d');
          return {
            globalAlpha: 1,
            createLinearGradient() { return { addColorStop() {} }; },
            fillRect() {},
            set fillStyle(value) { this._fillStyle = value; },
            get fillStyle() { return this._fillStyle; },
          };
        },
      };
      canvases.push(canvas);
      return canvas;
    },
  };
  class CubeTexture {
    constructor(images) { this.images = images; this.needsUpdate = false; }
    dispose() { this.disposed = true; }
  }
  const texture = createNeonReflectionTexture({ THREE: { CubeTexture }, documentRef });
  assert.ok(texture instanceof CubeTexture);
  assert.equal(texture.images.length, 6);
  assert.equal(canvases.length, 6);
  assert.ok(canvases.every(canvas => canvas.width === 32 && canvas.height === 32));
  assert.equal(texture.needsUpdate, true);
});

test('GameplayRuntime não executa mais captura síncrona com CubeCamera', () => {
  const source = fs.readFileSync(new URL('../public/src/systems/gameplay/gameplay-runtime.js', import.meta.url), 'utf8');
  assert.doesNotMatch(source, /CubeCamera|WebGLCubeRenderTarget/);
  assert.match(source, /createNeonReflectionTexture/);
});
