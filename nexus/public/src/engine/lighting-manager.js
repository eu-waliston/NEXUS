/** LightingManager: centraliza iluminação global, variações climáticas e relâmpagos. */
export function createLightingManager({
  THREE,
  scene,
  environment,
  setTimeoutRef = (callback, delay) => setTimeout(callback, delay),
  clearTimeoutRef = id => clearTimeout(id),
  random = Math.random,
  onThunder = () => {},
} = {}) {
  if (!THREE || !scene || !environment) throw new TypeError('LightingManager requer THREE, scene e environment.');

  const hemisphere = new THREE.HemisphereLight(0x3a4a7a, 0x0a0e18, 0.55);
  const moon = new THREE.DirectionalLight(0x6f86c8, Number(environment.moonIntensity ?? 0.35));
  moon.position.set(-30, 60, 20);
  scene.add(hemisphere, moon);

  let flash = 0;
  let disposed = false;
  const timers = new Set();

  function update(_time, dt, stormMultiplier = environment.stormMultiplier || 1) {
    if (disposed) return;
    const delta = Math.max(0, Math.min(0.1, Number(dt) || 0));
    if (random() < delta * 0.04 * Math.max(0, Number(stormMultiplier) || 0)) {
      flash = 1;
      const timer = setTimeoutRef(() => {
        timers.delete(timer);
        if (!disposed) onThunder();
      }, 600 + random() * 900);
      timers.add(timer);
    }
    flash = Math.max(0, flash - delta * 3);
    moon.intensity = (Number(environment.moonIntensity) || 0.35) + flash * (1.5 + random());
  }

  function setNightIntensity(value) {
    environment.moonIntensity = Math.max(0, Number(value) || 0);
    if (!flash) moon.intensity = environment.moonIntensity;
  }

  function dispose() {
    if (disposed) return false;
    disposed = true;
    for (const timer of timers) clearTimeoutRef(timer);
    timers.clear();
    scene.remove(hemisphere, moon);
    return true;
  }

  return { hemisphere, moon, update, setNightIntensity, dispose };
}
