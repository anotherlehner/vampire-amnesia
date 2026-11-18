import * as ROT from "rot-js";
import {
  BaseItem,
  Creature,
  blocksMovementOrVision,
  FLOOR,
  GameMap,
  getInventoryEntries,
  getViewportOffset,
  LOW_GRASS,
  MapCell,
  Player,
  SHRUB,
  TREE,
  TALL_GRASS,
  VIEWPORT_HEIGHT,
  VIEWPORT_WIDTH,
  WALL,
} from "./game";
import { getLogMessageColor, LogMessage } from "./messageLog";

const WHITE = "#ffffff";
const BLACK = "#000000";
const WINDOW_GRAY = "#808080";
const WINDOW_BORDER = "#404040";
const STONE_GRAY = "#808080";
const DIRT_BROWN = "#5c4033";
const HEALTH_BAR_WIDTH = 10;
const HEALTH_GREEN = "#00aa00";
const HEALTH_RED = "#ff0000";
const GAME_START_TIME_SECONDS = 20 * 60 * 60;
const GAME_SECONDS_PER_TURN = 10;
const SECONDS_PER_DAY = 24 * 60 * 60;
const DAY_START_HOUR = 6;
const NIGHT_START_HOUR = 18;
const DAY_CLOCK_BACKGROUND = "#ffff00";
const NIGHT_CLOCK_BACKGROUND = "#800080";
const PLAY_AREA_TOP = 1;
const SEPARATOR_ROW = PLAY_AREA_TOP + VIEWPORT_HEIGHT;
const LOG_START_ROW = SEPARATOR_ROW + 1;
export const LOG_LINE_COUNT = 4;
export const FIELD_OF_VIEW_RADIUS = 20;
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
  [TREE]: { glyph: "T", foreground: "#1b5e20" },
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
  groundItems?: BaseItem[];
  lookCursor?: { x: number; y: number };
  turn: number;
  logMessages: LogMessage[];
}

export interface GameRenderer {
  canvas: HTMLElement;
  render: (state: GameRenderState) => void;
  showWindow: (text: string, responseKeys: string[]) => Promise<string>;
  showWelcomeScreen: () => void;
  showInventoryScreen: (
    player: Player,
    turn: number,
    items: BaseItem[],
  ) => void;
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
  let exploredMap: GameMap | undefined;
  return {
    canvas,
    render: (state) => {
      if (state.map !== exploredMap) {
        exploredCells.clear();
        exploredMap = state.map;
      }
      drawGame(display, state, exploredCells);
    },
    showWindow: (text, responseKeys) =>
      showWindow(display, canvas, text, responseKeys),
    showWelcomeScreen: () => drawWelcomeScreen(display),
    showInventoryScreen: (player, turn, items) =>
      drawInventoryScreen(display, player, turn, items),
  };
}

export function drawWindow(display: GameDisplay, text: string): void {
  const lines = wrapWindowText(text, VIEWPORT_WIDTH - 4);
  const windowWidth = Math.min(
    VIEWPORT_WIDTH,
    Math.max(...lines.map((line) => line.length)) + 4,
  );
  const windowHeight = lines.length + 2;
  const left = Math.floor((VIEWPORT_WIDTH - windowWidth) / 2);
  const top = Math.floor((DISPLAY_HEIGHT - windowHeight) / 2);

  for (let y = 0; y < windowHeight; y += 1) {
    for (let x = 0; x < windowWidth; x += 1) {
      const isHorizontal = y === 0 || y === windowHeight - 1;
      const isVertical = x === 0 || x === windowWidth - 1;
      const glyph = isHorizontal
        ? isVertical
          ? "+"
          : "-"
        : isVertical
          ? "|"
          : " ";
      display.draw(
        left + x,
        top + y,
        glyph,
        WINDOW_BORDER,
        WINDOW_GRAY,
      );
    }
  }

  lines.forEach((line, index) => {
    const textLeft = left + Math.floor((windowWidth - line.length) / 2);
    for (let x = 0; x < line.length; x += 1) {
      display.draw(
        textLeft + x,
        top + index + 1,
        line[x],
        BLACK,
        WINDOW_GRAY,
      );
    }
  });
}

