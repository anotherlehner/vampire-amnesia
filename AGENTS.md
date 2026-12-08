# Project Guide

Vampire Amnesia is a strict-TypeScript browser roguelike using rot.js. Keep the
game loop testable and the production build as one self-contained IIFE.

## Workflow

- Be concise. Make complete, surgical changes that preserve existing behavior.
- Read only relevant symbols and file ranges; avoid broad dumps, generated
  bundles, lockfiles, and noisy test output.
- Reuse evidence already gathered. Avoid subagents for a direct code trace.
- Never serve or launch the game in a browser for verification.
- During iteration, run only the matching test file. Run full checks before
  finishing.

## Commands

- `npm test`: full Vitest suite.
- `npm run typecheck`: strict TypeScript check.
- `npm run build`: typecheck and bundle `src/main.ts` to
  `dist/vampire-amnesia.js`.
- `npm install`: only after a dependency-manifest change or missing-dependency
  failure.

## Architecture

- `main.ts`: browser entry point and composition.
- `model.ts`: shared domain/session types.
- `game.ts`: rules and immutable `GameTransition` creation.
- `map.ts`, `factory.ts`, `creatureAi.ts`: generation, placement, AI.
- `input.ts`: keyboard/gamepad controller and session-side UI state.
- `renderer.ts`, `palette.ts`: drawing and colors.
- `messageLog.ts`, `gameEvents.ts`: typed event consumers and bus.
- `devTerminal.ts`: developer-only parser/editor.
- `constants.ts`: dimensions, tiles, controls, and costs.

Keep rot.js APIs and the public `window.VampireAmnesia.start(...)` entry point
compatible unless the task explicitly changes them. Keep browser concerns out
of domain modules. Update [Readme.md](./Readme.md) for public controls or
user-visible behavior.

## Change sequence

1. Change shared types/constants first when needed.
2. Change pure domain behavior.
3. Wire input/session state and event consumers.
4. Update rendering only for committed-state changes.
5. Add focused tests and run `npm test` plus `npm run build`.
