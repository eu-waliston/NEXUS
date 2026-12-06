/** Lightweight runtime monitor for frame pacing, renderer memory and managed resource estimates. */
export class PerformanceMonitor {
  constructor({ renderer, resourceManager = null, assetRegistry = null, vehicleRegistry = null, npcManager = null, districtStreamer = null, events = null, now = () => Date.now(), memoryRef = null, sampleInterval = 1 } = {}) {
    this.renderer = renderer;
    this.resourceManager = resourceManager;
    this.assetRegistry = assetRegistry;
    this.vehicleRegistry = vehicleRegistry;
    this.npcManager = npcManager;
    this.districtStreamer = districtStreamer;
    this.events = events;
    this.now = now;
    this.memoryRef = memoryRef;
    this.sampleInterval = Math.max(.25, Number(sampleInterval) || 1);
    this.elapsed = 0;
    this.frames = 0;
    this.frameTimes = [];
    this.lastSample = null;
    this.disposed = false;
  }

  update(dt) {
    if (this.disposed || !Number.isFinite(dt) || dt < 0) return null;
    this.frames += 1;
    this.frameTimes.push(Math.min(dt, .25) * 1000);
    if (this.frameTimes.length > 120) this.frameTimes.shift();
    this.elapsed += dt;
    if (this.elapsed < this.sampleInterval) return null;
    const span = this.elapsed;
    this.elapsed = 0;
    const samples = this.frameTimes;
    const avgFrameMs = samples.length ? samples.reduce((sum, value) => sum + value, 0) / samples.length : 0;
    const sorted = [...samples].sort((a, b) => a - b);
    const p95FrameMs = sorted.length ? sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * .95))] : 0;
    const info = this.renderer?.info;
    const memory = info?.memory || {};
    const render = info?.render || {};
    const resourceStats = this.resourceManager?.getStats?.() || null;
    const sample = {
      fps: span > 0 ? Math.round(this.frames / span) : 0,
      avgFrameMs: Number(avgFrameMs.toFixed(2)),
      p95FrameMs: Number(p95FrameMs.toFixed(2)),
      renderer: { geometries: memory.geometries ?? null, textures: memory.textures ?? null, calls: render.calls ?? null, triangles: render.triangles ?? null },
      managed: resourceStats,
      assets: this.assetRegistry?.getStats?.() || null,
      vehicles: this.vehicleRegistry?.getStats?.() || null,
      npcs: this.npcManager?.getStats?.() || null,
      streaming: this.districtStreamer?.getStats?.() || null,
      heapBytes: this.memoryRef?.memory?.usedJSHeapSize ?? null,
      timestamp: this.now(),
    };
    this.frames = 0;
    this.lastSample = sample;
    this.events?.emit('performance:sample', sample);
    return sample;
  }

  getSnapshot() { return this.lastSample ? JSON.parse(JSON.stringify(this.lastSample)) : null; }
  dispose() { if (this.disposed) return false; this.disposed = true; this.frameTimes.length = 0; this.lastSample = null; return true; }
}