function showWindow(
  display: GameDisplay,
  canvas: HTMLElement,
  text: string,
  responseKeys: string[],
): Promise<string> {
  if (responseKeys.length === 0) {
    throw new RangeError("A window must accept at least one response key.");
  }

  drawWindow(display, text);
  const acceptedKeys = new Set(responseKeys.map((key) => key.toLowerCase()));
  return new Promise((resolve) => {
    const handleKey = (event: KeyboardEvent): void => {
      event.preventDefault();
      event.stopImmediatePropagation();
      const responseKey = event.key.toLowerCase();
      if (!acceptedKeys.has(responseKey)) {
        return;
      }

      canvas.removeEventListener("keydown", handleKey, true);
      resolve(event.key);
    };
    canvas.addEventListener("keydown", handleKey, true);
  });
}

function wrapWindowText(text: string, maxWidth: number): string[] {
  const lines: string[] = [];
  for (const paragraph of text.split("\n")) {
    let line = "";
    for (let word of paragraph.split(/\s+/).filter(Boolean)) {
      if (line && line.length + word.length + 1 > maxWidth) {
        lines.push(line);
        line = "";
      }
      while (word.length > maxWidth) {
        if (line) {
          lines.push(line);
          line = "";
        }
        lines.push(word.slice(0, maxWidth));
        word = word.slice(maxWidth);
      }
      line = line ? `${line} ${word}` : word;
    }
    lines.push(line);
  }
  return lines;
}

export function drawWelcomeScreen(display: GameDisplay): void {
  clearScreen(display);
  drawCenteredRow(display, 13, "WELCOME TO VAMPIRE AMNESIA", WHITE);
  drawCenteredRow(display, 20, "Press any key to start", WHITE);
}

export function drawInventoryScreen(
  display: GameDisplay,
  player: Player,
  turn: number,
  items: BaseItem[],
): void {
  clearScreen(display);
  drawPlayerStatusBar(display, player, turn);
  drawRow(display, 1, "Inventory", WHITE, BLACK);
  drawRow(display, 2, "=".repeat(VIEWPORT_WIDTH), WHITE, BLACK);

  getInventoryEntries(items).forEach((entry, index) => {
    drawRow(
      display,
      index + 3,
      `(${entry.key}) ${entry.name} x${entry.count}`,
      WHITE,
      BLACK,
    );
  });
}

export function drawGame(
  display: GameDisplay,
  state: GameRenderState,
  exploredCells: Set<number> = new Set<number>(),
): void {
  const { map, player, lookCursor } = state;
  const visibleCells = findVisibleCells(map, player, exploredCells);
  const viewport = getViewportOffset(map, player);

  drawStatusBar(display, state);
  drawTerrain(display, map, viewport, visibleCells, exploredCells);
  drawCreatures(display, state.creatures, map, viewport, visibleCells);
  drawGroundItems(display, state.groundItems ?? [], map, viewport, visibleCells);
  drawPlayer(display, player, viewport);
  if (lookCursor) {
    drawLookCursor(display, state, viewport, visibleCells, exploredCells);
  }
  drawRow(display, SEPARATOR_ROW, "=".repeat(VIEWPORT_WIDTH), WHITE, BLACK);
  drawBottomPanel(display, state);
}

function findVisibleCells(
  map: GameMap,
  player: Player,
  exploredCells: Set<number>,
): Set<number> {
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
  return visibleCells;
}

function drawStatusBar(display: GameDisplay, state: GameRenderState): void {
  if (state.lookCursor) {
    drawRow(
      display,
      0,
      "Look Mode (move cursor with arrow keys)",
      BLACK,
      WHITE,
    );
    return;
  }

  drawPlayerStatusBar(display, state.player, state.turn);
}

function drawPlayerStatusBar(
  display: GameDisplay,
  player: Player,
  turn: number,
): void {
  const clock = formatGameTime(turn);
  const statusText = `TIME: ${clock}          HP: `;
  drawRow(display, 0, statusText, BLACK, WHITE);

  const isDay = isDaytime(turn);
  const clockBackground = isDay
    ? DAY_CLOCK_BACKGROUND
    : NIGHT_CLOCK_BACKGROUND;
  const clockForeground = isDay ? BLACK : WHITE;
  for (let index = 0; index < clock.length; index += 1) {
    display.draw(
      "TIME: ".length + index,
      0,
      clock[index],
      clockForeground,
      clockBackground,
    );
  }

  const healthRatio =
    player.maxHealth > 0
      ? Math.max(0, Math.min(1, player.health / player.maxHealth))
      : 0;
  const greenColumns = Math.round(healthRatio * HEALTH_BAR_WIDTH);
  const barStart = statusText.length;
  for (let column = 0; column < HEALTH_BAR_WIDTH; column += 1) {
    const color = column < greenColumns ? HEALTH_GREEN : HEALTH_RED;
    display.draw(barStart + column, 0, " ", color, color);
  }

  const healthText = `${player.health}/${player.maxHealth}`.slice(
    0,
    HEALTH_BAR_WIDTH,
  );
  const textStart =
    barStart + Math.floor((HEALTH_BAR_WIDTH - healthText.length) / 2);
  for (let index = 0; index < healthText.length; index += 1) {
    const column = textStart + index;
    const color = column - barStart < greenColumns ? HEALTH_GREEN : HEALTH_RED;
    display.draw(column, 0, healthText[index], WHITE, color);
  }
}

