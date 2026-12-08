import * as ROT from "rot-js";
import { BUILD_NUMBER } from "./buildInfo";
import {
  CAVE_ENTRANCE,
  DAY_START_HOUR,
  FLOOR,
  GAME_START_TIME_SECONDS,
  LOW_GRASS,
  LOG_LINE_COUNT,
  NIGHT_START_HOUR,
  PALETTE_TRANSITION_SECONDS,
  ROCK,
  SECONDS_PER_DAY,
  SHRUB,
  STAIRS_DOWN,
  STAIRS_UP,
  TREE,
  TALL_GRASS,
  VIEWPORT_HEIGHT,
  VIEWPORT_WIDTH,
  WALL,
} from "./constants";
import {
  DEV_TERMINAL_FONT_FAMILY,
  DEV_TERMINAL_FONT_SIZE,
  drawDevTerminal,
} from "./devTerminal";
import type { DevTerminalState } from "./devTerminal";
import { getInventoryEntries, getViewportOffset } from "./game";
import type {
  BaseItem,
  Creature,
  GameMap,
  LookCursorPosition,
  MapCell,
  Player,
} from "./model";
import { blocksMovementOrVision, getTileName } from "./map";
import { getLogMessageColor, LogMessage } from "./messageLog";
import {
  CAVE_PALETTE,
  DAY_PALETTE,
  NIGHT_PALETTE,
  interpolateGamePalette,
} from "./palette";
import type { ColorPair, GamePalette } from "./palette";
import { experienceRequiredForLevel } from "./progression";

const HEALTH_BAR_WIDTH = 10;
const PLAY_AREA_TOP = 1;
const SEPARATOR_ROW = PLAY_AREA_TOP + VIEWPORT_HEIGHT;
const LOG_START_ROW = SEPARATOR_ROW + 1;
export const FIELD_OF_VIEW_RADIUS = 20;
export const CAVE_FIELD_OF_VIEW_RADIUS = FIELD_OF_VIEW_RADIUS / 2;
const DISPLAY_HEIGHT = LOG_START_ROW + LOG_LINE_COUNT;
const GAME_FONT_FAMILY = "monospace";
const GAME_FONT_SIZE = 15;

const TILE_GLYPHS: Record<MapCell, string> = {
  [FLOOR]: ".",
  [WALL]: "#",
  [LOW_GRASS]: ",",
  [TALL_GRASS]: ";",
  [SHRUB]: "*",
  [TREE]: "T",
  [CAVE_ENTRANCE]: ">",
  [STAIRS_UP]: "<",
  [STAIRS_DOWN]: ">",
  [ROCK]: "o",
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
  exploredCells?: Set<number>;
  lookCursor?: LookCursorPosition;
  gameTimeSeconds: number;
  logMessages: LogMessage[];
  turn: number;
}

