# UI and interaction boundary

The current HUD and menu markup remains in `public/index.html` and CSS in `src/styles/main.css`. `systems/interaction/interaction-system.js` owns proximity prompts and action dispatch. `core/input-manager.js` routes keyboard, pointer, gamepad and touch input into explicit controllers and interaction APIs.

Future UI modules should mount/dispose their listeners and DOM nodes explicitly rather than adding new global event handlers.
