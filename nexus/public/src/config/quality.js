// Perfis de qualidade do renderer. O limite de DPR evita renderização excessiva em telas HiDPI.
export function getQualityProfiles(devicePixelRatio = 1) {
  const dpr = Math.max(1, Number(devicePixelRatio) || 1);
  return [
    { pr: 0.6, rain: 600, glow: false },
    { pr: 1, rain: 1800, glow: true },
    { pr: Math.min(dpr, 1.25), rain: 2800, glow: true },
  ];
}

/**
 * Escolhe um ponto de partida conservador. Dispositivos desconhecidos ficam na qualidade
 * média; qualidade alta automática exige um renderer que indique GPU dedicada/capaz.
 */
export function getRecommendedQuality({
  hardwareConcurrency = 8,
  deviceMemory = 0,
  pointerCoarse = false,
  gpuRenderer = '',
} = {}) {
  const cores = Math.max(1, Number(hardwareConcurrency) || 8);
  const memory = Math.max(0, Number(deviceMemory) || 0);
  const gpu = String(gpuRenderer || '').toLowerCase();

  if (pointerCoarse || cores <= 4 || (memory > 0 && memory <= 4)) return 0;
  if (/(swiftshader|llvmpipe|software rasterizer|intel[^\n]*(?:hd graphics|uhd graphics)|mesa[^\n]*intel)/i.test(gpu)) return 0;

  const capableGpu = /(nvidia[^\n]*(?:geforce|quadro|rtx|gtx)|(?:radeon rx|radeon pro)|apple m[1-9])/i.test(gpu);
  if (capableGpu && cores >= 6 && (!memory || memory >= 8)) return 2;
  return 1;
}