export interface GameRenderer {
  canvas: HTMLElement;
  render: (state: GameRenderState) => void;
  showWindow: (
    text: string,
    gameTimeSeconds: number,
  ) => void;
  showHelpScreen: (gameTimeSeconds: number) => void;
  showWelcomeScreen: () => void;
  showInventoryScreen: (
    player: Player,
    gameTimeSeconds: number,
    items: BaseItem[],
    selectedIndex: number,
    currentTileName?: string,
  ) => void;
  showDevTerminal: (
    terminal: DevTerminalState,
    gameTimeSeconds: number,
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
    fontFamily: GAME_FONT_FAMILY,
    fontSize: GAME_FONT_SIZE,
    forceSquareRatio: true,
  });
  const canvas = display.getContainer();

  if (!canvas) {
    throw new Error("rot.js could not create its display canvas.");
  }

  canvas.setAttribute("aria-label", "Vampire Amnesia game display");
  canvas.tabIndex = 0;
  const displayElement = canvas as HTMLCanvasElement;
  const canvasWidth = displayElement.width;
  const canvasHeight = displayElement.height;
  displayElement.style.width = `${canvasWidth}px`;
  displayElement.style.height = `${canvasHeight}px`;
  container.appendChild(canvas);

  const exploredCells = new Set<number>();
  let exploredMap: GameMap | undefined;
  let terminalFontActive = false;
  const setTerminalFont = (active: boolean): void => {
    if (terminalFontActive === active) {
      return;
    }
    terminalFontActive = active;
    if (active) {
      display.setOptions({
        fontFamily: DEV_TERMINAL_FONT_FAMILY,
        fontSize: DEV_TERMINAL_FONT_SIZE,
        forceSquareRatio: false,
      });
      const [width, height] = display.computeSize(canvasWidth, canvasHeight);
      display.setOptions({ width, height });
      return;
    }
    display.setOptions({
      width: VIEWPORT_WIDTH,
      height: DISPLAY_HEIGHT,
      fontFamily: GAME_FONT_FAMILY,
      fontSize: GAME_FONT_SIZE,
      forceSquareRatio: true,
    });
  };
  return {
    canvas,
    render: (state) => {
      setTerminalFont(false);
      if (!state.exploredCells && state.map !== exploredMap) {
        exploredCells.clear();
        exploredMap = state.map;
      }
      drawGame(display, state, state.exploredCells ?? exploredCells);
    },
    showWindow: (text, gameTimeSeconds) => {
      setTerminalFont(false);
      drawWindow(
        display,
        text,
        getPaletteForGameTime(gameTimeSeconds),
      );
    },
    showHelpScreen: (gameTimeSeconds) => {
      setTerminalFont(false);
      drawHelpScreen(display, gameTimeSeconds);
    },
    showWelcomeScreen: () => {
      setTerminalFont(false);
      drawWelcomeScreen(
        display,
        getPaletteForGameTime(GAME_START_TIME_SECONDS),
      );
    },
    showInventoryScreen: (
      player,
      gameTimeSeconds,
      items,
      selectedIndex,
      currentTileName,
    ) => {
      setTerminalFont(false);
      drawInventoryScreen(
        display,
        player,
        gameTimeSeconds,
        items,
        selectedIndex,
        currentTileName,
      );
    },
    showDevTerminal: (terminal, gameTimeSeconds) => {
      setTerminalFont(true);
      const options = display.getOptions();
      drawDevTerminal(
        display,
        terminal,
        getPaletteForGameTime(gameTimeSeconds),
        options.width,
        options.height,
      );
    },
  };
}

export function drawWindow(
  display: GameDisplay,
  text: string,
  palette: GamePalette,
): void {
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
        palette.window.border,
        palette.window.background,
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
        palette.window.foreground,
        palette.window.background,
      );
    }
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

export function drawWelcomeScreen(
  display: GameDisplay,
  palette: GamePalette,
): void {
  clearScreen(display, palette);
  drawCenteredRow(display, 13, "Vampire Amnesia", palette.welcome);
  drawCenteredRow(
    display,
    15,
    `Version ${BUILD_NUMBER}`,
    palette.welcome,
  );
  drawCenteredRow(
    display,
    20,
    "Press any key or gamepad button to start",
    palette.welcome,
  );
}

export function drawHelpScreen(
  display: GameDisplay,
  gameTimeSeconds: number,
): void {
  const palette = getPaletteForGameTime(gameTimeSeconds);
  clearScreen(display, palette);
  drawRow(
    display,
    0,
    "Help",
    palette.panel.foreground,
    palette.panel.background,
  );
  drawVersion(display, palette.panel);
  drawRow(
    display,
    1,
    "=".repeat(VIEWPORT_WIDTH),
    palette.separator.foreground,
    palette.separator.background,
  );

  const commands = [
    "Action                 Keyboard       Gamepad",
    "Start                  Any key        Any button",
    "Move/attack            Arrows         D-pad / left stick",
    "Wait                   .              R1 / RB",
    "Context action         > or <         R2 / RT",
    "Help                   h              Options / Start",
    "Inventory              i              Triangle / Y",
    "Look                   l              Square / X",
    "Inventory selection    Up/Down        D-pad / left stick",
    "Confirm/use            Enter          Cross / A",
    "Close                  Escape         Circle / B",
    "Restart after death    Enter or r     Cross / A",
  ];
  commands.forEach((command, index) => {
    drawRow(
      display,
      index + 2,
      command,
      palette.panel.foreground,
      palette.panel.background,
    );
  });
}

