import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { KA } from '../public/src/assets/kenney-urban-kit.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const publicDir = path.join(root, 'public');

function readGlbJson(base64) {
  const bytes = Buffer.from(base64, 'base64');
  assert.equal(bytes.toString('ascii', 0, 4), 'glTF', 'Asset embarcado precisa ser GLB válido.');
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let offset = 12;
  while (offset + 8 <= bytes.length) {
    const length = view.getUint32(offset, true);
    const type = view.getUint32(offset + 4, true);
    offset += 8;
    if (type === 0x4e4f534a) {
      return JSON.parse(bytes.toString('utf8', offset, offset + length).replace(/\0+$/, ''));
    }
    offset += length;
  }
  throw new Error('Chunk JSON não encontrado no GLB embarcado.');
}

test('todas as texturas externas dos GLBs Kenney estão presentes em public/Textures', () => {
  const uris = new Set();
  for (const source of Object.values(KA)) {
    const json = readGlbJson(source);
    for (const image of json.images || []) {
      if (image.uri && !/^(?:data:|https?:)/i.test(image.uri)) uris.add(image.uri);
    }
  }
  assert.ok(uris.size > 0, 'O pacote Kenney deve declarar texturas externas.');
  for (const uri of uris) {
    const target = path.resolve(publicDir, uri);
    assert.ok(target.startsWith(publicDir + path.sep), `URI de textura fora de public/: ${uri}`);
    assert.ok(fs.existsSync(target), `Textura ausente: ${uri}`);
    assert.ok(fs.statSync(target).size > 64, `Textura vazia ou inválida: ${uri}`);
  }
});

test('GameplayRuntime usa a lista de interações injetada no minimapa', () => {
  const source = fs.readFileSync(path.join(root, 'public/src/systems/gameplay/gameplay-runtime.js'), 'utf8');
  assert.doesNotMatch(source, /\binter\.forEach\s*\(/);
  assert.match(source, /interactions\.forEach\s*\(/);
  assert.match(source, /typeof entry\?\.active\s*!==\s*'function'/);
});
