---
applyTo: "src/model.ts,src/constants.ts,src/game.ts,src/map.ts,src/factory.ts,src/creatureAi.ts,src/gameEvents.ts,src/messageLog.ts"
---

# Domain rules

- Keep shared unions/interfaces in `model.ts`; tile constants and fixed controls
  in `constants.ts`.
- Preserve immutable updates where practical. Domain code must not render,
  install DOM listeners, or depend directly on browser APIs.
- User actions follow: `input.ts` action -> exported game transition ->
  commit `GameTransition.game` -> dispatch ordered `GameTransition.events`.
- Use `ACTION_TIME_SECONDS`; pickup, combat, and inventory effects add their
  costs to the base action. Finish successful turn transitions with
  `turn-advanced` after specific events.
- When adding a `GameEvent`, update the union, emitter, exhaustive message-log
  consumer, focused tests, and an input/session handler only if UI state changes.
- Movement/vision blocking belongs in `map.ts`. Creature placement belongs in
  `factory.ts`; AI policies belong in `creatureAi.ts` and receive movement
  predicates plus injected `random`.
- Forest maps are 100x100; caves 72x42, retained by map ID and stack. `random`
  helpers accept an injected `random: () => number = Math.random`.
- Rendering consumes committed state; it must not infer rules from events.