export function drawInventoryScreen(
  display: GameDisplay,
  player: Player,
  gameTimeSeconds: number,
  items: BaseItem[],
  selectedIndex: number = 0,
  currentTileName?: string,
): void {
  const palette = getPaletteForGameTime(gameTimeSeconds);
  clearScreen(display, palette);
  drawPlayerStatusBar(
    display,
    player,
    gameTimeSeconds,
    palette,
    currentTileName,
  );
  drawRow(
    display,
    1,
    "Inventory",
    palette.panel.foreground,
    palette.panel.background,
  );
  drawRow(
    display,
    2,
    "=".repeat(VIEWPORT_WIDTH),
    palette.panel.foreground,
    palette.panel.background,
  );

  getInventoryEntries(items).forEach((entry, index) => {
    const selected = index === selectedIndex;
    drawRow(
      display,
      index + 3,
      `${selected ? ">" : " "} ${entry.name} x${entry.count}`,
      selected ? palette.cursor.foreground : palette.panel.foreground,
      selected ? palette.cursor.background : palette.panel.background,
    );
  });
}

export function drawGame(
  display: GameDisplay,
  state: GameRenderState,
  exploredCells: Set<number> = new Set<number>(),
): void {
  const { map, player, lookCursor } = state;
  const uiPalette = getPaletteForGameTime(state.gameTimeSeconds);
  const palette: GamePalette =
    map.environment === "cave"
      ? { ...uiPalette, ...CAVE_PALETTE }
      : uiPalette;
  const visibleCells = findVisibleCells(
    map,
    player,
    exploredCells,
    map.environment === "cave"
      ? CAVE_FIELD_OF_VIEW_RADIUS
      : FIELD_OF_VIEW_RADIUS,
  );
  const viewport = getViewportOffset(map, player);

  drawStatusBar(display, state, uiPalette);
  drawTerrain(display, map, viewport, visibleCells, exploredCells, palette);
  drawCreatures(display, state.creatures, map, viewport, visibleCells, palette);
  drawGroundItems(
    display,
    state.groundItems ?? [],
    map,
    viewport,
    visibleCells,
    palette,
  );
  drawPlayer(display, player, viewport, palette);
  if (lookCursor) {
    drawLookCursor(
      display,
      state,
      viewport,
      visibleCells,
      exploredCells,
      palette,
    );
  }
  drawRow(
    display,
    SEPARATOR_ROW,
    "=".repeat(VIEWPORT_WIDTH),
    uiPalette.separator.foreground,
    uiPalette.separator.background,
  );
  drawBottomPanel(display, state, uiPalette);
}

function findVisibleCells(
  map: GameMap,
  player: Player,
  exploredCells: Set<number>,
  radius: number,
): Set<number> {
  const visibleCells = new Set<number>();
  const fov = new ROT.FOV.PreciseShadowcasting((x, y) => {
    if (x < 0 || x >= map.width || y < 0 || y >= map.height) {
      return false;
    }
    return !blocksMovementOrVision(map.cells[x][y]);
  });
  fov.compute(player.x, player.y, radius, (x, y) => {
    const index = y * map.width + x;
    visibleCells.add(index);
    exploredCells.add(index);
  });
  return visibleCells;
}

function drawStatusBar(
  display: GameDisplay,
  state: GameRenderState,
  palette: GamePalette,
): void {
  if (state.lookCursor) {
    drawRow(
      display,
      0,
      "Look Mode (arrows/D-pad/stick move; Esc/Circle/B return)",
      palette.statusBar.foreground,
      palette.statusBar.background,
    );
    return;
  }

  drawPlayerStatusBar(
    display,
    state.player,
    state.gameTimeSeconds,
    palette,
    getTileName(state.map.cells[state.player.x]?.[state.player.y]),
  );
}

function drawPlayerStatusBar(
  display: GameDisplay,
  player: Player,
  gameTimeSeconds: number,
  palette: GamePalette,
  currentTileName?: string,
): void {
  const clock = formatGameClock(gameTimeSeconds);
  const nextLevelExperience = experienceRequiredForLevel(player.level + 1);
  const statusText =
    `TIME: ${clock}  L${player.level} XP:${player.experience}/${nextLevelExperience}  HP: `;
  drawRow(
    display,
    0,
    statusText,
    palette.statusBar.foreground,
    palette.statusBar.background,
  );

  for (let index = 0; index < clock.length; index += 1) {
    display.draw(
      "TIME: ".length + index,
      0,
      clock[index],
      palette.statusBar.clock.foreground,
      palette.statusBar.clock.background,
    );
  }

  const healthRatio =
    player.maxHealth > 0
      ? Math.max(0, Math.min(1, player.health / player.maxHealth))
      : 0;
  const greenColumns = Math.round(healthRatio * HEALTH_BAR_WIDTH);
  const barStart = statusText.length;
  for (let column = 0; column < HEALTH_BAR_WIDTH; column += 1) {
    const colors =
      column < greenColumns
        ? palette.statusBar.health.healthy
        : palette.statusBar.health.damaged;
    display.draw(
      barStart + column,
      0,
      " ",
      colors.background,
      colors.background,
    );
  }

  const healthText = `${player.health}/${player.maxHealth}`.slice(
    0,
    HEALTH_BAR_WIDTH,
  );
  const textStart =
    barStart + Math.floor((HEALTH_BAR_WIDTH - healthText.length) / 2);
  for (let index = 0; index < healthText.length; index += 1) {
    const column = textStart + index;
    const colors =
      column - barStart < greenColumns
        ? palette.statusBar.health.healthy
        : palette.statusBar.health.damaged;
    display.draw(
      column,
      0,
      healthText[index],
      colors.foreground,
      colors.background,
    );
  }
  if (currentTileName) {
    const start = VIEWPORT_WIDTH - currentTileName.length;
    for (let index = 0; index < currentTileName.length; index += 1) {
      display.draw(
        start + index,
        0,
        currentTileName[index],
        palette.statusBar.foreground,
        palette.statusBar.background,
      );
    }
  }
}