export function formatGameTime(turn: number): string {
  const secondsIntoDay = getSecondsIntoDay(turn);
  const hour24 = Math.floor(secondsIntoDay / 3600);
  const hour12 = hour24 % 12 || 12;
  const minutes = Math.floor((secondsIntoDay % 3600) / 60);
  const seconds = secondsIntoDay % 60;
  const period = hour24 < 12 ? "AM" : "PM";

  return `${String(hour12).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")} ${period}`;
}

function isDaytime(turn: number): boolean {
  const hour24 = Math.floor(getSecondsIntoDay(turn) / 3600);
  return hour24 >= DAY_START_HOUR && hour24 < NIGHT_START_HOUR;
}

function getSecondsIntoDay(turn: number): number {
  return (
    (GAME_START_TIME_SECONDS + (turn - 1) * GAME_SECONDS_PER_TURN) %
    SECONDS_PER_DAY
  );
}

function drawTerrain(
  display: GameDisplay,
  map: GameMap,
  viewport: { x: number; y: number },
  visibleCells: ReadonlySet<number>,
  exploredCells: ReadonlySet<number>,
): void {
  for (let x = 0; x < VIEWPORT_WIDTH; x += 1) {
    for (let y = 0; y < VIEWPORT_HEIGHT; y += 1) {
      const mapX = viewport.x + x;
      const mapY = viewport.y + y;
      const cell = map.cells[mapX]?.[mapY];
      const visibility =
        cell === undefined
          ? "unseen"
          : getCellVisibility(
              visibleCells,
              exploredCells,
              map.width,
              mapX,
              mapY,
            );
      const appearance = getTileAppearance(cell, visibility);
      display.draw(
        x,
        y + PLAY_AREA_TOP,
        appearance.glyph,
        appearance.foreground,
        BLACK,
      );
    }
  }
}

