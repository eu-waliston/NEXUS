# NEXUS v6.4.0 — Engine and gameplay controllers

## Migrated modules

- `PlayerController` now owns player locomotion, gravity, jump, collider resolution, rig animation and teleport API while reusing the existing player model.
- `CameraController` owns third-person camera input, camera collision, intro movement and sprint FOV.
- `Renderer` owns WebGLRenderer creation, resize, quality profiles, post-processing composer and final output.
- `InputManager` owns keyboard, key remapping, mouse/pointer lock, gamepad and touch controls. Input states are tracked per source so one device cannot release another device's held key.
- `AudioManager` owns WebAudio creation, master volume, sound effects, synthesized ambience/music and spatial listener updates.
- `InteractionSystem` owns interaction entries, proximity focus, markers, prompts, activation and disposal.

## Integration fixes

- Fixed bootstrap to retain the `InputManager` instance after `install()` instead of retaining the boolean return value. This keeps gamepad polling, remapping and frame updates active.
- Added a conflict check against both custom and default key assignments.
- Kept the legacy robot animation informed of the new `InteractionSystem` focus until the character rig is migrated.
- Routed legacy interaction removal through `InteractionSystem.remove()` when available.
- Made audio context disposal tolerate contexts whose close method returns a non-Promise value.

## Validation

- `npm run check`
- `npm test` — controller tests for Renderer, CameraController, PlayerController, InputManager, AudioManager and InteractionSystem, plus the previous modular architecture suite.
- `npm run build`
- HTTP smoke test for the application entry and six new modules.

Visual WebGL validation remains a manual browser check.