export function formatGameTime(gameTimeSeconds: number): string {
  const secondsIntoDay = getSecondsIntoDay(gameTimeSeconds);
  const hour24 = Math.floor(secondsIntoDay / 3600);
  const hour12 = hour24 % 12 || 12;
  const minutes = Math.floor((secondsIntoDay % 3600) / 60);
  const seconds = secondsIntoDay % 60;
  const period = hour24 < 12 ? "AM" : "PM";

  return `${String(hour12).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")} ${period}`;
}

export function formatGameClock(gameTimeSeconds: number): string {
  const secondsIntoDay = getSecondsIntoDay(gameTimeSeconds);
  const dayStart = DAY_START_HOUR * 60 * 60;
  const nightStart = NIGHT_START_HOUR * 60 * 60;
  const icon =
    secondsIntoDay >= dayStart && secondsIntoDay < nightStart ? "☀" : "☾";

  return `${formatGameTime(gameTimeSeconds)} ${icon}`;
}

export function getPaletteForGameTime(gameTimeSeconds: number): GamePalette {
  const secondsIntoDay = getSecondsIntoDay(gameTimeSeconds);
  const dayStart = DAY_START_HOUR * 60 * 60;
  const nightStart = NIGHT_START_HOUR * 60 * 60;

  if (secondsIntoDay >= dayStart && secondsIntoDay <= nightStart) {
    if (secondsIntoDay < nightStart - PALETTE_TRANSITION_SECONDS) {
      return DAY_PALETTE;
    }
    const dayAmount =
      (nightStart - secondsIntoDay) / PALETTE_TRANSITION_SECONDS;
    if (dayAmount === 0) {
      return NIGHT_PALETTE;
    }
    if (dayAmount === 1) {
      return DAY_PALETTE;
    }
    return interpolateGamePalette(NIGHT_PALETTE, DAY_PALETTE, dayAmount);
  }

  const dawnStart = dayStart - PALETTE_TRANSITION_SECONDS;
  if (secondsIntoDay >= dawnStart && secondsIntoDay < dayStart) {
    const dayAmount =
      (secondsIntoDay - dawnStart) / PALETTE_TRANSITION_SECONDS;
    if (dayAmount === 0) {
      return NIGHT_PALETTE;
    }
    return interpolateGamePalette(NIGHT_PALETTE, DAY_PALETTE, dayAmount);
  }

  return NIGHT_PALETTE;
}

function getSecondsIntoDay(gameTimeSeconds: number): number {
  return (
    (gameTimeSeconds % SECONDS_PER_DAY) + SECONDS_PER_DAY
  ) % SECONDS_PER_DAY;
}

