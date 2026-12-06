const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const root = path.resolve(__dirname, '..');
const publicDir = path.join(root, 'public');
const srcDir = path.join(publicDir, 'src');
const htmlPath = path.join(publicDir, 'index.html');
const errors = [];

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const target = path.join(dir, entry.name);
    return entry.isDirectory() ? walk(target) : [target];
  });
}
function checkJavaScript(file) {
  const result = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
  if (result.status !== 0) errors.push(`${path.relative(root, file)}\n${result.stderr || result.stdout}`);
}
function requireFile(relativePath) {
  const target = path.join(root, relativePath);
  if (!fs.existsSync(target)) errors.push(`Arquivo obrigatório ausente: ${relativePath}`);
  return target;
}

const requiredFiles = [
  'public/index.html',
  'public/src/main.js',
  'public/vendor/three.min.js',
  'public/src/core/world-context.js',
  'public/src/engine/game-engine.js',
  'public/src/engine/renderer.js',
  'public/src/engine/camera-controller.js',
  'public/src/entities/player/player-controller.js',
  'public/src/core/input-manager.js',
  'public/src/systems/audio/audio-manager.js',
  'public/src/systems/interaction/interaction-system.js',
  'public/src/world/world-builder.js',
  'public/src/world/road-network.js',
  'public/src/entities/vehicles/vehicle-registry.js',
  'public/src/systems/quests/quest-system.js',
  'public/src/systems/npc/npc-manager.js',
  'public/src/systems/traffic/traffic-system.js',
];
requiredFiles.forEach(requireFile);

const nativeDistricts = [
  'central-city',
  'expanded-world',
  'districts-and-transit',
  'underworld',
  'plaza-and-crossings',
  'ambient-landscape',
];
for (const district of nativeDistricts) {
  const relative = `public/src/world/districts/${district}.js`;
  const file = requireFile(relative);
  if (fs.existsSync(file) && !fs.readFileSync(file, 'utf8').includes('export function build(context)')) {
    errors.push(`${relative} não exporta build(context).`);
  }
}

const sourceFiles = walk(srcDir).filter(file => file.endsWith('.js'));
sourceFiles.forEach(checkJavaScript);
checkJavaScript(path.join(root, 'server.js'));

const html = fs.readFileSync(htmlPath, 'utf8');
if (!html.includes('<script type="module" src="src/main.js"></script>')) {
  errors.push('index.html não aponta para src/main.js como ponto de entrada.');
}
if (/<script\b(?![^>]*\bsrc=)[^>]*>[\s\S]*?<\/script>/i.test(html)) {
  errors.push('index.html ainda contém JavaScript inline.');
}
if (!html.includes('href="src/styles/main.css"')) errors.push('Folha de estilos externa não está ligada ao HTML.');

const mainPath = path.join(srcDir, 'main.js');
const main = fs.readFileSync(mainPath, 'utf8');
const legacyPaths = [...main.matchAll(/'((?:src\/legacy)\/[^']+\.js)'/g)].map(match => match[1]);
const uniqueLegacyPaths = [...new Set(legacyPaths)];
if (legacyPaths.length !== 7) errors.push(`Esperados 7 adaptadores de compatibilidade no bootstrap; encontrados ${legacyPaths.length}.`);
if (uniqueLegacyPaths.length !== legacyPaths.length) errors.push('Há caminhos legados duplicados no bootstrap.');
for (const relativePath of uniqueLegacyPaths) {
  if (!fs.existsSync(path.join(publicDir, relativePath))) errors.push(`Módulo listado no bootstrap não encontrado: ${relativePath}`);
}
for (const oldDistrict of ['03-central-city.js', '06-expanded-world.js', '07-districts-and-transit.js', '08-underworld.js', '09-plaza-and-crossings.js', '13-ambient-landscape.js']) {
  if (main.includes(oldDistrict)) errors.push(`O distrito ${oldDistrict} ainda está listado no bootstrap legado.`);
}