function drawCreatures(
  display: GameDisplay,
  creatures: Creature[],
  map: GameMap,
  viewport: { x: number; y: number },
  visibleCells: ReadonlySet<number>,
): void {
  for (const creature of creatures) {
    const screenX = creature.x - viewport.x;
    const screenY = creature.y - viewport.y;
    if (
      isInViewport(screenX, screenY) &&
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
}

function drawGroundItems(
  display: GameDisplay,
  groundItems: BaseItem[],
  map: GameMap,
  viewport: { x: number; y: number },
  visibleCells: ReadonlySet<number>,
): void {
  for (const item of groundItems) {
    const screenX = item.x - viewport.x;
    const screenY = item.y - viewport.y;
    if (
      isInViewport(screenX, screenY) &&
      visibleCells.has(item.y * map.width + item.x)
    ) {
      display.draw(screenX, screenY + PLAY_AREA_TOP, item.glyph, "#ffd54f", BLACK);
    }
  }
}

function isInViewport(screenX: number, screenY: number): boolean {
  return (
    screenX >= 0 &&
    screenX < VIEWPORT_WIDTH &&
    screenY >= 0 &&
    screenY < VIEWPORT_HEIGHT
  );
}

function drawPlayer(
  display: GameDisplay,
  player: Player,
  viewport: { x: number; y: number },
): void {
  display.draw(
    player.x - viewport.x,
    player.y - viewport.y + PLAY_AREA_TOP,
    player.glyph,
    WHITE,
    BLACK,
  );
}

function drawLookCursor(
  display: GameDisplay,
  state: GameRenderState,
  viewport: { x: number; y: number },
  visibleCells: ReadonlySet<number>,
  exploredCells: ReadonlySet<number>,
): void {
  const { map, player, creatures, lookCursor } = state;
  if (!lookCursor) {
    return;
  }
  const { x, y } = lookCursor;
  const cell = map.cells[x]?.[y];
  const visibility =
    cell === undefined
      ? "unseen"
      : getCellVisibility(visibleCells, exploredCells, map.width, x, y);
  const tile = getTileAppearance(cell, visibility);
  const creature = creatures.find(
    (candidate) =>
      candidate.x === x &&
      candidate.y === y &&
      visibleCells.has(candidate.y * map.width + candidate.x),
  );
  const item = (state.groundItems ?? []).find(
    (candidate) =>
      candidate.x === x &&
      candidate.y === y &&
      visibleCells.has(candidate.y * map.width + candidate.x),
  );
  const glyph =
    player.x === x && player.y === y
      ? player.glyph
      : item?.glyph ?? creature?.glyph ?? tile.glyph;

  display.draw(
    x - viewport.x,
    y - viewport.y + PLAY_AREA_TOP,
    glyph,
    BLACK,
    WHITE,
  );
}

function drawBottomPanel(display: GameDisplay, state: GameRenderState): void {
  if (state.lookCursor) {
    drawLookInformation(display, state, state.lookCursor);
    return;
  }

  drawLogMessages(display, state.turn, state.logMessages);
}

function drawLookInformation(
  display: GameDisplay,
  state: GameRenderState,
  cursor: { x: number; y: number },
): void {
  const { x, y } = cursor;
  const item = (state.groundItems ?? []).find(
    (candidate) => candidate.x === x && candidate.y === y,
  );
  const creature = state.creatures.find(
    (candidate) => candidate.x === x && candidate.y === y,
  );
  const creatureDescription =
    state.player.x === x && state.player.y === y
      ? "it's you"
      : creature?.name ?? "none";
  const cell = state.map.cells[x]?.[y];
  drawRow(display, LOG_START_ROW, `Item: ${item?.name ?? "none"}`, WHITE, BLACK);
  drawRow(
    display,
    LOG_START_ROW + 1,
    `Creature: ${creatureDescription}`,
    WHITE,
    BLACK,
  );
  drawRow(
    display,
    LOG_START_ROW + 2,
    `Landscape: ${getLandscapeName(cell)}`,
    WHITE,
    BLACK,
  );
  drawRow(display, LOG_START_ROW + 3, "", WHITE, BLACK);
}

function drawLogMessages(
  display: GameDisplay,
  turn: number,
  logMessages: LogMessage[],
): void {
  for (let index = 0; index < LOG_LINE_COUNT; index += 1) {
    const message = logMessages[index];
    if (!message) {
      drawRow(display, LOG_START_ROW + index, "", WHITE, BLACK);
      continue;
    }

    for (let column = 0; column < VIEWPORT_WIDTH; column += 1) {
      display.draw(
        column,
        LOG_START_ROW + index,
        message.text[column] ?? " ",
        getLogMessageColor(message, turn, column),
        BLACK,
      );
    }
  }
}

function getLandscapeName(cell: MapCell | undefined): string {
  switch (cell) {
    case FLOOR:
      return "dirt";
    case WALL:
      return "wall";
    case LOW_GRASS:
      return "low grass";
    case TALL_GRASS:
      return "tall grass";
    case SHRUB:
      return "shrub";
    case TREE:
      return "tree";
    default:
      return "unknown";
  }
}

function getTileAppearance(
  cell: MapCell | undefined,
  visibility: CellVisibility,
): { glyph: string; foreground: string } {
  if (cell === undefined || visibility === "unseen") {
    return { glyph: " ", foreground: BLACK };
  }

  const appearance = TILE_APPEARANCE[cell];
  if (visibility === "visible") {
    return appearance;
  }
  return {
    glyph: appearance.glyph,
    foreground: darkenColor(appearance.foreground),
  };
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

function clearScreen(display: GameDisplay): void {
  for (let y = 0; y < DISPLAY_HEIGHT; y += 1) {
    drawRow(display, y, "", WHITE, BLACK);
  }
}

function drawCenteredRow(
  display: GameDisplay,
  y: number,
  text: string,
  foreground: string,
): void {
  const x = Math.max(Math.floor((VIEWPORT_WIDTH - text.length) / 2), 0);
  for (let index = 0; index < text.length && x + index < VIEWPORT_WIDTH; index += 1) {
    display.draw(x + index, y, text[index], foreground, BLACK);
  }
}
