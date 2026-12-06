import { EMBEDDED_ASSETS } from './data/embedded-assets.js';
import { SIDE_QUESTS } from './data/side-quests.js';
import { CENTRAL_NPC_DIALOGUES, ROBOT_PALETTES } from './data/npc-config.js';
import { KENNEY_PROP_PLACEMENT } from './data/prop-placement.js';
import { QUEST_NPCS, PEDESTRIAN_ROUTES } from './data/npc-population.js';
import { getQualityProfiles } from './config/quality.js';
import { createStorageAdapter } from './systems/persistence/storage.js';
import { createEventBus } from './core/event-bus.js';
import { createWorldContext } from './core/world-context.js';
import { WorldBuilder } from './world/world-builder.js';
import { RoadNetwork } from './world/road-network.js';
import { VehicleRegistry } from './entities/vehicles/vehicle-registry.js';
import { AssetRegistry } from './assets/runtime/asset-registry.js';
import { ResourceManager } from './systems/lifecycle/resource-manager.js';
import { DistrictStreamer } from './systems/lifecycle/district-streamer.js';
import { PerformanceMonitor } from './systems/performance/performance-monitor.js';
import { RobotRigFactory } from './entities/robots/robot-rig-factory.js';
import { VehicleAssetLoader } from './entities/vehicles/vehicle-asset-loader.js';
import { createCoreRuntime } from './core/core-runtime.js';
import { createGameplayRuntime } from './systems/gameplay/gameplay-runtime.js';
import { TrafficPresentation } from './systems/traffic/traffic-presentation.js';
import { QuestSystem } from './systems/quests/quest-system.js';
import { NPCManager } from './systems/npc/npc-manager.js';
import { TrafficSystem } from './systems/traffic/traffic-system.js';
import { GameEngine } from './engine/game-engine.js';
import { Renderer } from './engine/renderer.js';
import { CameraController } from './engine/camera-controller.js';
import { PlayerController } from './entities/player/player-controller.js';
import { InputManager } from './core/input-manager.js';
import { AudioManager } from './systems/audio/audio-manager.js';
import { InteractionSystem } from './systems/interaction/interaction-system.js';
import { BootController } from './ui/boot-controller.js';
import { build as buildKenneyProps } from './world/districts/kenney-props.js';
import { build as buildCentralCity } from './world/districts/central-city.js';
import { build as buildExpandedWorld } from './world/districts/expanded-world.js';
import { build as buildDistrictsAndTransit } from './world/districts/districts-and-transit.js';
import { build as buildUnderworld } from './world/districts/underworld.js';
import { build as buildUnderworldFoundation } from './world/districts/underworld-foundation.js';
import { build as buildPlazaAndCrossings } from './world/districts/plaza-and-crossings.js';
import { build as buildAmbientLandscape } from './world/districts/ambient-landscape.js';

const VERSION = '6.7.4';
const windowRef = window;
const documentRef = document;
const THREE = windowRef.THREE;
const $ = id => documentRef.getElementById(id);
const yieldToBrowser = () => new Promise(resolve => {
  if (typeof windowRef.requestAnimationFrame === 'function') windowRef.requestAnimationFrame(() => resolve());
  else windowRef.setTimeout(resolve, 0);
});

if (!THREE) throw new Error('Three.js não foi carregado antes de src/main.js.');

const events = createEventBus();
const storage = createStorageAdapter(() => windowRef.localStorage);
const qualityProfiles = getQualityProfiles(windowRef.devicePixelRatio || 1);
const worldBuilder = new WorldBuilder({ events });
const resourceManager = new ResourceManager({ events });
const roadNetwork = new RoadNetwork({ events });
const vehicleRegistry = new VehicleRegistry({ events });

// District builders are registered up front; DistrictStreamer decides when they are instantiated.
worldBuilder.registerModule('kenney-props', buildKenneyProps);
worldBuilder.registerModule('central-city', buildCentralCity);
worldBuilder.registerModule('plaza-and-crossings', buildPlazaAndCrossings);
worldBuilder.registerModule('underworld-foundation', buildUnderworldFoundation);
worldBuilder.registerModule('underworld', buildUnderworld);
const assetRegistry = new AssetRegistry({
  THREE,
  embedded: EMBEDDED_ASSETS,
  fetchRef: windowRef.fetch?.bind(windowRef),
  resourceManager,
});

