const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const root = path.resolve(__dirname, '..');
const publicDir = path.join(root, 'public');
const srcDir = path.join(publicDir, 'src');
const htmlPath = path.join(publicDir, 'index.html');
const errors = [];

function walk(dir) {
  if (!fs.existsSync(dir)) return [];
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
  'public/index.html', 'public/src/main.js', 'public/vendor/three.min.js',
  'public/src/core/core-runtime.js', 'public/src/core/world-context.js', 'public/src/core/event-bus.js',
  'public/src/engine/game-engine.js', 'public/src/engine/renderer.js', 'public/src/engine/camera-controller.js',
  'public/src/engine/lighting-manager.js', 'public/src/world/environment-builder.js',
  'public/src/entities/initial-entities-builder.js', 'public/src/ui/narrative-ui.js',
  'public/src/entities/player/player-controller.js', 'public/src/entities/robots/robot-rig-factory.js',
  'public/src/entities/vehicles/vehicle-registry.js', 'public/src/entities/vehicles/vehicle-asset-loader.js',
  'public/src/assets/runtime/asset-registry.js', 'public/src/core/input-manager.js',
  'public/src/systems/audio/audio-manager.js', 'public/src/systems/interaction/interaction-system.js',
  'public/src/systems/gameplay/gameplay-runtime.js', 'public/src/world/world-builder.js',
  'public/src/world/road-network.js', 'public/src/systems/quests/quest-system.js',
  'public/src/systems/npc/npc-manager.js', 'public/src/systems/traffic/traffic-system.js',
  'public/src/systems/traffic/traffic-presentation.js',
  'public/src/systems/lifecycle/resource-manager.js',
  'public/src/systems/lifecycle/object-pool.js',
  'public/src/systems/lifecycle/district-streamer.js', 'public/src/ui/boot-controller.js',
  'public/src/systems/performance/performance-monitor.js',
];
requiredFiles.forEach(requireFile);

