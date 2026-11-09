import * as ROT from "rot-js";
import {
  createPlayer,
  createRoomMap,
  createDummy,
  Creature,
  Direction,
  FLOOR,
  GameMap,
  getViewportOffset,
  LOW_GRASS,
  MapCell,
  movePlayer,
  Player,
  SHRUB,
  SMALL_TREE,
  TALL_GRASS,
  VIEWPORT_HEIGHT,
  VIEWPORT_WIDTH,
  WALL,
} from "./game";

const WHITE = "#ffffff";
const BLACK = "#000000";
const STONE_GRAY = "#808080";
const DIRT_BROWN = "#5c4033";
const PLAY_AREA_TOP = 1;
const SEPARATOR_ROW = PLAY_AREA_TOP + VIEWPORT_HEIGHT;
const LOG_START_ROW = SEPARATOR_ROW + 1;
const LOG_LINES = [
  "Log: Placeholder message 1",
  "Log: Placeholder message 2",
  "Log: Placeholder message 3",
];
const DISPLAY_HEIGHT = LOG_START_ROW + LOG_LINES.length;
const TILE_APPEARANCE: Record<
  MapCell,
  { glyph: string; foreground: string }
> = {
  [FLOOR]: { glyph: ".", foreground: DIRT_BROWN },
  [WALL]: { glyph: "#", foreground: STONE_GRAY },
  [LOW_GRASS]: { glyph: ",", foreground: "#8bc34a" },
  [TALL_GRASS]: { glyph: ";", foreground: "#4caf50" },
  [SHRUB]: { glyph: "*", foreground: "#388e3c" },
  [SMALL_TREE]: { glyph: "T", foreground: "#1b5e20" },
};

interface VampireAmnesia {
  start: (target: HTMLElement | string) => void;
}

declare global {
  interface Window {
    VampireAmnesia: VampireAmnesia;
  }
}

function start(target: HTMLElement | string): void {
  const container =
    typeof target === "string"
      ? document.querySelector<HTMLElement>(target)
      : target;

  if (!container) {
    throw new Error(`Could not find game container: ${String(target)}`);
  }

  const display = new ROT.Display({
    width: VIEWPORT_WIDTH,
    height: DISPLAY_HEIGHT,
    fontSize: 18,
    forceSquareRatio: true,
  });
  const canvas = display.getContainer();

  if (!canvas) {
    throw new Error("rot.js could not create its display canvas.");
  }

  canvas.setAttribute("aria-label", "Vampire Amnesia game display");
  canvas.tabIndex = 0;
  container.appendChild(canvas);

  const map = createRoomMap();
  let player = createPlayer(map);
  let creatures = [createDummy(map, player)];
  let turn = 1;
  drawGame(display, map, player, creatures, turn);

  canvas.addEventListener("keydown", (event: KeyboardEvent) => {
    const direction = getDirection(event.key);

    if (!direction) {
      return;
    }

    event.preventDefault();
    ({ player, creatures } = movePlayer(player, map, direction, creatures));
    turn += 1;
    drawGame(display, map, player, creatures, turn);
  });
  canvas.focus();
}

function getDirection(key: string): Direction | null {
  switch (key) {
    case "ArrowUp":
      return "up";
    case "ArrowDown":
      return "down";
    case "ArrowLeft":
      return "left";
    case "ArrowRight":
      return "right";
    default:
      return null;
  }
}

function drawGame(
  display: ROT.Display,
  map: GameMap,
  player: Player,
  creatures: Creature[],
  turn: number,
): void {
  drawRow(
    display,
    0,
    `TICK: ${String(turn).padEnd(10)}          HP: ${player.health}/${player.maxHealth}`,
    BLACK,
    WHITE,
  );

  const viewport = getViewportOffset(map, player);
  for (let x = 0; x < VIEWPORT_WIDTH; x += 1) {
    for (let y = 0; y < VIEWPORT_HEIGHT; y += 1) {
      const cell = map.cells[viewport.x + x]?.[viewport.y + y];
      const appearance =
        cell === undefined
          ? { glyph: " ", foreground: WHITE }
          : TILE_APPEARANCE[cell];
      display.draw(
        x,
        y + PLAY_AREA_TOP,
        appearance.glyph,
        appearance.foreground,
        BLACK,
      );
    }
  }

  for (const creature of creatures) {
    const screenX = creature.x - viewport.x;
    const screenY = creature.y - viewport.y;
    if (
      screenX >= 0 &&
      screenX < VIEWPORT_WIDTH &&
      screenY >= 0 &&
      screenY < VIEWPORT_HEIGHT
    ) {
      display.draw(
        screenX,
        screenY + PLAY_AREA_TOP,
        creature.glyph,
        WHITE,
        BLACK,
      );
    }
  }

  display.draw(
    player.x - viewport.x,
    player.y - viewport.y + PLAY_AREA_TOP,
    player.glyph,
    WHITE,
    BLACK,
  );
  drawRow(display, SEPARATOR_ROW, "=".repeat(VIEWPORT_WIDTH), WHITE, BLACK);
  LOG_LINES.forEach((line, index) => {
    drawRow(display, LOG_START_ROW + index, line, WHITE, BLACK);
  });
}

function drawRow(
  display: ROT.Display,
  y: number,
  text: string,
  foreground: string,
  background: string,
): void {
  for (let x = 0; x < VIEWPORT_WIDTH; x += 1) {
    display.draw(x, y, text[x] ?? " ", foreground, background);
  }
}

window.VampireAmnesia = { start };

export {};
