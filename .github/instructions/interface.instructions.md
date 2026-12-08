---
applyTo: "src/main.ts,src/input.ts,src/renderer.ts,src/palette.ts,src/devTerminal.ts,src/messageLog.ts"
---

# Interface rules

- Derive input context through `getInputContext`; check terminal, death, help,
  look, inventory, and gameplay state before adding a handler.
- Keyboard/gamepad mappings belong in `constants.ts`. Repeats and collapsed
  gamepad actions belong in `input.ts`.
- Preserve the 60x41 layout: status, 60x35 viewport, separator, four messages.
  Caves use half the forest visibility radius and a fixed cave palette.
- Keep renderer helpers testable with plain state/drawing interfaces. Prefer the
  minimal `draw` contract in mocks.
- The dev terminal stays in `devTerminal.ts`: current `GameMapState`, one-level
  paths, JSON primitives, and protected prototype-like path components.
- UI state changes in response to domain events; drawing reads committed state.
- Do not add module loading to the browser bundle or casually change
  `window.VampireAmnesia.start(...)`.
