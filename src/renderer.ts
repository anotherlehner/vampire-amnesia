import * as ROT from "rot-js";
import {
  Creature,
  blocksMovementOrVision,
  FLOOR,
  GameMap,
  getViewportOffset,
  LOW_GRASS,
  MapCell,
  Player,
  SHRUB,
  SMALL_TREE,
  TALL_GRASS,
  VIEWPORT_HEIGHT,
  VIEWPORT_WIDTH,
  WALL,
} from "./game";
import { getLogMessageColor, LogMessage } from "./messageLog";

const WHITE = "#ffffff";
const BLACK = "#000000";
const STONE_GRAY = "#808080";
const DIRT_BROWN = "#5c4033";
const PLAY_AREA_TOP = 1;
const SEPARATOR_ROW = PLAY_AREA_TOP + VIEWPORT_HEIGHT;
const LOG_START_ROW = SEPARATOR_ROW + 1;
export const LOG_LINE_COUNT = 4;
export const FIELD_OF_VIEW_RADIUS = 6;
const DISPLAY_HEIGHT = LOG_START_ROW + LOG_LINE_COUNT;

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

export interface GameDisplay {
  draw(
    x: number,
    y: number,
    glyph: string,
    foreground: string,
    background: string,
  ): void;
}

export interface GameRenderState {
  map: GameMap;
  player: Player;
  creatures: Creature[];
  turn: number;
  logMessages: LogMessage[];
}

export interface GameRenderer {
  canvas: HTMLElement;
  render: (state: GameRenderState) => void;
}

export type CellVisibility = "visible" | "explored" | "unseen";

export function getCellVisibility(
  visibleCells: ReadonlySet<number>,
  exploredCells: ReadonlySet<number>,
  mapWidth: number,
  x: number,
  y: number,
): CellVisibility {
  const index = y * mapWidth + x;
  if (visibleCells.has(index)) {
    return "visible";
  }
  if (exploredCells.has(index)) {
    return "explored";
  }
  return "unseen";
}

export function createRenderer(target: HTMLElement | string): GameRenderer {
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

  const exploredCells = new Set<number>();
  return {
    canvas,
    render: (state) => drawGame(display, state, exploredCells),
  };
}

export function drawGame(
  display: GameDisplay,
  state: GameRenderState,
  exploredCells: Set<number> = new Set<number>(),
): void {
  const { map, player, creatures, turn, logMessages } = state;
  const visibleCells = new Set<number>();
  const fov = new ROT.FOV.PreciseShadowcasting((x, y) => {
    if (x < 0 || x >= map.width || y < 0 || y >= map.height) {
      return false;
    }
    return !blocksMovementOrVision(map.cells[x][y]);
  });
  fov.compute(player.x, player.y, FIELD_OF_VIEW_RADIUS, (x, y) => {
    const index = y * map.width + x;
    visibleCells.add(index);
    exploredCells.add(index);
  });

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
      const mapX = viewport.x + x;
      const mapY = viewport.y + y;
      const cell = map.cells[mapX]?.[mapY];
      const visibility =
        cell === undefined
          ? "unseen"
          : getCellVisibility(visibleCells, exploredCells, map.width, mapX, mapY);
      const appearance =
        visibility === "unseen" || cell === undefined
          ? { glyph: " ", foreground: BLACK }
          : {
              glyph: TILE_APPEARANCE[cell].glyph,
              foreground:
                visibility === "visible"
                  ? TILE_APPEARANCE[cell].foreground
                  : darkenColor(TILE_APPEARANCE[cell].foreground),
            };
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
      screenY < VIEWPORT_HEIGHT &&
      visibleCells.has(creature.y * map.width + creature.x)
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

  for (let index = 0; index < LOG_LINE_COUNT; index += 1) {
    const message = logMessages[index];
    drawRow(
      display,
      LOG_START_ROW + index,
      message?.text ?? "",
      message ? getLogMessageColor(message, turn) : WHITE,
      BLACK,
    );
  }
}

function darkenColor(color: string): string {
  const channels = [1, 3, 5].map((offset) =>
    Math.floor(Number.parseInt(color.slice(offset, offset + 2), 16) * 0.4)
      .toString(16)
      .padStart(2, "0"),
  );
  return `#${channels.join("")}`;
}

function drawRow(
  display: GameDisplay,
  y: number,
  text: string,
  foreground: string,
  background: string,
): void {
  for (let x = 0; x < VIEWPORT_WIDTH; x += 1) {
    display.draw(x, y, text[x] ?? " ", foreground, background);
  }
}