let gameplay = null;
let disposed = false;
let npcManager = null;
let trafficSystem = null;
let vehicleAssetLoader = null;
let robotRigFactory = null;
let trafficPresentation = null;
let questSystem = null;
let worldContext = null;
let coreBundle = null;
let rendererService = null;
let audioManager = null;
let interactions = null;
let camera = null;
let playerController = null;
let inputManager = null;
let engine = null;
let districtStreamer = null;
let performanceMonitor = null;
let bootController = null;

function showBootFailure(error) {
  console.error('[NEXUS] Falha durante a inicialização:', error);
  const boot = $('boot');
  if (boot) boot.textContent = `Falha ao carregar NEXUS v${VERSION}.\n${error?.message || error}`;
  $('boot-ov')?.classList.remove('hide');
  $('go')?.classList.add('hide');
  $('fail')?.classList.toggle('hide', Boolean(rendererService?.renderer));
}

function dispose() {
  if (disposed) return false;
  disposed = true;
  bootController?.dispose();
  engine?.dispose();
  districtStreamer?.dispose();
  performanceMonitor?.dispose();
  inputManager?.dispose();
  npcManager?.dispose();
  questSystem?.dispose();
  worldBuilder.disposeAll();
  vehicleAssetLoader?.dispose();
  trafficPresentation?.dispose();
  robotRigFactory?.dispose();
  gameplay?.dispose?.();
  interactions?.dispose();
  playerController?.dispose();
  camera?.dispose();
  assetRegistry.dispose();
  coreBundle?.dispose();
  rendererService?.dispose();
  resourceManager.dispose();
  vehicleRegistry.clear();
  events.emit('game:disposed', { version: VERSION });
  events.clear();
  return true;
}

