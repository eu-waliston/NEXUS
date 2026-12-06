/** Renderer owns the WebGLRenderer instance, sizing, quality and final frame output. */
export class Renderer {
  constructor({ THREE, canvas, profiles = [], windowRef, onUnavailable = null } = {}) {
    if (!THREE?.WebGLRenderer) throw new TypeError('Renderer precisa do Three.js.');
    if (!canvas) throw new TypeError('Renderer precisa do canvas principal.');
    if (!windowRef) throw new TypeError('Renderer requer windowRef injetado.');
    this.THREE = THREE;
    this.canvas = canvas;
    this.profiles = profiles;
    this.window = windowRef;
    this.camera = null;
    this.composer = null;
    this.bloomEnabled = false;
    this.qualityIndex = 2;
    this.disposed = false;

    try {
      this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'low-power', preserveDrawingBuffer: false, stencil: false, depth: true });
      this.renderer.outputEncoding = THREE.sRGBEncoding;
    } catch (error) {
      onUnavailable?.(error);
      throw error;
    }

    this.handleResize = () => this.resize();
    this.window?.addEventListener?.('resize', this.handleResize);
  }

  attachCamera(camera) {
    this.camera = camera;
    this.resize();
    return camera;
  }

  setComposer(composer) {
    this.composer = composer || null;
    this.resize();
  }

  setQuality(index) {
    const next = Math.max(0, Math.min(this.profiles.length - 1, Number(index) || 0));
    this.qualityIndex = next;
    const profile = this.profiles[next];
    if (profile?.pr) this.renderer.setPixelRatio(profile.pr);
    this.resize();
    return profile;
  }

  resize() {
    if (this.disposed) return;
    const width = this.window?.innerWidth || this.canvas.clientWidth || 1;
    const height = this.window?.innerHeight || this.canvas.clientHeight || 1;
    this.renderer.setSize(width, height, false);
    if (this.camera) {
      this.camera.aspect = width / Math.max(1, height);
      this.camera.updateProjectionMatrix();
    }
    this.composer?.setPixelRatio?.(this.renderer.getPixelRatio());
    this.composer?.setSize?.(width, height);
  }

  render(scene, camera = this.camera, { composer = this.composer, bloom = this.bloomEnabled } = {}) {
    if (this.disposed || !scene || !camera) return false;
    if (composer && bloom) composer.render();
    else this.renderer.render(scene, camera);
    return true;
  }

  getContext() { return this.renderer.getContext(); }
  getCapabilities() { return this.renderer.capabilities; }
  getInfo() { return this.renderer.info; }
  getPixelRatio() { return this.renderer.getPixelRatio(); }

  dispose() {
    if (this.disposed) return false;
    this.disposed = true;
    this.window?.removeEventListener?.('resize', this.handleResize);
    this.composer?.dispose?.();
    this.renderer.dispose();
    return true;
  }
}
