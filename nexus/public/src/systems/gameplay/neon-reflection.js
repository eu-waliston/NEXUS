/** Builds a tiny static neon cubemap without rendering the 3D scene six extra times. */
export function createNeonReflectionTexture({ THREE, documentRef } = {}) {
  if (!THREE?.CubeTexture || !documentRef?.createElement) return null;

  const facesConfig = [
    { top: '#101a32', horizon: '#26385a', accent: '#00e5ff' },
    { top: '#0a1228', horizon: '#302044', accent: '#ff00a8' },
    { top: '#101a32', horizon: '#1c3150', accent: '#7ee9ff' },
    { top: '#080e20', horizon: '#38203b', accent: '#fcee0a' },
    { top: '#101a32', horizon: '#26385a', accent: '#00e5ff' },
    { top: '#080e20', horizon: '#302044', accent: '#ff00a8' },
  ];

  const faces = facesConfig.map(({ top, horizon, accent }, index) => {
    const canvas = documentRef.createElement('canvas');
    canvas.width = 32;
    canvas.height = 32;
    const context = canvas.getContext?.('2d');
    if (!context) return null;

    const gradient = context.createLinearGradient(0, 0, 0, 32);
    gradient.addColorStop(0, top);
    gradient.addColorStop(0.62, horizon);
    gradient.addColorStop(1, '#030711');
    context.fillStyle = gradient;
    context.fillRect(0, 0, 32, 32);

    context.fillStyle = accent;
    context.globalAlpha = 0.36;
    context.fillRect(0, 18 + (index % 3), 32, 1);
    context.globalAlpha = 0.18;
    context.fillRect(3, 23 + (index % 2), 26, 1);
    context.globalAlpha = 1;
    return canvas;
  });

  if (faces.some(face => !face)) return null;

  const texture = new THREE.CubeTexture(faces);
  if (THREE.SRGBColorSpace && 'colorSpace' in texture) texture.colorSpace = THREE.SRGBColorSpace;
  else if (THREE.sRGBEncoding && 'encoding' in texture) texture.encoding = THREE.sRGBEncoding;
  texture.needsUpdate = true;
  return texture;
}
