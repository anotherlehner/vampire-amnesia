# Features

When adding to this file: BE CONCISE! USE BULLET POINTS!

## World and exploration

- Procedurally generated 100x100 forest with grass, shrubs, trees, rocks, a connected layout, and a solid map boundary.
- Twenty randomly placed cave entrances.
- Persistent, procedurally generated cave levels with connected rooms and corridors, obstacles, mushrooms, upward stairs, and an occasional downward stair.
- Return to previously visited maps without losing their generated layout, items, creatures, or explored areas.
- Scrolling 72x42 play area that keeps the player centered when possible.
- Field-of-view and fog of war; explored terrain remains visible while creatures and items are hidden outside current sight.
- Reduced field-of-view radius inside caves.
- Look mode for inspecting the landscape, creature, item, or player at any visible viewport cell without advancing time.

## Time and environment

- Turn-based play beginning at 8:00 PM.
- Game clock with sun and moon indicators.
- Movement, waiting, cave transitions, combat, pickup, and item use each advance time according to their action cost.
- Day and night palettes with gradual transitions at dawn and dusk.
- Sunrise and sunset warnings in the message log.
- Caves retain a fixed interior palette while the interface follows the time of day.

## Combat and creatures

- Bump-to-attack combat with d20 skill checks; rolls above 5 succeed.
- Distinct player and creature attacks, including damage and counterattacks.
- Monkeys, Apes, Gargoyles, and Tortoises, with ten of each scattered through the forest.
- Creature levels near the player's level and level-scaled health.
- Species-specific AI:
  - Monkeys move mainly through trees near their origin and can descend when close to the player.
  - Apes may be passive or hostile, mostly wait, wander near home, and pursue intruders when hostile.
  - Gargoyles fly across terrain and pursue the player within an alert radius.
  - Tortoises mostly wait, wander slowly, and can become aggressive if provoked.
- Collision, terrain, and transition-tile checks prevent invalid creature movement.
- Player and creature skills are currently simple named placeholders ready for future expansion.

## Progression and survival

- Player begins at level 1 with 20 health and the `player-skill`.
- Successful monster kills award experience.
- Level targets scale with the target level and carry excess experience forward.
- Each level-up increases current and maximum health by 5.
- Automatic item pickup by walking over ground items.
- Health potions restore 10 HP, up to maximum health.
- Mushrooms can be collected in caves but currently have no use.
- Alphabetically grouped inventory with stack counts and selectable entries.
- Death pauses play, displays the turn survived, and offers an immediate restart.

## Interface and controls

- Character-cell browser interface with a status bar, map viewport, separator, and five-line message panel.
- Status bar shows time, level, experience progress, health, and the current terrain name.
- Recent combat, pickup, level-up, blocked-movement, item-use, and sun-warning messages with age-based coloring.
- Keyboard and standard-mapped gamepad support with repeated held movement and inventory selection.
- Keyboard and gamepad controls for movement, waiting, contextual cave travel, help, look mode, inventory, confirmation, closing screens, and restarting.
- Bordered inventory, help, and death screens.
- Welcome screen and version display.
- In-game help with keyboard and gamepad command reference.

## Developer and build features

- Optional developer terminal, currently enabled at build time, for inspecting and assigning primitive values in the active map state.
- Typed, ordered game events keep rules separate from logging, rendering, and death-screen side effects.
- Testable deterministic game systems through injectable random sources.
- Single self-contained browser IIFE build exposing `window.VampireAmnesia.start(...)`.
