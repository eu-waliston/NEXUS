# Entity modules

- `player/player-controller.js`: movement, jump/gravity, collider resolution and animation of the current robot rig.
- `vehicles/vehicle-registry.js`: categorized vehicle registration, asset roots, deduplication and lifecycle.

Entity modules receive their scene/runtime references through constructors or `WorldContext`; new modules should not read implicit global bindings.
