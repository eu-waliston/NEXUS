// Baixa TODAS as bibliotecas de CDN usadas pelo index.html para public/vendor e ajusta os caminhos (funciona offline depois).
// Uso: npm run vendor   (requer internet apenas uma vez; Node 18+)
const fs = require('fs'), path = require('path');
(async () => {
  const idx = path.join(__dirname, '..', 'public', 'index.html'), dir = path.join(__dirname, '..', 'public', 'vendor');
  fs.mkdirSync(dir, { recursive: true }); let html = fs.readFileSync(idx, 'utf8');
  const urls = [...html.matchAll(/<script src="(https:\/\/[^"]+\.js)"/g)].map(m => m[1]);
  for (const url of urls) {
    const name = path.basename(url), r = await fetch(url); if (!r.ok) throw new Error(url + ' -> ' + r.status);
    fs.writeFileSync(path.join(dir, name), Buffer.from(await r.arrayBuffer()));
    html = html.split(url).join('vendor/' + name); console.log('ok', name);
  }
  fs.writeFileSync(idx, html); console.log('Pronto: agora funciona offline.');
})().catch(e => { console.error(e); process.exit(1); });
