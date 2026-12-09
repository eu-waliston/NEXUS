/**
 * character-roster — elenco de modelos GLB para jogador e NPCs.
 *
 * Lê `models/characters/manifest.json`. Se o arquivo não existir (ou o carregador GLTF não estiver
 * disponível) devolve [] e o jogo continua usando o robô Quaternius embutido.
 *
 * manifest.json:
 * {
 *   "animations": "universal-animations.glb",      // opcional: clipes extras de um GLB separado (mesmo esqueleto)
 *   "models": [
 *     { "file": "hacker.glb", "height": 1.8, "name": "Hacker" },
 *     { "file": "guard.glb" }
 *   ]
 * }
 */

// Para cada animação lógica: padrões em ordem de prioridade (o primeiro padrão que casar vence).
const CLIP_PATTERNS = {
  Idle_Neutral: [/^idle_neutral$/i, /^idle(_loop)?$/i, /idle/i, /stand/i],
  Walk: [/^walk(ing)?(_fwd)?(_loop)?$/i, /walk/i, /^move$/i],
  Run: [/^run(ning)?(_fwd)?(_loop)?$/i, /^jog_fwd(_loop)?$/i, /sprint/i, /jog/i, /run/i],
  Wave: [/^wave$/i, /wave/i, /hello/i, /greet/i, /^interact$/i],
  Interact: [/^interact$/i, /interact/i, /^use$/i, /pickup|pick_up/i, /wave/i, /hello/i],
  Talk: [/talk/i, /^idle_talk/i, /idle/i],
};
// Variações que não servem como animação "principal" (andar de costas, agachado, sentado...).
const AVOID = /(back|bwd|backward|left|right|crouch|sit|lie|death|dead|_l$|_r$|strafe)/i;

/** Acha o clipe mais adequado para uma animação lógica (Idle_Neutral, Walk, Run, Wave, Interact, Talk). */
export function resolveClip(animations, key) {
  const clips = Array.isArray(animations) ? animations : [];
  if (!clips.length) return null;
  const patterns = CLIP_PATTERNS[key] || [new RegExp(`^${String(key).replace(/[^\w]/g, '')}$`, 'i')];
  for (const pattern of patterns) {
    const matches = clips.filter(clip => pattern.test(clip.name || ''));
    if (!matches.length) continue;
    const clean = matches.filter(clip => !AVOID.test(clip.name || ''));
    const pool = clean.length ? clean : matches;
    return pool.find(clip => /loop|fwd/i.test(clip.name || '')) || pool[0];
  }
  return null;
}

const loadGltf = (loader, url) => new Promise(resolve => {
  loader.load(url, gltf => resolve(gltf), undefined, error => {
    console.warn('[NEXUS] Falha ao carregar', url, error);
    resolve(null);
  });
});

export async function loadCharacterRoster({
  base = 'models/characters/',
  fetchImpl = globalThis.fetch,
  THREE = globalThis.THREE,
} = {}) {
  if (!THREE || !THREE.GLTFLoader || typeof fetchImpl !== 'function') return [];
  let manifest;
  try {
    const response = await fetchImpl(`${base}manifest.json`, { cache: 'no-store' });
    if (!response.ok) { console.info('[NEXUS] Sem manifest de personagens; usando o robô padrão.'); return []; }
    manifest = await response.json();
  } catch { return []; }

  const items = Array.isArray(manifest && manifest.models) ? manifest.models : [];
  if (!items.length) return [];
  const loader = new THREE.GLTFLoader();
  const sharedAnimations = manifest.animations ? ((await loadGltf(loader, base + manifest.animations)) || {}).animations || [] : [];

  const loaded = await Promise.all(items.map(async item => {
    const gltf = await loadGltf(loader, base + item.file);
    if (!gltf) return null;
    const scene = gltf.scene;
    scene.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(scene);
    const rawHeight = Math.max(.001, box.max.y - box.min.y);
    const height = Number(item.height) > 0 ? Number(item.height) : 1.8;
    const scale = height / rawHeight;
    return {
      name: item.name || item.file,
      scene,
      animations: [...(gltf.animations || []), ...sharedAnimations],
      scale,
      offset: -box.min.y * scale,
    };
  }));
  const roster = loaded.filter(Boolean);
  console.info(`[NEXUS] Elenco de personagens: ${roster.length}/${items.length} modelos carregados.`);
  return roster;
}

// Os scripts legados (não-módulo) usam o mesmo resolvedor para o jogador.
globalThis.NEXUS_CHARACTER_UTILS = Object.freeze({ resolveClip });
