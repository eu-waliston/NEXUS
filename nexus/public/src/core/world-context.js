/** Explicit dependency container shared by world builders. No Proxy or window callbacks. */
export function createWorldContext({
  core, story, events = null, roadNetwork = null, vehicleRegistry = null,
  assets = {}, data = {}, robots = null, trafficPresentation = null,
  trafficRuntime = null, gameplay = null, questSystem = null,
  npcInstances = [], assetRegistry = null, storage = null, rendererService = null, audioManager = null,
  documentRef, ImageCtor = null, resourceManager = null,
  setTimeoutRef = (callback, delay) => setTimeout(callback, delay),
  clearTimeoutRef = timer => clearTimeout(timer),
  now = () => Date.now(),
} = {}) {
  if (!core || !story) throw new TypeError('WorldContext exige CoreRuntime e StoryRuntime.');
  if (!documentRef) throw new Error('WorldContext exige document.');

  let openShop = null;
  const context = {
    core, story, events, roadNetwork, vehicleRegistry, assets, data, robots,
    trafficPresentation, trafficRuntime: trafficRuntime || { cars: [], fly: [], npcInstances },
    gameplay, questSystem, npcInstances, assetRegistry, storage, rendererService, audioManager, resourceManager, document: documentRef, ImageCtor,
    setTimeoutRef, clearTimeoutRef, now,
    THREE: core.THREE, KX: assets.KX, KB: assets.KB, KC: assets.KC, KA: assets.KA,
    get openShop() { return openShop; },
    setOpenShop(handler) { openShop = typeof handler === 'function' ? handler : null; return openShop; },
    canNPCMove(x, z, radius = .38, y = 0) {
      return !(core.colliders || []).some(obstacle => !obstacle.off
        && (obstacle.h || 0) > .65 && (obstacle.y0 || 0) <= y + 1.2
        && x > obstacle.x0 - radius && x < obstacle.x1 + radius
        && z > obstacle.z0 - radius && z < obstacle.z1 + radius);
    },
    canMove(x, z, radius = .38, y = 0) { return this.canNPCMove(x, z, radius, y); },
    registerUpdate: callback => core.registerUpdate(callback),
    addNPC(npc) { if (npc && !npcInstances.includes(npc)) npcInstances.push(npc); return npc; },
    removeNPC(npc) { const index = npcInstances.indexOf(npc); if (index >= 0) npcInstances.splice(index, 1); },
  };

  const coreProperties = [
    'scene','player','state','S','C','renderer','cam','camPos','grid','glowTex','occ','interactions','colliders',
    'q','yaw','pitch','vy','grounded','faceA','keys','started','paused','termOpen','sens','$','add','addCol',
    'building','sign','signMesh','glow','plight','closeTerm','lock','pause','resume','startGame','cameraPosition',
    'limbs','playerState','introT','isPaused','isTermOpen','objectiveElement','audioManager','flyingCars','rain',
    'door','doorCollider','keycardMarker','terminal','terminalScreen','drone','environment','bloomEnabled','ground',
    'setQ','setSpeedMultiplier','setEnvironment','setExtraObjectivesProvider','setSaveHandler','addInteraction',
    'removeInteraction','addCollider','removeCollider','toast','beep','objective','save','resize','setControllers',
    'setInputManager','setRobotRig','setRendererComposer','setBindings','registerUpdate','frame',
  ];
  for (const key of coreProperties) {
    if (key in context) continue;
    Object.defineProperty(context, key, {
      enumerable: true, configurable: false,
      get: () => core[key],
      set: value => { try { core[key] = value; } catch { throw new TypeError(`CoreContext: ${key} é somente leitura.`); } },
    });
  }
  for (const key of ['flags','F','infoMode','openInfo','npc']) {
    Object.defineProperty(context, key, {
      enumerable: true, configurable: false,
      get: () => key === 'flags' || key === 'F' ? story.flags : story[key],
      set: value => { if (key === 'flags' || key === 'F') throw new TypeError('Story flags não podem ser substituídas.'); story[key] = value; },
    });
  }
  return context;
}