for (const file of sourceFiles) {
  const source = fs.readFileSync(file, 'utf8');
  const imports = [...source.matchAll(/(?:from\s*|import\s*)['"](\.\.?\/[^'"]+)['"]/g)].map(match => match[1]);
  for (const specifier of imports) {
    const resolved = path.resolve(path.dirname(file), specifier);
    if (!fs.existsSync(resolved)) errors.push(`Import não resolvido em ${path.relative(root, file)}: ${specifier}`);
  }
}

const migratedModules = [
  ['QuestSystem', 'public/src/systems/quests/quest-system.js'],
  ['NPCManager', 'public/src/systems/npc/npc-manager.js'],
  ['TrafficSystem', 'public/src/systems/traffic/traffic-system.js'],
  ['WorldBuilder', 'public/src/world/world-builder.js'],
  ['GameEngine', 'public/src/engine/game-engine.js'],
  ['RoadNetwork', 'public/src/world/road-network.js'],
  ['VehicleRegistry', 'public/src/entities/vehicles/vehicle-registry.js'],
  ['Renderer', 'public/src/engine/renderer.js'],
  ['CameraController', 'public/src/engine/camera-controller.js'],
  ['PlayerController', 'public/src/entities/player/player-controller.js'],
  ['InputManager', 'public/src/core/input-manager.js'],
  ['AudioManager', 'public/src/systems/audio/audio-manager.js'],
  ['InteractionSystem', 'public/src/systems/interaction/interaction-system.js'],
];
for (const [className, relativePath] of migratedModules) {
  const source = fs.readFileSync(path.join(root, relativePath), 'utf8');
  if (!source.includes(`class ${className}`) && !source.includes(`class ${className} `)) {
    errors.push(`${className} não encontrado em ${relativePath}.`);
  }
  if (!main.includes(`import { ${className} }`)) errors.push(`${className} não está conectado ao bootstrap.`);
}
if (!main.includes('const inputManager = new InputManager(') || !main.includes('inputManager.install();') || !main.includes('window.NEXUS_INPUT_MANAGER = inputManager;')) {
  errors.push('InputManager deve preservar a instância após install() e expô-la ao loop/bootstrap.');
}
if (!main.includes('window.NEXUS_MODULES = Object.freeze({') || !main.includes('input: inputManager') || !main.includes('audio: audioManager') || !main.includes('interactions')) {
  errors.push('Os controllers e services devem ser publicados em NEXUS_MODULES.');
}
const legacyCore = fs.readFileSync(path.join(srcDir, 'legacy/core/00-engine-and-core.js'), 'utf8');
if (!legacyCore.includes('focus=interactionSystem?.getFocused?.()||null;')) {
  errors.push('O foco do InteractionSystem não está sincronizado com o rig legado do jogador.');
}
if (!main.includes('createWorldContext')) errors.push('WorldContext não está conectado ao bootstrap.');
if (!main.includes('build: buildCentralCity') || !main.includes('build: buildDistrictsAndTransit')) {
  errors.push('Builders nativos de distrito não estão registrados via build(context).');
}

const legacyFiles = walk(path.join(srcDir, 'legacy')).filter(file => file.endsWith('.js'));
for (const file of legacyFiles) {
  const source = fs.readFileSync(file, 'utf8');
  if (/requestAnimationFrame\s*\(\s*loop\s*\)/.test(source)) {
    errors.push(`${path.relative(root, file)} ainda tenta controlar o RAF; o ciclo pertence a GameEngine.`);
  }
}
if (legacyPaths.some(file => file.includes('12-missions-and-population.js'))) {
  errors.push('O antigo módulo monolítico de missões/população ainda está no bootstrap.');
}

const packageJson = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
if (packageJson.version !== '6.4.0') errors.push(`Versão do package.json deveria ser 6.4.0; atual: ${packageJson.version}.`);

if (errors.length) {
  console.error('[NEXUS CHECK] Falhas encontradas:');
  for (const error of errors) console.error(`\n- ${error}`);
  process.exit(1);
}
console.log(`[NEXUS CHECK] OK — ${sourceFiles.length} arquivos JS verificados, ${uniqueLegacyPaths.length} adaptadores ativos, ${nativeDistricts.length} distritos ES Modules, controllers de engine/input/áudio/interação integrados.`);