try {
  const bootButton = $('go');
  if (bootButton) { bootButton.disabled = true; bootButton.textContent = 'CARREGANDO CIDADE...'; }

  rendererService = new Renderer({
    THREE,
    canvas: $('c'),
    profiles: qualityProfiles,
    windowRef,
    onUnavailable: () => {
      $('boot-ov')?.classList.add('hide');
      $('fail')?.classList.remove('hide');
    },
  });

  let saveSettings = () => false;
  audioManager = new AudioManager({
    THREE,
    windowRef,
    documentRef,
    onSave: () => saveSettings(),
  });

  coreBundle = createCoreRuntime({
    THREE,
    assets: EMBEDDED_ASSETS,
    rendererService,
    audioManager,
    qualityProfiles,
    windowRef,
    documentRef,
    events,
    resourceManager,
  });
  const { core, story } = coreBundle;

  bootController = new BootController({
    documentRef,
    start: () => core.startGame(),
    isReady: () => documentRef.documentElement.dataset.nexusReady === 'true',
    isStarted: () => core.started,
    events,
    onError: showBootFailure,
  }).install();

  interactions = new InteractionSystem({
    THREE,
    scene: core.scene,
    player: core.player,
    entries: core.interactions,
    prompt: $('prompt'),
    getActive: () => core.started && !core.paused && !core.termOpen,
    events,
  });

  camera = new CameraController({
    THREE,
    camera: core.cam,
    player: core.player,
    occluders: core.occ,
    cameraPosition: core.camPos,
    getYaw: () => core.yaw,
    setYaw: value => { core.yaw = value; },
    getPitch: () => core.pitch,
    setPitch: value => { core.pitch = value; },
    getIntro: () => story.introT,
    setIntro: value => { story.introT = value; },
  });

  playerController = new PlayerController({
    player: core.player,
    colliders: core.colliders,
    keys: core.keys,
    limbs: core.limbs,
    getYaw: () => core.yaw,
    state: core.playerState,
    beep: (...args) => core.beep(...args),
    getSpeed: () => core.speedMultiplier,
  });

  inputManager = new InputManager({
    windowRef,
    documentRef,
    canvas: $('c'),
    keys: core.keys,
    camera,
    interactions,
    getState: () => ({
      started: core.started,
      paused: core.paused,
      termOpen: core.termOpen,
      infoMode: story.infoMode,
    }),
    getSensitivity: () => core.sens,
    actions: {
      pause: () => core.pause(),
      resume: () => core.resume(),
      closeTerm: () => core.closeTerm(),
      closeInfo: () => story.closeInfo(),
      openInfo: mode => story.openInfo(mode),
    },
    events,
  });
  inputManager.install();
  core.setControllers({ player: playerController, camera, interactions });
  core.setInputManager(inputManager);

  // Start the lightweight boot-scene renderer before expensive world preparation.
  // The start button remains disabled until every required district is ready.
  engine = new GameEngine(coreBundle, {
    events,
    requestFrame: windowRef.requestAnimationFrame.bind(windowRef),
    cancelFrame: windowRef.cancelAnimationFrame.bind(windowRef),
  });
  if (!engine.start()) throw new Error('A engine não conseguiu iniciar o ciclo de renderização.');
  if (bootButton) bootButton.textContent = 'PREPARANDO PERSONAGEM...';
  await yieldToBrowser();

  robotRigFactory = new RobotRigFactory({
    THREE,
    assets: EMBEDDED_ASSETS,
    assetRegistry,
    core,
    palettes: ROBOT_PALETTES,
    resourceManager,
    resolveAssetURL: path => new URL(path, documentRef.baseURI).href,
    events,
    maxPooledNPCsPerVariant: 2,
    yieldControl: yieldToBrowser,
  });
  await robotRigFactory.initialize();
  core.setRobotRig(robotRigFactory);

  // Kira usa o mesmo rig/scale/animações do protagonista; não há personagem procedural paralelo.
  const kira = robotRigFactory.createNPC(17, 'Idle_Neutral', -22, -12, 0);
  story.replaceNPC(kira.root);
  core.registerUpdate((_time, dt) => kira.mx?.update(dt));

  trafficPresentation = new TrafficPresentation({
    THREE,
    renderer: rendererService.renderer,
    scene: core.scene,
    assets: EMBEDDED_ASSETS,
    ground: core.ground,
    beep: (...args) => core.beep(...args),
    player: core.player,
    colliders: core.colliders,
    resourceManager,
  });

  const npcInstances = [];
  const trafficRuntime = {
    cars: [],
    fly: [],
    routes: {},
    player: core.player,
    colliders: core.colliders,
    npcInstances,
    beep: (...args) => core.beep(...args),
  };

  if (bootButton) bootButton.textContent = 'PREPARANDO SISTEMAS DE JOGO...';
  await yieldToBrowser();

  // Gameplay inicializa save/settings antes das missões e dos distritos que dependem do comércio.
  gameplay = createGameplayRuntime({
    core,
    storage,
    inputManager,
    windowRef,
    documentRef,
    THREE,
    rendererService,
    audioManager,
    assets: EMBEDDED_ASSETS,
    assetRegistry,
  });
  saveSettings = gameplay.saveSettings;

  worldContext = createWorldContext({
    core,
    story,
    events,
    roadNetwork,
    vehicleRegistry,
    assets: EMBEDDED_ASSETS,
    data: {
      sideQuests: SIDE_QUESTS,
      centralNpcDialogues: CENTRAL_NPC_DIALOGUES,
      robotPalettes: ROBOT_PALETTES,
      kenneyPropPlacement: KENNEY_PROP_PLACEMENT,
    },
    robots: robotRigFactory,
    trafficPresentation,
    trafficRuntime,
    gameplay,
    npcInstances,
    assetRegistry,
    storage,
    rendererService,
    audioManager,
    documentRef,
    ImageCtor: windowRef.Image,
    setTimeoutRef: windowRef.setTimeout.bind(windowRef),
    clearTimeoutRef: windowRef.clearTimeout.bind(windowRef),
    now: () => windowRef.performance?.now?.() ?? Date.now(),
    resourceManager,
  });

  questSystem = new QuestSystem({
    definitions: SIDE_QUESTS,
    runtime: core,
    events,
  }).initialize();
  worldContext.questSystem = questSystem;

  // Keep the road/world backbone persistent; localized detail builders are streamed below.
  if (bootButton) bootButton.textContent = 'CONSTRUINDO CIDADE...';
  await worldBuilder.buildStage([
    { name: 'expanded-world', build: buildExpandedWorld },
    { name: 'districts-and-transit', build: buildDistrictsAndTransit },
    { name: 'ambient-landscape', build: buildAmbientLandscape },
  ], worldContext, {
    yieldControl: yieldToBrowser,
    onProgress: ({ index, total, name }) => {
      if (bootButton) bootButton.textContent = `CONSTRUINDO CIDADE ${index}/${total}...`;
      console.info(`[NEXUS] Boot world stage ${index}/${total}: ${name}`);
    },
  });

  const npcRuntime = {
    get state() { return core.state; },
    get player() { return core.player; },
    get isPaused() { return core.paused; },
    get isTermOpen() { return core.termOpen; },
    npcInstances,
    registerUpdate: callback => core.registerUpdate(callback),
    addCollider: (...args) => core.addCollider(...args),
    removeCollider: collider => core.removeCollider(collider),
    addInteraction: (...args) => core.addInteraction(...args),
    removeInteraction: entry => core.removeInteraction(entry),
    toast: (...args) => core.toast(...args),
    beep: (...args) => core.beep(...args),
    canMove: (...args) => worldContext.canNPCMove(...args),
  };
  npcManager = new NPCManager({
    runtime: npcRuntime,
    robotFactory: robotRigFactory,
    questSystem,
    profiles: QUEST_NPCS,
    routes: PEDESTRIAN_ROUTES,
    events,
    activeRadius: 165,
    unloadRadius: 225,
    streamInterval: 0.75,
    maxSpawnsPerUpdate: 4,
    deferInitialSpawn: true,
  }).install();

  trafficSystem = new TrafficSystem(trafficRuntime, { events });
  core.registerUpdate((time, dt) => {
    if (!core.started || core.paused || core.termOpen) return;
    trafficSystem.update(time, dt);
  });
  trafficPresentation.applySurfaceTextures();

  vehicleAssetLoader = new VehicleAssetLoader({
    THREE,
    registry: vehicleRegistry,
    assetRegistry,
    resourceManager,
    events,
  });
  // O carregamento externo não bloqueia o boot; as raízes ficam ocultas até receberem GLB real.
  vehicleAssetLoader.load().catch(error => {
    console.warn('[NEXUS] Alguns veículos externos não puderam ser carregados:', error);
    events.emit('vehicles:load-failed', { error });
  });

  // Hysteresis keeps the player's current district loaded and streams distant detail regions.
  districtStreamer = new DistrictStreamer({
    worldBuilder,
    context: worldContext,
    player: core.player,
    events,
    checkInterval: 0.8,
    maxBuildsPerTick: 1,
    regions: [
      { name: 'central-city', builders: ['central-city'], center: { x: 0, z: 0 }, loadRadius: 165, unloadRadius: 225 },
      { name: 'kenney-props', builders: ['kenney-props'], center: { x: 0, z: 0 }, loadRadius: 145, unloadRadius: 205 },
      { name: 'plaza-and-crossings', builders: ['plaza-and-crossings'], center: { x: 0, z: 0 }, loadRadius: 170, unloadRadius: 230 },
      { name: 'underworld', builders: ['underworld-foundation', 'underworld'], center: { x: 400, z: 0 }, loadRadius: 210, unloadRadius: 270 },
    ],
  });
  if (bootButton) bootButton.textContent = 'FINALIZANDO CIDADE...';
  await districtStreamer.primeAsync({
    yieldControl: yieldToBrowser,
    onProgress: ({ processed, total, region }) => {
      if (bootButton) bootButton.textContent = `CARREGANDO ${region.toUpperCase()} (${processed}/${total})...`;
    },
  });
  districtStreamer.install(core.registerUpdate.bind(core));

  performanceMonitor = new PerformanceMonitor({
    renderer: rendererService.renderer,
    resourceManager,
    assetRegistry,
    vehicleRegistry,
    npcManager,
    districtStreamer,
    events,
    now: () => windowRef.performance?.now?.() ?? Date.now(),
    memoryRef: windowRef.performance,
    sampleInterval: 1,
  });
  core.registerUpdate((_time, dt) => performanceMonitor.update(dt));

  documentRef.documentElement.dataset.nexusReady = 'true';
  if (bootButton) {
    bootButton.disabled = false;
    bootButton.classList.remove('hide');
    bootButton.textContent = 'ENTRAR NA CIDADE';
    bootButton.setAttribute('aria-label', 'Entrar na cidade');
    bootButton.setAttribute('aria-busy', 'false');
  }
  events.emit('game:ready', { version: VERSION });

  console.info(`[NEXUS] Arquitetura modular v${VERSION} carregada.`, {
    worldStages: worldBuilder.getBuiltStages(),
    world: worldBuilder.getStats(),
    roads: roadNetwork.getStats(),
    vehicles: vehicleRegistry.getStats(),
    traffic: trafficSystem.getStats(),
    npcs: npcManager.getStats(),
    robots: robotRigFactory.getStats(),
    assets: assetRegistry.getStats(),
    resources: resourceManager.getStats(),
    streaming: districtStreamer.getStats(),
    performance: performanceMonitor.getSnapshot(),
  });

  windowRef.addEventListener('pagehide', dispose, { once: true });
} catch (error) {
  showBootFailure(error);
  dispose();
}