function drawTerrain(
  display: GameDisplay,
  map: GameMap,
  viewport: { x: number; y: number },
  visibleCells: ReadonlySet<number>,
  exploredCells: ReadonlySet<number>,
  palette: GamePalette,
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
      const appearance = getTileAppearance(cell, visibility, palette);
      display.draw(
        x,
        y + PLAY_AREA_TOP,
        appearance.glyph,
        appearance.foreground,
        appearance.background,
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
  palette: GamePalette,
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
        palette.entities.creature.foreground,
        palette.entities.creature.background,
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
  palette: GamePalette,
): void {
  for (const item of groundItems) {
    const screenX = item.x - viewport.x;
    const screenY = item.y - viewport.y;
    if (
      isInViewport(screenX, screenY) &&
      visibleCells.has(item.y * map.width + item.x)
    ) {
      display.draw(
        screenX,
        screenY + PLAY_AREA_TOP,
        item.glyph,
        palette.entities.item.foreground,
        palette.entities.item.background,
      );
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
  palette: GamePalette,
): void {
  display.draw(
    player.x - viewport.x,
    player.y - viewport.y + PLAY_AREA_TOP,
    player.glyph,
    palette.entities.player.foreground,
    palette.entities.player.background,
  );
}

function drawLookCursor(
  display: GameDisplay,
  state: GameRenderState,
  viewport: { x: number; y: number },
  visibleCells: ReadonlySet<number>,
  exploredCells: ReadonlySet<number>,
  palette: GamePalette,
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
  const tile = getTileAppearance(cell, visibility, palette);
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
    palette.cursor.foreground,
    palette.cursor.background,
  );
}

function drawBottomPanel(
  display: GameDisplay,
  state: GameRenderState,
  palette: GamePalette,
): void {
  if (state.lookCursor) {
    drawLookInformation(display, state, state.lookCursor, palette);
    return;
  }

  drawLogMessages(display, state.turn, state.logMessages, palette);
}

function drawLookInformation(
  display: GameDisplay,
  state: GameRenderState,
  cursor: { x: number; y: number },
  palette: GamePalette,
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
  const { foreground, background } = palette.panel;
  drawRow(
    display,
    LOG_START_ROW,
    `Item: ${item?.name ?? "none"}`,
    foreground,
    background,
  );
  drawRow(
    display,
    LOG_START_ROW + 1,
    `Creature: ${creatureDescription}`,
    foreground,
    background,
  );
  drawRow(
    display,
    LOG_START_ROW + 2,
    `Landscape: ${getTileName(cell)}`,
    foreground,
    background,
  );
  for (let index = 3; index < LOG_LINE_COUNT; index += 1) {
    drawRow(
      display,
      LOG_START_ROW + index,
      "",
      foreground,
      background,
    );
  }
}

function drawLogMessages(
  display: GameDisplay,
  turn: number,
  logMessages: LogMessage[],
  palette: GamePalette,
): void {
  for (let index = 0; index < LOG_LINE_COUNT; index += 1) {
    const message = logMessages[index];
    if (!message) {
      drawRow(
        display,
        LOG_START_ROW + index,
        "",
        palette.messages.bright,
        palette.messages.background,
      );
      continue;
    }

    for (let column = 0; column < VIEWPORT_WIDTH; column += 1) {
      display.draw(
        column,
        LOG_START_ROW + index,
        message.text[column] ?? " ",
        getLogMessageColor(message, turn, palette.messages, column),
        palette.messages.background,
      );
    }
  }
}

function getTileAppearance(
  cell: MapCell | undefined,
  visibility: CellVisibility,
  palette: GamePalette,
): { glyph: string } & ColorPair {
  if (cell === undefined || visibility === "unseen") {
    return { glyph: " ", ...palette.terrain.unseen };
  }

  return {
    glyph: TILE_GLYPHS[cell],
    foreground: palette.terrain[visibility][cell],
    background: palette.terrain.background,
  };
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

function clearScreen(display: GameDisplay, palette: GamePalette): void {
  for (let y = 0; y < DISPLAY_HEIGHT; y += 1) {
    drawRow(
      display,
      y,
      "",
      palette.screen.foreground,
      palette.screen.background,
    );
  }
}

function drawCenteredRow(
  display: GameDisplay,
  y: number,
  text: string,
  colors: ColorPair,
): void {
  const x = Math.max(Math.floor((VIEWPORT_WIDTH - text.length) / 2), 0);
  for (let index = 0; index < text.length && x + index < VIEWPORT_WIDTH; index += 1) {
    display.draw(
      x + index,
      y,
      text[index],
      colors.foreground,
      colors.background,
    );
  }
}

function drawVersion(display: GameDisplay, colors: ColorPair): void {
  const text = `Version ${BUILD_NUMBER}`;
  const visibleText = text.slice(-VIEWPORT_WIDTH);
  const x = VIEWPORT_WIDTH - visibleText.length;
  for (let index = 0; index < visibleText.length; index += 1) {
    display.draw(
      x + index,
      0,
      visibleText[index],
      colors.foreground,
      colors.background,
    );
  }
}
