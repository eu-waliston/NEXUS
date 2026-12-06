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
import { build as buildCentralCity } from './world/districts/central-city.js';
import { build as buildExpandedWorld } from './world/districts/expanded-world.js';
import { build as buildDistrictsAndTransit } from './world/districts/districts-and-transit.js';
import { build as buildUnderworld } from './world/districts/underworld.js';
import { build as buildPlazaAndCrossings } from './world/districts/plaza-and-crossings.js';
import { build as buildAmbientLandscape } from './world/districts/ambient-landscape.js';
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

const VERSION = '6.4.0';

// Dados e serviços compartilhados com os adaptadores clássicos que ainda não foram migrados.
window.NEXUS_ASSETS = EMBEDDED_ASSETS;
window.NEXUS_DATA = {
  sideQuests: SIDE_QUESTS,
  centralNpcDialogues: CENTRAL_NPC_DIALOGUES,
  robotPalettes: ROBOT_PALETTES,
  kenneyPropPlacement: KENNEY_PROP_PLACEMENT,
};
window.NEXUS_CONFIG = { qualityProfiles: getQualityProfiles(window.devicePixelRatio || 1) };
window.NEXUS_STORAGE = createStorageAdapter();
window.NEXUS_EVENTS = createEventBus();

const worldBuilder = new WorldBuilder({ events: window.NEXUS_EVENTS });
const roadNetwork = new RoadNetwork({ events: window.NEXUS_EVENTS });
const vehicleRegistry = new VehicleRegistry({ events: window.NEXUS_EVENTS });
window.NEXUS_VEHICLE_REGISTRY = vehicleRegistry;
const loadLegacy = paths => worldBuilder.loadLegacy(paths);

const CORE = [
  'src/legacy/core/00-engine-and-core.js',
  'src/legacy/core/01-story-and-interactions.js',
];
const GAMEPLAY = [
  'src/legacy/systems/04-gameplay-systems.js',
  'src/legacy/systems/05-traffic-and-materials.js',
];
const ENTITIES = [
  'src/legacy/systems/10-vehicle-fleet.js',
  'src/legacy/entities/11-robot-characters.js',
];

const WORLD_STAGE_1 = [
  { name: 'kenney-props', path: 'src/legacy/world/02-kenney-props.js' },
  { name: 'central-city', build: buildCentralCity },
];
const WORLD_STAGE_2 = [
  { name: 'expanded-world', build: buildExpandedWorld },
  { name: 'districts-and-transit', build: buildDistrictsAndTransit },
  { name: 'underworld', build: buildUnderworld },
  { name: 'plaza-and-crossings', build: buildPlazaAndCrossings },
];
const WORLD_STAGE_3 = [
  { name: 'ambient-landscape', build: buildAmbientLandscape },
];

