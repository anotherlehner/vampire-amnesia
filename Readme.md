# Vampire Amnesia

A small browser-based roguelike starter built with TypeScript and [rot.js](https://ondras.github.io/rot.js/).

## Requirements

- Node.js and npm

## Build

```sh
npm install
npm run build
```

The production build increments the tracked numeric build number once, then
creates a single, self-contained browser script at
`dist/vampire-amnesia.js`. It includes rot.js and can be loaded on a regular
HTML page without a module loader:

```html
<div id="game"></div>
<script src="dist/vampire-amnesia.js"></script>
<script>
  window.VampireAmnesia.start("#game");
</script>
```

You can pass the game container element directly instead of a CSS selector.
See [index.html](./index.html) for a runnable example page. Serve the project
over HTTP after building; browsers may restrict local file access.

## Controls

Focus the game display and use the arrow keys or a connected standard gamepad's
D-pad or left stick to move. Press `l` or Square/X to enter look
mode, then use the movement controls to inspect cells in the viewport; press
`Esc` or Circle/B to return to the game. Look mode pauses play and shows the
item, creature, and landscape at the cursor. Press `i` or Triangle/Y to open
the inventory, use up/down or the gamepad's D-pad/left stick to select an item,
and press `Enter` or Cross/A to use it. Press `Esc` or Circle/B to return
without using an item. The selected inventory row is highlighted. Health
potions are picked up automatically when you walk over them. Inventory items
are listed alphabetically and no longer use letter shortcuts. Health potions
restore
10 HP, up to the player's maximum. Mushrooms found in caves are also picked up
automatically and stored in inventory, but have no effect yet. The player
starts at 8:00 PM. Moving one cell, waiting, and using cave stairs each advances
the clock by 10 minutes. Attacking, automatically picking up each item, and
using an inventory item advance it by 10 seconds; when an action does multiple
things, its time costs are added together. Blocked movement still takes the
10-minute movement cost because the creature AI advances; invalid inventory
selections do not advance the clock. Valid inventory use advances creature AI
and the turn just like other actions. The interface and forest use a dark
purple nighttime palette and a bright, warm daytime palette. Colors blend
gradually from 5:30-6:00 AM and from 5:30-6:00 PM, reaching the full daytime
palette at 6:00 AM and the full nighttime palette at 6:00 PM. The player
starts in a 100x100 forest
with ten randomly placed cave entrances. Stand on a
`>` entrance and press `>` to enter; press `>` on a cave's down stair to descend
when one is present. Stand on `<` and press `<` to return to the previous map.
New 72x42 cave levels are generated on first entry and retained for future
visits. Cave visibility is half the forest radius, and cave interior colors do
not change between day and night; the rest of the interface continues to
follow the time of day. The forest has a wall boundary and sparse,
randomly placed obstacles. The player cannot walk through walls or obstacles.
The interface uses a 72x49 character
grid: a status row at the top, a 72x42 play area that scrolls across the world,
and a five-row message area at the bottom, separated from the play area by a
line. The regular game font is 15px. The current tile name is shown at the
right end of the status row, and walking into a wall, tree, or rock adds a
`Blocked by <tile>` message. The player stays centered in the view while it can
scroll and moves
toward the edge of the view when the map boundary prevents further scrolling.
Press `h` or Options/Start to show help and `.` or R1/RB to wait. On a cave
entrance or stair, R2/RT performs the contextual enter, descend, or return
action for that tile and does nothing elsewhere. The keyboard equivalents
remain `>` and `<`. Held gamepad movement and inventory selection repeat after a
short delay. At 0 HP, a bordered death
window pauses the game; press `r`, `Enter`, or Cross/A to restart.
The welcome screen starts a new cellular map when any key or gamepad button is
pressed; maps
randomly scatter ten each of Monkeys, Apes, Gargoyles, and Tortoises.
The player begins at level 1 with 20 health and the `player-skill`. Skill use
rolls a d20 and succeeds on 6-20. A successful player skill grants 5 experience;
level targets require `target level * 10` experience, and each level-up adds 5
to current and maximum health. The status bar shows the player's level and
progress toward the next level. Creatures spawn within one level of the player
and have level-scaled health. Each creature starts with one placeholder skill
named after it, such as `monkey-skill`.
The welcome screen shows the current build as `Version N` beneath the
`Vampire Amnesia` title, and the help screen shows it in the upper-right corner.
Controller input uses the browser's standard Gamepad API button layout, so the
same positions work with DualShock, Xbox-style, and other standard-mapped
gamepads.

## Developer terminal

Set `DEVELOPER_MODE` in `src/constants.ts` to `true` and rebuild to enable the
developer terminal. During active gameplay, press `` ` `` to open or close it;
`Esc` also closes it. The terminal pauses normal game input and exposes the
current map as `state`. It uses a smaller, compressed monospace font.
The terminal uses additional rows and columns so the canvas stays at the same
physical size as the game screen. A vertical-bar cursor marks the end of the
input line.

Enter a state path to inspect its members one level deep, for example `state`
or `state.player`. Object members are pretty-printed one level deep. Assign
JSON primitive values to existing members with
commands such as `state.player.health = 50`. Supported assignment values are
numbers, strings with JSON quotes, booleans, and `null`. Commands are echoed
with a `> ` prefix and their results appear below them in the scrolling
history. The input line remains at the bottom of the screen.

## Game events

Game actions produce a new state and an ordered list of typed domain events.
The application dispatches those events to consumers such as the message log
and death-screen handler; rendering remains based on the committed game state.
This keeps game rules testable without browser UI side effects.

## Tests

Run the unit tests with:

```sh
npm test
```

The tests cover forest and cave generation, map transitions and persistence,
visibility, palettes, player placement, and movement without starting a browser
or rendering the game.