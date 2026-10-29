import * as ROT from "rot-js";
import {
  createPlayer,
  createRoomMap,
  Direction,
  GameMap,
  MAP_HEIGHT,
  MAP_WIDTH,
  movePlayer,
  Player,
  WALL,
} from "./game";

const WHITE = "#ffffff";
const BLACK = "#000000";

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
    width: MAP_WIDTH,
    height: MAP_HEIGHT,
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
  drawGame(display, map, player);

  canvas.addEventListener("keydown", (event: KeyboardEvent) => {
    const direction = getDirection(event.key);

    if (!direction) {
      return;
    }

    event.preventDefault();
    player = movePlayer(player, map, direction);
    drawGame(display, map, player);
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

function drawGame(display: ROT.Display, map: GameMap, player: Player): void {
  for (let x = 0; x < map.width; x += 1) {
    for (let y = 0; y < map.height; y += 1) {
      const glyph = map.cells[x][y] === WALL ? "#" : ".";
      display.draw(x, y, glyph, WHITE, BLACK);
    }
  }

  display.draw(player.x, player.y, player.glyph, WHITE, BLACK);
}

window.VampireAmnesia = { start };

export {};
