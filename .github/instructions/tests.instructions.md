---
applyTo: "tests/**/*.test.ts"
---

# Test rules

- Keep tests in the matching module test file and use handcrafted small maps,
  deterministic injected random functions, and pure transitions.
- Cover behavior and event payload/order introduced by the change. Do not test
  framework behavior or trivial accessors/constants.
- Cover relevant invalid moves/inputs, empty inventory, boundaries, stack/map
  transitions, costs, death, and deterministic random branches.
- Renderer mocks need only the `draw` contract.
- Never start a server/browser or interact with a running game.
- Start with `npx vitest run <matching-test-file> --reporter=dot`; finish with
  `npm test` and `npm run build`.
