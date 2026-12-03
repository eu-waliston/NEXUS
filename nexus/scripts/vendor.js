// Baixa as bibliotecas do CDN para public/vendor e ajusta o index.html, para rodar sem internet depois.
// Uso: npm run vendor   (requer internet apenas uma vez)
const fs = require('fs'), path = require('path');
const files = {
  'three.min.js': 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js',
  'GLTFLoader.js': 'https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/loaders/GLTFLoader.js',
  'SkeletonUtils.js': 'https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/utils/SkeletonUtils.js'
};
(async () => {
  const dir = path.join(__dirname, '..', 'public', 'vendor'); fs.mkdirSync(dir, { recursive: true });
  const idx = path.join(__dirname, '..', 'public', 'index.html'); let html = fs.readFileSync(idx, 'utf8');
  for (const [name, url] of Object.entries(files)) {
    const r = await fetch(url); if (!r.ok) throw new Error(url + ' -> ' + r.status);
    fs.writeFileSync(path.join(dir, name), Buffer.from(await r.arrayBuffer()));
    html = html.split(url).join('vendor/' + name); console.log('ok', name);
  }
  fs.writeFileSync(idx, html); console.log('Pronto: agora funciona offline.');
})().catch(e => { console.error(e); process.exit(1); });
