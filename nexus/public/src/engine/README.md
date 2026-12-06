# Engine modules

- `renderer.js`: owns WebGLRenderer, sizing, quality profiles, composer and rendering.
- `camera-controller.js`: owns third-person camera rotation, collision avoidance, intro movement and sprint FOV.
- `game-engine.js`: owns the single `requestAnimationFrame` loop and engine lifecycle.

All engine services are constructed in `src/main.js` and receive runtime dependencies explicitly. The renderer is created before the legacy core adapter because the scene bootstrap requires a renderer. Camera control is bound after the core creates the player and camera.
