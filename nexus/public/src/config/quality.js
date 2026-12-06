// Perfis de qualidade do renderer. A função recebe o DPR do dispositivo.
export function getQualityProfiles(devicePixelRatio = 1) {
  return [
    { pr: 0.6, rain: 1200, glow: false },
    { pr: 1, rain: 2800, glow: true },
    { pr: Math.min(devicePixelRatio || 1, 2), rain: 5000, glow: true },
  ];
}