const districts = [
  'kenney-props', 'central-city', 'expanded-world', 'districts-and-transit',
  'underworld-foundation', 'underworld', 'plaza-and-crossings', 'ambient-landscape',
];
for (const district of districts) {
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
if (!html.includes('<script type="module" src="src/main.js"></script>')) errors.push('index.html não aponta para src/main.js.');
if (!html.includes('id="go"') || !html.includes('disabled aria-busy="true"')) errors.push('O botão de boot deve iniciar bloqueado até a engine estar pronta.');
if (/<script\b(?![^>]*\bsrc=)[^>]*>[\s\S]*?<\/script>/i.test(html)) errors.push('index.html contém JavaScript inline.');
if (!html.includes('href="src/styles/main.css"')) errors.push('Folha de estilos externa não está ligada ao HTML.');

const main = fs.readFileSync(path.join(srcDir, 'main.js'), 'utf8');
const expectedImports = [
  'createCoreRuntime', 'createGameplayRuntime', 'AssetRegistry', 'RobotRigFactory', 'VehicleAssetLoader',
  'QuestSystem', 'NPCManager', 'TrafficSystem', 'WorldBuilder', 'RoadNetwork', 'VehicleRegistry',
  'GameEngine', 'Renderer', 'CameraController', 'PlayerController', 'InputManager', 'AudioManager',
  'InteractionSystem', 'BootController', 'ResourceManager', 'DistrictStreamer', 'PerformanceMonitor', 'buildKenneyProps', 'buildCentralCity', 'buildExpandedWorld',
  'buildDistrictsAndTransit', 'buildUnderworldFoundation', 'buildUnderworld', 'buildPlazaAndCrossings', 'buildAmbientLandscape',
];
for (const name of expectedImports) if (!main.includes(name)) errors.push(`${name} não está conectado ao bootstrap.`);
if (/loadLegacy|legacy-loader|src\/legacy/.test(main)) errors.push('O bootstrap ainda referencia o carregador/adaptadores legados.');
if (!main.includes('new ResourceManager') || !main.includes('new DistrictStreamer') || !main.includes('new PerformanceMonitor')) errors.push('ResourceManager, DistrictStreamer e PerformanceMonitor precisam estar conectados ao bootstrap.');
if (!main.includes('windowRef.performance?.now?.()')) errors.push('PerformanceMonitor precisa usar a referência de performance injetada pelo bootstrap.');
if (!/bootButton\.classList\.remove\('hide'\)/.test(main) || !/dataset\.nexusReady = 'true'/.test(main)) errors.push('main.js deve revelar e habilitar o botão somente após a engine ficar pronta.')
const vehicleRegistrySource = fs.readFileSync(path.join(srcDir, 'entities/vehicles/vehicle-registry.js'), 'utf8');
if (!vehicleRegistrySource.includes('new ObjectPool') || !vehicleRegistrySource.includes('acquireRecord')) errors.push('VehicleRegistry precisa usar ObjectPool para registros de veículos.');
const vehicleLoaderSource = fs.readFileSync(path.join(srcDir, 'entities/vehicles/vehicle-asset-loader.js'), 'utf8');
if (!vehicleLoaderSource.includes('this.generations')) errors.push('VehicleAssetLoader precisa invalidar carregamentos de veículos reciclados.');
for (const districtFile of ['central-city.js', 'districts-and-transit.js']) {
  const source = fs.readFileSync(path.join(srcDir, 'world/districts', districtFile), 'utf8');
  if (!source.includes('vehicleRegistry.acquireRecord')) errors.push(`${districtFile} ainda não adquire registros pelo pool de veículos.`);
}
if (/(?:window|windowRef|globalThis)\.(?:__\w+|NEXUS_[A-Z0-9_]+)/.test(main)) errors.push('O bootstrap ainda publica callbacks/serviços em propriedades globais customizadas.');
if (/new Proxy\s*\(/.test(fs.readFileSync(path.join(srcDir, 'core/world-context.js'), 'utf8'))) errors.push('WorldContext não deve usar Proxy.');
const worldContextSource = fs.readFileSync(path.join(srcDir, 'core/world-context.js'), 'utf8');
if (/\bwindowRef\b/.test(worldContextSource)) errors.push('WorldContext não deve expor a janela global; injete capacidades específicas.');
const coreRuntimeSource = fs.readFileSync(path.join(srcDir, 'core/core-runtime.js'), 'utf8');
if (/\$\('go'\)\?\.classList\.remove\('hide'\)/.test(coreRuntimeSource)) errors.push('CoreRuntime não deve expor o botão de boot antes de main.js confirmar a prontidão.');
for (const symbol of ['createLightingManager', 'createEnvironmentBuilder', 'buildInitialEntities', 'createNarrativeUI']) {
  if (!coreRuntimeSource.includes(symbol)) errors.push(`CoreRuntime não delega ${symbol}.`);
}
if (/new THREE\.(?:BoxGeometry|PlaneGeometry|CylinderGeometry|HemisphereLight|DirectionalLight)/.test(coreRuntimeSource)) {
  errors.push('CoreRuntime ainda instancia geometria/iluminação diretamente.');
}
const robotRigSource = fs.readFileSync(path.join(srcDir, 'entities/robots/robot-rig-factory.js'), 'utf8');
if (!robotRigSource.includes('this.registry.loadOptionalURL')) errors.push('RobotRigFactory deve carregar o modelo customizado pelo AssetRegistry.');
if (/new this\.THREE\.GLTFLoader/.test(robotRigSource)) errors.push('RobotRigFactory não deve instanciar GLTFLoader diretamente.');

for (const file of sourceFiles) {
  const source = fs.readFileSync(file, 'utf8');
  const imports = [...source.matchAll(/(?:from\s*|import\s*)['"](\.\.?\/[^'"]+)['"]/g)].map(match => match[1]);
  for (const specifier of imports) {
    const resolved = path.resolve(path.dirname(file), specifier);
    if (!fs.existsSync(resolved)) errors.push(`Import não resolvido em ${path.relative(root, file)}: ${specifier}`);
  }
  if (/(?:window|windowRef|globalThis)\.(?:__\w+|NEXUS_[A-Z0-9_]+)/.test(source)) errors.push(`Callback global customizado encontrado em ${path.relative(root, file)}.`);
  if (/\bglobalThis\b/.test(source)) errors.push(`Dependência implícita de globalThis encontrada em ${path.relative(root, file)}; injete a capacidade necessária.`);
}


const streamerSource = fs.readFileSync(path.join(srcDir, 'systems/lifecycle/district-streamer.js'), 'utf8');
if (!streamerSource.includes('prime({') || !streamerSource.includes('stream:district-loaded') || !streamerSource.includes('stream:district-unloaded')) errors.push('DistrictStreamer precisa fazer preload da região inicial e emitir eventos de load/unload.');
const npcManagerSource = fs.readFileSync(path.join(srcDir, 'systems/npc/npc-manager.js'), 'utf8');
if (!npcManagerSource.includes('activeRadius') || !npcManagerSource.includes('unloadRadius') || !npcManagerSource.includes('pendingStatic')) errors.push('NPCManager precisa fazer streaming por distância dos NPCs e walkers.');
const expandedWorldSource = fs.readFileSync(path.join(srcDir, 'world/districts/expanded-world.js'), 'utf8');
if (expandedWorldSource.includes('const CX=400')) errors.push('A fundação do Submundo ainda está dentro de expanded-world; deve ser carregada sob demanda.');
if (!main.includes("'underworld-foundation', 'underworld'")) errors.push('O streaming do Submundo precisa carregar sua fundação e o overlay em conjunto.');
if (!main.includes('await districtStreamer.primeAsync') || !main.includes('yieldControl: yieldToBrowser')) errors.push('O boot precisa usar streaming cooperativo das regiões próximas.');
if (!main.includes('engine.start()') || !main.includes('deferInitialSpawn: true')) errors.push('A engine deve renderizar durante o boot e NPCs devem ter spawn inicial adiado.');
const worldBuilderSource = fs.readFileSync(path.join(srcDir, 'world/world-builder.js'), 'utf8');
if (!worldBuilderSource.includes('await yieldControl({ index, total: entries.length, name: entry.name })')) errors.push('WorldBuilder precisa ceder o controle entre builders quando yieldControl for fornecido.');
const coreRuntimeFrameSource = fs.readFileSync(path.join(srcDir, 'core/core-runtime.js'), 'utf8');
if (!coreRuntimeFrameSource.includes('minimumFrameMs') || !coreRuntimeFrameSource.includes('menuCameraInitialized')) errors.push('CoreRuntime precisa limitar frame pacing no menu e evitar Raycaster repetido da câmera estática.');
const underworldFoundationSource = fs.readFileSync(path.join(srcDir, 'world/districts/underworld-foundation.js'), 'utf8');
if (!underworldFoundationSource.includes('isInsideSubworld=position=>position.x>300&&position.x<500&&Math.abs(position.z)<100')) errors.push('A fundação do Submundo precisa delimitar a área ambiental por X/Z para restaurar o clima ao sair da região.');


// Validate external image URIs referenced inside embedded GLB assets (Kenney Retro Urban Kit).
const kenneyUrbanSource = fs.readFileSync(path.join(srcDir, 'assets/kenney-urban-kit.js'), 'utf8');
const embeddedGlbs = [...kenneyUrbanSource.matchAll(/"([^\"]+)"\s*:\s*"([A-Za-z0-9+/=]+)"/g)];
const textureUris = new Set();
for (const [, assetName, base64] of embeddedGlbs) {
  try {
    const bytes = Buffer.from(base64, 'base64');
    if (bytes.toString('ascii', 0, 4) !== 'glTF' || bytes.length < 20) continue;
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let offset = 12;
    while (offset + 8 <= bytes.length) {
      const length = view.getUint32(offset, true);
      const type = view.getUint32(offset + 4, true);
      offset += 8;
      if (offset + length > bytes.length) break;
      if (type === 0x4e4f534a) {
        const json = JSON.parse(bytes.toString('utf8', offset, offset + length).replace(/\0+$/, ''));
        for (const image of json.images || []) {
          if (image.uri && !/^(?:data:|https?:)/i.test(image.uri)) textureUris.add(image.uri);
        }
        break;
      }
      offset += length;
    }
  } catch (error) {
    errors.push(`GLB embarcado inválido em KA.${assetName}: ${error.message}`);
  }
}
for (const uri of textureUris) {
  const texturePath = path.resolve(publicDir, uri);
  if (!texturePath.startsWith(publicDir + path.sep)) errors.push(`URI de textura fora de public/: ${uri}`);
  else if (!fs.existsSync(texturePath)) errors.push(`Textura referenciada por GLB ausente: public/${uri}`);
}
if (textureUris.size === 0) errors.push('Nenhuma textura externa foi identificada nos GLBs Kenney embarcados.');
const gameplaySource = fs.readFileSync(path.join(srcDir, 'systems/gameplay/gameplay-runtime.js'), 'utf8');
if (/\binter\.forEach\s*\(/.test(gameplaySource)) errors.push('GameplayRuntime ainda referencia o identificador indefinido "inter"; use core.interactions injetado.');
if (!/interactions\.forEach\s*\(/.test(gameplaySource)) errors.push('Minimapa precisa desenhar os pontos a partir de interactions injetado.');

const version = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')).version;
if (version !== '6.7.4') errors.push(`Versão esperada 6.7.4; recebida ${version}.`);
if (fs.existsSync(path.join(srcDir, 'legacy')) || fs.existsSync(path.join(srcDir, 'core/legacy-loader.js'))) {
  errors.push('A camada legacy ainda está dentro de public/src.');
}

if (errors.length) {
  console.error('[NEXUS CHECK] Falhas encontradas:');
  for (const error of errors) console.error(`\n- ${error}`);
  process.exit(1);
}
console.log(`[NEXUS CHECK] OK — ${sourceFiles.length} arquivos JS verificados, ${districts.length} builders nativos, zero adaptadores ativos e zero callbacks globais customizados.`);
