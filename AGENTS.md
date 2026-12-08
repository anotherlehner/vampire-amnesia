# Project Guide

## Purpose

Vampire Amnesia is a small browser roguelike written in strict TypeScript. It
uses rot.js for maps, field of view, and canvas display and builds to one
self-contained browser script. Keep changes focused on the existing roguelike
loop, TypeScript APIs, and automated-testable behavior.

## AI Agent

- Be concise in all chat responses; the programmer does not need lengthy
  descriptions.
- Prefer complete, surgical changes that preserve existing behavior.
- Read enough surrounding code to follow existing patterns before editing.
- Keep the project browser-launch-free during verification.

## Commands

- `npm test` - run the Vitest unit suite.
- `npm run typecheck` - run strict TypeScript checking.
- `npm run build` - typecheck, then bundle `src/main.ts` into
  `dist/vampire-amnesia.js`.
- `npm install` - install dependencies after a dependency-manifest change or
  a missing-dependency failure.

The build is browser IIFE output with rot.js bundled. Do not introduce module
loading requirements or change the public `window.VampireAmnesia.start(...)`
entry point casually.

## Architecture

The project is intentionally small and has no framework or dependency
injection container.

- `src/main.ts` creates the session, renderer, event bus, message log, input
  handlers, and exposes the public start function.
- `src/model.ts` owns shared domain and session types. Keep discriminated
  unions and interfaces here when types are shared across modules.
- `src/game.ts` owns state transitions and game rules: movement, combat,
  creature turns, inventory, time, pickups, map transitions, and
  `GameTransition` creation.
- `src/map.ts` creates and queries forest/cave maps and tile movement/vision
  rules.
- `src/factory.ts` creates players, creatures, and items.
- `src/creatureAi.ts` chooses creature intents from a context object.
- `src/input.ts` is the application/input controller. It maps keyboard and
  gamepad actions to UI state and game transitions.
- `src/renderer.ts` draws all screens and translates state into canvas output.
- `src/palette.ts` defines day, night, cave, and interpolated palettes.
- `src/messageLog.ts` consumes domain events and maintains visible log entries.
- `src/gameEvents.ts` provides the typed listener/event bus.
- `src/devTerminal.ts` implements the optional developer terminal.
- `src/constants.ts` owns dimensions, time, tile values, controls, creature
  types, and action costs.

The browser entry page is [index.html](./index.html). Design notes are in
[Readme.md](./Readme.md) and [notes/Overview.md](./notes/Overview.md).

## State and Turn Flow

`GameState` contains a map stack, a map-id-keyed collection of
`GameMapState` values, inventory, turn, and game time. Each map state contains
its map, player, creatures, ground items, explored cells, and optional cave
parent/return metadata.

Prefer the following flow:

1. Build or mutate a user-facing action in `src/input.ts`.
2. Call an exported game transition function such as `advancePlayerTurn` or
   `advanceInventoryUse`.
3. Commit the returned `GameTransition.game` to `GameSession`.
4. Dispatch the ordered `GameTransition.events` through `GameEventBus`.

The domain layer should remain browser-independent and should not render,
listen for events, or rely on direct DOM access. Preserve immutable/spread
updates where practical; do not mutate caller state in tests or helper APIs.

When an action changes time, use `ACTION_TIME_SECONDS` and preserve the rule
that pickup and combat costs are added to the base action cost. End successful
turn transitions with `turn-advanced`; emit more specific events before it.

## Events

`GameEvent` is the typed domain event union in [src/model.ts](./src/model.ts).
When adding an event:

- Add the union member.
- Add or update the code that emits it in `src/game.ts`.
- Add an exhaustive consumer case in [src/messageLog.ts](./src/messageLog.ts).
- Add tests for emission order and payload where behavior depends on it.
- Add a session-side handler in [src/input.ts](./src/input.ts) only if UI state
  must change in response.

Rendering is based on committed state, not by having the renderer infer rules
from events.

## Maps and Creatures

- Tile values are numeric constants in `src/constants.ts`, while `MapCell`
  in `src/model.ts` is the union of supported tile constants.
- Movement and line-of-sight blocking belongs in `src/map.ts`.
- Forest maps are 100x100 cellular maps by default; cave levels are
  60x35 and cave state is retained by map ID and the map stack.
- Creature placement is in `src/factory.ts`; creature intent and movement
  policies are in `src/creatureAi.ts`.
- Creature logic receives a context with movement predicates and random
  function rather than reaching into global state.
- Accept injected `random: () => number = Math.random` in generated or
  randomized helpers. This keeps deterministic tests possible.

## Input and Rendering

Keyboard and standard Gamepad mappings belong in `KEYBOARD_CONTROLS` and
`GAMEPAD_CONTROLS` in [src/constants.ts](./src/constants.ts). Input context is
derived by `getInputContext`; check terminal, death, help, look, inventory,
and gameplay state before adding a handler.

Gamepad repeat behavior and action collapsing belong in `src/input.ts`. Keep
small-screen and control context distinctions in the input model rather than
embedding browser polling in game rules.

The viewport is 60x35 with a 4-row message panel and status row. Preserve the
fixed layout unless the task explicitly changes it. Caves use half the forest
field-of-view radius and a fixed cave palette while the surrounding UI still
uses the day/night palette.

The renderer accepts plain state/drawing interfaces and uses rot.js. Drawing
helpers are exported for direct unit tests; mock `GameDisplay` implementations
should provide only the `draw` contract.

## Developer Terminal

Set `DEVELOPER_MODE = true` in [src/constants.ts](./src/constants.ts) to enable
the backtick terminal. It inspects and edits only the current `GameMapState`,
supports state paths one level deep, and allows JSON primitive assignments.
Forbidden path components protect prototype-like keys. Keep terminal-only
rendering and parsing concerns in `src/devTerminal.ts`; do not expand it into
a general scripting engine.

## Testing

- Never start or serve the game and never interact with a running game in a
  browser for verification.
- Tests use Vitest and live in `tests/*.test.ts`.
- Match tests to the source module:
  `game.test.ts`, `map.test.ts`, `creatureAi.test.ts`, `input.test.ts`,
  `renderer.test.ts`, `gameEvents.test.ts`, `messageLog.test.ts`,
  `devTerminal.test.ts`, and `main.test.ts`.
- Use deterministic injected random functions and handcrafted small maps.
- Test pure transitions and event payloads rather than DOM or browser behavior.
- Cover edge cases that a change introduces: invalid moves/inputs, empty
  inventories, map boundaries, stack transitions, turn costs, death, and
  deterministic random branches.
- Keep strict TypeScript passing. There is no separate lint script.

## Change Checklist

1. Add or update shared types in `src/model.ts` and constants in
   `src/constants.ts`.
2. Implement domain behavior in `src/game.ts`, `src/map.ts`, or
   `src/creatureAi.ts`.
3. Wire input and session state in `src/input.ts`.
4. Add or update event consumers and renderer behavior.
5. Add focused Vitest coverage.
6. Run `npm test` and `npm run build`.
7. Update [Readme.md](./Readme.md) when public controls or user-visible behavior
   changes.
