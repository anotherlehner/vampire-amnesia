# Vampire Amnesia

A small browser-based roguelike starter built with TypeScript and [rot.js](https://ondras.github.io/rot.js/).

## Requirements

- Node.js and npm

## Build

```sh
npm install
npm run build
```

The production build is a single, self-contained browser script at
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

Focus the game display and use the arrow keys to move. The player cannot walk
through the room's walls. The interface uses a 60x40 character grid: a status
row at the top, a 60x35 play area, and a three-row placeholder log at the
bottom, separated from the play area by a dashed line.

## Tests

Run the unit tests with:

```sh
npm test
```

The tests cover room generation, player placement, and movement without
starting a browser or rendering the game.