try {
  // Serviços que precisam existir antes da execução dos adapters clássicos.
  const rendererService = new Renderer({
    THREE: window.THREE,
    canvas: document.getElementById('c'),
    profiles: getQualityProfiles(window.devicePixelRatio || 1),
    windowRef: window,
    onUnavailable: () => {
      document.getElementById('boot-ov')?.classList.add('hide');
      document.getElementById('fail')?.classList.remove('hide');
    },
  });
  const audioManager = new AudioManager({
    THREE: window.THREE,
    windowRef: window,
    documentRef: document,
    onSave: () => window.__save?.(),
  });
  window.NEXUS_RENDERER_SERVICE = rendererService;
  window.NEXUS_AUDIO_MANAGER = audioManager;

  await loadLegacy(CORE);

  const coreRuntime = window.NEXUS_RUNTIME.core;
  const storyRuntime = window.NEXUS_RUNTIME.story;
  const interactions = new InteractionSystem({
    THREE: window.THREE,
    scene: coreRuntime.scene,
    player: coreRuntime.player,
    entries: coreRuntime.interactions,
    prompt: document.getElementById('prompt'),
    getActive: () => coreRuntime.started && !coreRuntime.paused && !coreRuntime.termOpen,
    events: window.NEXUS_EVENTS,
  });
  const camera = new CameraController({
    THREE: window.THREE,
    camera: coreRuntime.cam,
    player: coreRuntime.player,
    occluders: coreRuntime.occ,
    cameraPosition: coreRuntime.camPos,
    getYaw: () => coreRuntime.yaw,
    setYaw: value => { coreRuntime.yaw = value; },
    getPitch: () => coreRuntime.pitch,
    setPitch: value => { coreRuntime.pitch = value; },
    getIntro: () => storyRuntime.introT,
    setIntro: value => { storyRuntime.introT = value; },
  });
  const playerController = new PlayerController({
    player: coreRuntime.player,
    colliders: coreRuntime.colliders,
    keys: coreRuntime.keys,
    limbs: coreRuntime.limbs,
    getYaw: () => coreRuntime.yaw,
    state: coreRuntime.playerState,
    beep: (...args) => audioManager.beep(...args),
    getSpeed: () => window.__spd || 1,
  });
  coreRuntime.setControllers({ player: playerController, camera, interactions });

  const inputManager = new InputManager({
    windowRef: window,
    documentRef: document,
    canvas: document.getElementById('c'),
    keys: coreRuntime.keys,
    camera,
    interactions,
    getState: () => ({
      started: coreRuntime.started,
      paused: coreRuntime.paused,
      termOpen: coreRuntime.termOpen,
      infoMode: storyRuntime.infoMode,
    }),
    getSensitivity: () => coreRuntime.sens,
    actions: {
      start: () => coreRuntime.startGame(),
      pause: () => coreRuntime.pause(),
      resume: () => coreRuntime.resume(),
      closeTerm: () => coreRuntime.closeTerm(),
      closeInfo: () => storyRuntime.closeInfo(),
      openInfo: mode => storyRuntime.openInfo(mode),
    },
    events: window.NEXUS_EVENTS,
  });
  inputManager.install();
  window.NEXUS_INPUT_MANAGER = inputManager;
  window.NEXUS_CONTROLLERS = Object.freeze({ player: playerController, camera, interactions, renderer: rendererService, input: inputManager, audio: audioManager });

  const worldContext = createWorldContext({
    core: window.NEXUS_RUNTIME.core,
    story: window.NEXUS_RUNTIME.story,
    roadNetwork,
    vehicleRegistry,
    events: window.NEXUS_EVENTS,
    target: window,
  });
  window.NEXUS_WORLD_CONTEXT = worldContext;

  await worldBuilder.buildStage(WORLD_STAGE_1, worldContext);
  await loadLegacy(GAMEPLAY);
  await worldBuilder.buildStage(WORLD_STAGE_2, worldContext);

  // Os builders registram e descartam seus veículos no ciclo de vida do distrito.

  await loadLegacy(ENTITIES);
  await worldBuilder.buildStage(WORLD_STAGE_3, worldContext);

  const runtime = Object.create(coreRuntime);
  Object.defineProperties(runtime, {
    flags: { get: () => window.NEXUS_RUNTIME.story.flags },
    story: { value: window.NEXUS_RUNTIME.story },
  });

  const quests = new QuestSystem({
    definitions: SIDE_QUESTS,
    runtime,
    events: window.NEXUS_EVENTS,
  }).initialize();

  const npcs = new NPCManager({
    runtime,
    questSystem: quests,
    profiles: QUEST_NPCS,
    routes: PEDESTRIAN_ROUTES,
    events: window.NEXUS_EVENTS,
  }).install();

  const traffic = new TrafficSystem(window.NEXUS_TRAFFIC_RUNTIME, {
    events: window.NEXUS_EVENTS,
  });
  window.NEXUS_TRAFFIC_SYSTEM = traffic;

  const engine = new GameEngine(window.NEXUS_ENGINE_RUNTIME, {
    events: window.NEXUS_EVENTS,
  });

  window.NEXUS_WORLD_BUILDER = worldBuilder;
  window.NEXUS_ROAD_NETWORK = roadNetwork;
  window.NEXUS_MODULES = Object.freeze({ quests, npcs, traffic, engine, worldBuilder, roadNetwork, vehicleRegistry, playerController, camera, interactions, renderer: rendererService, input: inputManager, audio: audioManager });
  window.NEXUS_READY = true;
  engine.start();
  window.NEXUS_EVENTS.emit('game:ready', { version: VERSION });
  console.info(`[NEXUS] Arquitetura modular v${VERSION} carregada.`, {
    worldStages: worldBuilder.getBuiltStages(),
    world: worldBuilder.getStats(),
    roads: roadNetwork.getStats(),
    vehicles: vehicleRegistry.getStats(),
    traffic: traffic.getStats(),
    npcs: npcs.getStats(),
  });
} catch (error) {
  console.error('[NEXUS] Falha durante a inicialização modular:', error);
  const boot = document.getElementById('boot');
  if (boot) boot.textContent = 'Falha ao carregar um módulo do jogo.\n' + error.message;
  const overlay = document.getElementById('boot-ov');
  if (overlay) overlay.classList.remove('hide');
  const go = document.getElementById('go');
  if (go) go.classList.add('hide');
}
