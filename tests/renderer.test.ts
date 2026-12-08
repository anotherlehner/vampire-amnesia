import { describe, expect, it } from "vitest";
import { BUILD_NUMBER } from "../src/buildInfo";
import {
  DAY_START_HOUR,
  FLOOR,
  GAME_START_TIME_SECONDS,
  LOW_GRASS,
  LOG_LINE_COUNT,
  NIGHT_START_HOUR,
  PALETTE_TRANSITION_SECONDS,
  ROCK,
  SECONDS_PER_DAY,
  STAIRS_DOWN,
  STAIRS_UP,
  TREE,
  TALL_GRASS,
  VIEWPORT_HEIGHT,
  VIEWPORT_WIDTH,
  WALL,
} from "../src/constants";
import { createPlayer } from "../src/factory";
import type { GameMap } from "../src/model";
import {
  drawInventoryScreen,
  drawGame,
  drawHelpScreen,
  drawWindow,
  drawWelcomeScreen,
  CAVE_FIELD_OF_VIEW_RADIUS,
  FIELD_OF_VIEW_RADIUS,
  formatGameClock,
  formatGameTime,
  getPaletteForGameTime,
  GameDisplay,
} from "../src/renderer";
import {
  CAVE_PALETTE,
  DAY_PALETTE,
  NIGHT_PALETTE,
} from "../src/palette";

const secondsAt = (hour: number, minutes = 0): number =>
  (hour * 60 + minutes) * 60;

// SKIPPED test: keyboard startup, turn handling, and showWindow responses need
// a real canvas event target; mocking ROT's browser display would be overly complex.
interface DrawCall {
  x: number;
  y: number;
  glyph: string;
  foreground: string;
  background: string;
}

class RecordingDisplay implements GameDisplay {
  calls: DrawCall[] = [];

  draw(
    x: number,
    y: number,
    glyph: string,
    foreground: string,
    background: string,
  ): void {
    this.calls.push({ x, y, glyph, foreground, background });
  }
}

function createTestMap(width = 100, height = 100): GameMap {
  const cells = Array.from({ length: width }, (_, x) =>
    Array.from({ length: height }, (_, y) =>
      x === 0 || y === 0 || x === width - 1 || y === height - 1
        ? WALL
        : FLOOR,
    ),
  );
  return { width, height, cells };
}

describe("drawGame", () => {
  it("draws centered text in a bordered daytime window", () => {
    const display = new RecordingDisplay();
    drawWindow(display, "You died. Press r to restart.", DAY_PALETTE);

    const rows = new Map<number, DrawCall[]>();
    for (const call of display.calls) {
      const row = rows.get(call.y) ?? [];
      row.push(call);
      rows.set(call.y, row);
    }
    const firstRow = [...rows.values()][0].sort((a, b) => a.x - b.x);
    const borderY = Math.min(...rows.keys());
    const textY = borderY + 1;
    const text = [...new Map(
      (rows.get(textY) ?? []).map(({ x, glyph }) => [x, glyph]),
    ).entries()]
      .sort(([firstX], [secondX]) => firstX - secondX)
      .map(([, glyph]) => glyph)
      .join("");

    expect(firstRow.map(({ glyph }) => glyph).join("")).toMatch(/^\+-+\+$/);
    expect(text).toContain("You died. Press r to restart.");
    expect(
      firstRow.every(
        ({ background }) => background === DAY_PALETTE.window.background,
      ),
    ).toBe(true);
    expect(rows.size).toBe(3);
  });

  it("wraps multiline and long words inside the window border", () => {
    const display = new RecordingDisplay();
    const longWord = "A".repeat(VIEWPORT_WIDTH);
    drawWindow(display, `First line\n${longWord}`, DAY_PALETTE);

    const rows = new Map<number, Map<number, string>>();
    for (const { x, y, glyph } of display.calls) {
      const row = rows.get(y) ?? new Map<number, string>();
      row.set(x, glyph);
      rows.set(y, row);
    }
    const textRows = [...rows.entries()]
      .sort(([firstY], [secondY]) => firstY - secondY)
      .slice(1, -1)
      .map(([, row]) =>
        [...row.entries()]
          .sort(([firstX], [secondX]) => firstX - secondX)
          .map(([, glyph]) => glyph)
          .join("")
          .slice(1, -1)
          .trim(),
      );

    expect(textRows).toEqual([
      "First line",
      "A".repeat(VIEWPORT_WIDTH - 4),
      "A".repeat(4),
    ]);
  });

  it("prompts the player to use a key or gamepad button to start", () => {
    const display = new RecordingDisplay();
    drawWelcomeScreen(display, NIGHT_PALETTE);

    const renderedText = display.calls
      .filter(({ y }) => [13, 15, 20].includes(y))
      .map(({ glyph }) => glyph)
      .join("");

    expect(renderedText).toContain("Vampire Amnesia");
    expect(renderedText).toContain(`Version ${BUILD_NUMBER}`);
    expect(renderedText).toContain("Press any key or gamepad button to start");
  });

  it("lists the key commands on the help screen", () => {
    const display = new RecordingDisplay();
    drawHelpScreen(display, GAME_START_TIME_SECONDS);

    const rowText = (y: number): string => {
      const row = new Map<number, string>();
      for (const call of display.calls.filter((candidate) => candidate.y === y)) {
        row.set(call.x, call.glyph);
      }
      return [...row.entries()]
        .sort(([firstX], [secondX]) => firstX - secondX)
        .map(([, glyph]) => glyph)
        .join("")
        .trimEnd();
    };

    const version = `Version ${BUILD_NUMBER}`;
    expect(rowText(0)).toBe(
      "Help".padEnd(VIEWPORT_WIDTH - version.length) + version,
    );
    expect(rowText(1)).toBe("=".repeat(VIEWPORT_WIDTH));
    expect(rowText(2)).toBe("Action                 Keyboard       Gamepad");
    expect(rowText(3)).toBe("Start                  Any key        Any button");
    expect(rowText(4)).toBe(
      "Move/attack            Arrows         D-pad / left stick",
    );
    expect(rowText(10)).toBe(
      "Inventory selection    Up/Down        D-pad / left stick",
    );
    expect(rowText(11)).toBe(
      "Confirm/use            Enter          Cross / A",
    );
    expect(rowText(13)).toBe(
      "Restart after death    Enter or r     Cross / A",
    );
  });

  it("lists inventory items and gives the return control", () => {
    const display = new RecordingDisplay();
    const player = createPlayer(createTestMap());
    player.health = 20;
    drawInventoryScreen(
      display,
      player,
      GAME_START_TIME_SECONDS + 6 * 60 + 50,
      [
        { name: "health potion", glyph: "!", x: 1, y: 1 },
        { name: "health potion", glyph: "!", x: 2, y: 2 },
      ],
    );
    const rowText = (y: number): string =>
      [...new Map(
        display.calls
          .filter((call) => call.y === y)
          .map(({ x, glyph }) => [x, glyph]),
      ).entries()]
        .sort(([firstX], [secondX]) => firstX - secondX)
        .map(([, glyph]) => glyph)
        .join("");
    expect(rowText(0)).toContain("TIME: 08:06:50 PM");
    expect(rowText(0)).not.toContain("TICK:");
    expect(rowText(0)).toContain("HP:");
    expect(rowText(0)).toContain("20/20");
    expect(rowText(0)).toContain("L1 XP:0/20");
    expect(
      display.calls
        .filter(({ x, y }) => x === "TIME: ".length && y === 0)
        .slice(-1)[0]?.background,
    ).toBe("#800080");
    expect(rowText(1).trimEnd()).toBe("Inventory");
    expect(rowText(2)).toBe("=".repeat(VIEWPORT_WIDTH));
    expect(rowText(3).trimEnd()).toBe("> health potion x2");
    expect(
      display.calls
        .filter(({ x, y }) => x === 0 && y === 3)
        .slice(-1)[0]?.background,
    ).toBe("#e6d9ff");
  });

  it("formats elapsed game time as a 12-hour clock", () => {
    expect(formatGameTime(GAME_START_TIME_SECONDS)).toBe("08:00:00 PM");
    expect(formatGameTime(GAME_START_TIME_SECONDS + 10)).toBe("08:00:10 PM");
    expect(formatGameTime(secondsAt(DAY_START_HOUR))).toBe("06:00:00 AM");
    expect(formatGameTime(secondsAt(DAY_START_HOUR + 2))).toBe("08:00:00 AM");
    expect(formatGameTime(secondsAt(NIGHT_START_HOUR))).toBe("06:00:00 PM");
    expect(formatGameTime(SECONDS_PER_DAY + GAME_START_TIME_SECONDS)).toBe(
      "08:00:00 PM",
    );
  });

  it("renders a sun during the day and a moon at night", () => {
    const display = new RecordingDisplay();
    const player = createPlayer(createTestMap());
    const renderedClockAt = (gameTimeSeconds: number): DrawCall[] => {
      display.calls = [];
      drawInventoryScreen(display, player, gameTimeSeconds, []);
      return display.calls.filter(
        ({ x, y }) =>
          y === 0 &&
          x >= "TIME: ".length &&
          x < `TIME: ${formatGameClock(gameTimeSeconds)}`.length,
      );
    };

    expect(formatGameClock(secondsAt(DAY_START_HOUR) - 60)).toMatch(/ ☾$/);
    expect(formatGameClock(secondsAt(DAY_START_HOUR))).toMatch(/ ☀$/);
    expect(formatGameClock(secondsAt(NIGHT_START_HOUR) - 1)).toMatch(/ ☀$/);
    expect(formatGameClock(secondsAt(NIGHT_START_HOUR))).toMatch(/ ☾$/);
    expect(
      formatGameClock(SECONDS_PER_DAY + secondsAt(DAY_START_HOUR)),
    ).toMatch(/ ☀$/);
    expect(
      renderedClockAt(secondsAt(DAY_START_HOUR + 2)).slice(-1)[0],
    ).toMatchObject({
      glyph: "☀",
      foreground: DAY_PALETTE.statusBar.clock.foreground,
      background: DAY_PALETTE.statusBar.clock.background,
    });
    expect(renderedClockAt(GAME_START_TIME_SECONDS).slice(-1)[0]).toMatchObject({
      glyph: "☾",
      foreground: NIGHT_PALETTE.statusBar.clock.foreground,
      background: NIGHT_PALETTE.statusBar.clock.background,
    });
  });

  it("uses the configured daytime and nighttime palettes", () => {
    const display = new RecordingDisplay();
    const player = createPlayer(createTestMap());
    const clockBackgroundAt = (gameTimeSeconds: number): string | undefined => {
      display.calls = [];
      drawInventoryScreen(display, player, gameTimeSeconds, []);
      return display.calls
        .filter(({ x, y }) => x === "TIME: ".length && y === 0)
        .slice(-1)[0]?.background;
    };

    expect(clockBackgroundAt(GAME_START_TIME_SECONDS)).toBe("#800080");
    expect(clockBackgroundAt(secondsAt(DAY_START_HOUR))).toBe(
      DAY_PALETTE.statusBar.clock.background,
    );
    expect(clockBackgroundAt(secondsAt(NIGHT_START_HOUR))).toBe("#800080");
    expect(getPaletteForGameTime(secondsAt(DAY_START_HOUR))).toBe(DAY_PALETTE);
    expect(getPaletteForGameTime(GAME_START_TIME_SECONDS)).toBe(NIGHT_PALETTE);
  });

  it("smoothly transitions for 30 minutes before dawn and dusk", () => {
    const dawnStart =
      secondsAt(DAY_START_HOUR) - PALETTE_TRANSITION_SECONDS;
    const duskStart =
      secondsAt(NIGHT_START_HOUR) - PALETTE_TRANSITION_SECONDS;
    const brightness = (color: string): number => {
      const red = Number.parseInt(color.slice(1, 3), 16);
      const green = Number.parseInt(color.slice(3, 5), 16);
      const blue = Number.parseInt(color.slice(5, 7), 16);
      return red * 0.2126 + green * 0.7152 + blue * 0.0722;
    };

    expect(getPaletteForGameTime(dawnStart - 60)).toBe(NIGHT_PALETTE);
    expect(getPaletteForGameTime(dawnStart)).toBe(NIGHT_PALETTE);
    expect(getPaletteForGameTime(secondsAt(DAY_START_HOUR))).toBe(DAY_PALETTE);
    expect(getPaletteForGameTime(duskStart)).toBe(DAY_PALETTE);
    expect(getPaletteForGameTime(secondsAt(NIGHT_START_HOUR))).toBe(
      NIGHT_PALETTE,
    );
    expect(
      getPaletteForGameTime(SECONDS_PER_DAY + secondsAt(DAY_START_HOUR)),
    ).toBe(DAY_PALETTE);

    const dawn = getPaletteForGameTime(
      dawnStart + PALETTE_TRANSITION_SECONDS / 2,
    );
    const dusk = getPaletteForGameTime(
      duskStart + PALETTE_TRANSITION_SECONDS / 2,
    );
    expect(dawn).toEqual(dusk);
    expect(dawn.screen.background).toBe("#847c6d");
    expect(dawn).not.toBe(NIGHT_PALETTE);
    expect(dawn).not.toBe(DAY_PALETTE);

    const transitionFractions = [1 / 6, 1 / 2, 5 / 6];
    const dawnBrightness = transitionFractions.map((fraction) =>
      brightness(
        getPaletteForGameTime(
          dawnStart + PALETTE_TRANSITION_SECONDS * fraction,
        ).screen.background,
      )
    );
    const duskBrightness = transitionFractions.map((fraction) =>
      brightness(
        getPaletteForGameTime(
          duskStart + PALETTE_TRANSITION_SECONDS * fraction,
        ).screen.background,
      )
    );
    expect(dawnBrightness[0]).toBeLessThan(dawnBrightness[1]);
    expect(dawnBrightness[1]).toBeLessThan(dawnBrightness[2]);
    expect(duskBrightness[0]).toBeGreaterThan(duskBrightness[1]);
    expect(duskBrightness[1]).toBeGreaterThan(duskBrightness[2]);
  });

  it("renders the blended palette throughout the interface", () => {
    const display = new RecordingDisplay();
    const player = createPlayer(createTestMap());
    const gameTimeSeconds =
      secondsAt(DAY_START_HOUR) - PALETTE_TRANSITION_SECONDS / 2;
    const palette = getPaletteForGameTime(gameTimeSeconds);

    drawInventoryScreen(display, player, gameTimeSeconds, [
      { name: "health potion", glyph: "!", x: 0, y: 0 },
    ]);

    expect(
      display.calls
        .filter(({ x, y }) => x === 0 && y === 0)
        .slice(-1)[0],
    ).toMatchObject({
      foreground: palette.statusBar.foreground,
      background: palette.statusBar.background,
    });
    expect(
      display.calls
        .filter(({ x, y }) => x === "TIME: ".length && y === 0)
        .slice(-1)[0]?.background,
    ).toBe(palette.statusBar.clock.background);
    expect(
      display.calls
        .filter(({ x, y }) => x === 0 && y === 3)
        .slice(-1)[0]?.background,
    ).toBe(palette.cursor.background);
  });

  it("draws the HUD, terrain, player, and five log rows", () => {
    const display = new RecordingDisplay();
    const map = createTestMap(6, 6);
    const player = createPlayer(map);

    drawGame(display, {
      map,
      player,
      creatures: [{
        x: 1,
        y: 1,
        glyph: "m",
        name: "Monkey",
        health: 10,
        maxHealth: 10,
        damage: 1,
        level: 1,
        skills: [{ name: "monkey-skill" }],
        ai: {
          type: "monkey" as const,
          originX: 1,
          originY: 1,
          hostile: false,
        },
      }],
      groundItems: [{ name: "health potion", glyph: "!", x: 4, y: 3 }],
      gameTimeSeconds: GAME_START_TIME_SECONDS,
      turn: 1,
      logMessages: [{ text: "Welcome", turn: 1 }],
    });

    expect(LOG_LINE_COUNT).toBe(5);
    expect(display.calls).toContainEqual({
      x: 0,
      y: 0,
      glyph: "T",
      foreground: NIGHT_PALETTE.statusBar.foreground,
      background: NIGHT_PALETTE.statusBar.background,
    });
    expect(
      display.calls.some(
        ({ glyph, foreground }) =>
          glyph === "." &&
          foreground === NIGHT_PALETTE.terrain.visible[FLOOR],
      ),
    ).toBe(true);
    expect(
      display.calls.some(
        ({ glyph, foreground }) =>
          glyph === "@" &&
          foreground === NIGHT_PALETTE.entities.player.foreground,
      ),
    ).toBe(true);
    expect(
      display.calls.some(
        ({ glyph, foreground }) =>
          glyph === "m" &&
          foreground === NIGHT_PALETTE.entities.creature.foreground,
      ),
    ).toBe(true);
    expect(display.calls).toContainEqual({
      x: 4,
      y: 4,
      glyph: "!",
      foreground: NIGHT_PALETTE.entities.item.foreground,
      background: NIGHT_PALETTE.entities.item.background,
    });
    expect(
      display.calls.some(
        ({ y, glyph }) => y === VIEWPORT_HEIGHT + 2 && glyph === "W",
      ),
    ).toBe(true);
    expect(
      display.calls.some(
        ({ y, glyph }) => y === VIEWPORT_HEIGHT + 6 && glyph === " ",
      ),
    ).toBe(true);
  });

  it("uses the daytime palette for the full game render", () => {
    const display = new RecordingDisplay();
    const map = createTestMap(6, 6);
    map.cells[2][1] = LOW_GRASS;
    const player = createPlayer(map);
    const state = {
      map,
      player,
      creatures: [{
        x: 1,
        y: 1,
        glyph: "G",
        name: "Gargoyle",
        health: 10,
        maxHealth: 10,
        damage: 6,
        level: 1,
        skills: [{ name: "gargoyle-skill" }],
        ai: {
          type: "gargoyle" as const,
          originX: 1,
          originY: 1,
          hostile: false,
        },
      }],
      groundItems: [{ name: "health potion", glyph: "!", x: 4, y: 3 }],
      gameTimeSeconds: secondsAt(DAY_START_HOUR),
      turn: 3601,
      logMessages: [
        { text: "Welcome", turn: 3601, kind: "welcome" as const },
      ],
    };

    drawGame(display, state);

    const callAt = (x: number, y: number): DrawCall | undefined =>
      display.calls
        .filter((call) => call.x === x && call.y === y)
        .slice(-1)[0];
    expect(callAt(2, 2)).toMatchObject({
      glyph: ",",
      foreground: DAY_PALETTE.terrain.visible[LOW_GRASS],
      background: DAY_PALETTE.terrain.background,
    });
    expect(callAt(1, 2)).toMatchObject({
      glyph: "G",
      foreground: DAY_PALETTE.entities.creature.foreground,
      background: DAY_PALETTE.entities.creature.background,
    });
    expect(callAt(player.x, player.y + 1)).toMatchObject({
      glyph: player.glyph,
      foreground: DAY_PALETTE.entities.player.foreground,
      background: DAY_PALETTE.entities.player.background,
    });
    expect(callAt(4, 4)).toMatchObject({
      glyph: "!",
      foreground: DAY_PALETTE.entities.item.foreground,
      background: DAY_PALETTE.entities.item.background,
    });
    expect(callAt("TIME: ".length, 0)?.background).toBe(
      DAY_PALETTE.statusBar.clock.background,
    );
    expect(callAt(0, VIEWPORT_HEIGHT + 2)?.foreground).toBe(
      DAY_PALETTE.messages.welcome,
    );
  });

  it("shows a ten-column health bar with green health and red damage", () => {
    const display = new RecordingDisplay();
    const map = createTestMap(6, 6);
    const player = createPlayer(map);
    const state = {
      map,
      player,
      creatures: [],
      gameTimeSeconds: GAME_START_TIME_SECONDS,
      turn: 1,
      logMessages: [],
    };

    const checkBar = (health: number, green: number, red: number): void => {
      player.health = health;
      display.calls = [];
      drawGame(display, state);
      const barStart =
        `TIME: ${formatGameClock(state.gameTimeSeconds)}  L1 XP:0/20  HP: `.length;
      const backgrounds = Array.from({ length: 10 }, (_, index) =>
        display.calls
          .filter(({ x, y }) => x === barStart + index && y === 0)
          .slice(-1)[0]?.background,
      );
      expect(
        backgrounds.filter(
          (background) =>
            background === NIGHT_PALETTE.statusBar.health.healthy.background,
        ),
      ).toHaveLength(green);
      expect(
        backgrounds.filter(
          (background) =>
            background === NIGHT_PALETTE.statusBar.health.damaged.background,
        ),
      ).toHaveLength(red);
      const status = [...new Map(
        display.calls
          .filter(({ y }) => y === 0)
          .map(({ x, glyph }) => [x, glyph]),
      ).entries()]
        .sort(([firstX], [secondX]) => firstX - secondX)
        .map(([, glyph]) => glyph)
        .join("");
      expect(status).toContain("HP:");
      expect(status).toContain(`${health}/${player.maxHealth}`);
    };

    checkBar(20, 10, 0);
    checkBar(10, 5, 5);
    checkBar(0, 0, 10);
  });

  it("right-aligns the player's current tile in the status bar", () => {
    const display = new RecordingDisplay();
    const map = createTestMap(6, 6);
    const player = createPlayer(map);
    map.cells[player.x][player.y] = LOW_GRASS;

    drawGame(display, {
      map,
      player,
      creatures: [],
      gameTimeSeconds: GAME_START_TIME_SECONDS,
      turn: 1,
      logMessages: [],
    });

    const status = [...new Map(
      display.calls
        .filter(({ y }) => y === 0)
        .map(({ x, glyph }) => [x, glyph]),
    ).entries()]
      .sort(([firstX], [secondX]) => firstX - secondX)
      .map(([, glyph]) => glyph)
      .join("");

    expect(status.endsWith("low grass")).toBe(true);
    expect(
      display.calls.filter(
        ({ y }) => y === 0,
      ).some(({ x, glyph }) =>
        x === VIEWPORT_WIDTH - "low grass".length && glyph === "l",
      ),
    ).toBe(true);
  });

  it("uses readable health-number contrast in both status-bar palettes", () => {
    const display = new RecordingDisplay();
    const player = createPlayer(createTestMap());
    const healthNumberAt = (
      gameTimeSeconds: number,
    ): DrawCall | undefined => {
      display.calls = [];
      drawInventoryScreen(display, player, gameTimeSeconds, []);
      const barStart =
        `TIME: ${formatGameClock(gameTimeSeconds)}  L1 XP:0/20  HP: `.length;
      return display.calls
        .filter(({ x, y }) => x === barStart + 2 && y === 0)
        .slice(-1)[0];
    };

    expect(healthNumberAt(GAME_START_TIME_SECONDS)).toMatchObject({
      foreground: NIGHT_PALETTE.statusBar.health.healthy.foreground,
      background: NIGHT_PALETTE.statusBar.health.healthy.background,
    });
    expect(healthNumberAt(secondsAt(DAY_START_HOUR))).toMatchObject({
      foreground: DAY_PALETTE.statusBar.health.healthy.foreground,
      background: DAY_PALETTE.statusBar.health.healthy.background,
    });
  });

  it("renders terrain and recent log messages with their colors", () => {
    const display = new RecordingDisplay();
    const map = createTestMap(6, 6);
    map.cells[1][1] = WALL;
    map.cells[2][1] = LOW_GRASS;
    map.cells[3][1] = TALL_GRASS;
    const player = createPlayer(map);

    drawGame(display, {
      map,
      player,
      creatures: [],
      gameTimeSeconds: GAME_START_TIME_SECONDS,
      turn: 5,
      logMessages: [
        { text: "newer", turn: 5 },
        { text: "older", turn: 1 },
      ],
    });

    expect(
      display.calls.some(
        ({ glyph, foreground }) =>
          glyph === "#" &&
          foreground === NIGHT_PALETTE.terrain.visible[WALL],
      ),
    ).toBe(true);
    expect(
      display.calls.some(
        ({ glyph, foreground }) =>
          glyph === "," &&
          foreground === NIGHT_PALETTE.terrain.visible[LOW_GRASS],
      ),
    ).toBe(true);
    expect(
      display.calls.some(
        ({ glyph, foreground }) =>
          glyph === ";" &&
          foreground === NIGHT_PALETTE.terrain.visible[TALL_GRASS],
      ),
    ).toBe(true);
    expect(
      display.calls.some(
        ({ y, glyph, foreground }) =>
          y === VIEWPORT_HEIGHT + 2 &&
          glyph === "n" &&
          foreground === NIGHT_PALETTE.messages.bright,
      ),
    ).toBe(true);
    expect(
      display.calls.some(
        ({ y, glyph, foreground }) =>
          y === VIEWPORT_HEIGHT + 3 &&
          glyph === "o" &&
          foreground === NIGHT_PALETTE.messages.dim,
      ),
    ).toBe(true);
  });

  it("colors welcome and combat messages while keeping pickups at the default", () => {
    const display = new RecordingDisplay();
    const map = createTestMap(6, 6);
    const player = createPlayer(map);
    const combatText = "You take 1 damage, Monkey takes 5 damage";

    drawGame(display, {
      map,
      player,
      creatures: [],
      gameTimeSeconds: GAME_START_TIME_SECONDS,
      turn: 1,
      logMessages: [
        { text: "Welcome to Vampire Amnesia", turn: 1, kind: "welcome" },
        { text: combatText, turn: 1, kind: "combat" },
        { text: "Picked up health potion", turn: 1 },
      ],
    });

    const colorAt = (row: number, column: number): string | undefined =>
      display.calls.find(
        ({ x, y }) => x === column && y === VIEWPORT_HEIGHT + row + 2,
      )?.foreground;

    expect(colorAt(0, 0)).toBe(NIGHT_PALETTE.messages.welcome);
    expect(colorAt(1, 0)).toBe(NIGHT_PALETTE.messages.combat);
    expect(colorAt(1, combatText.indexOf("1"))).toBe(
      NIGHT_PALETTE.messages.damage,
    );
    expect(colorAt(1, combatText.indexOf("5"))).toBe(
      NIGHT_PALETTE.messages.damage,
    );
    expect(colorAt(2, 0)).toBe(NIGHT_PALETTE.messages.bright);
  });

  it("shows descriptions and highlights the cursor in look mode", () => {
    const display = new RecordingDisplay();
    const map = createTestMap(6, 6);
    const player = createPlayer(map);
    const cursor = { x: player.x, y: player.y };
    map.cells[cursor.x][cursor.y] = LOW_GRASS;

    const state = {
      map,
      player,
      creatures: [
        {
          x: cursor.x,
          y: cursor.y,
          glyph: "m",
          name: "Monkey",
          health: 10,
          maxHealth: 10,
          damage: 1,
          level: 1,
          skills: [{ name: "monkey-skill" }],
          ai: {
            type: "monkey" as const,
            originX: cursor.x,
            originY: cursor.y,
            hostile: false,
          },
        },
      ],
      groundItems: [
        { name: "health potion", glyph: "!", x: cursor.x, y: cursor.y },
      ],
      gameTimeSeconds: GAME_START_TIME_SECONDS,
      turn: 8,
      logMessages: Array.from({ length: LOG_LINE_COUNT }, (_, index) => ({
        text: index === LOG_LINE_COUNT - 1 ? "Stale log" : "Message",
        turn: 8,
      })),
    };
    drawGame(display, state);
    display.calls = [];
    drawGame(display, { ...state, lookCursor: cursor });

    const rowText = (y: number): string =>
      display.calls
        .filter((call) => call.y === y)
        .sort((first, second) => first.x - second.x)
        .map(({ glyph }) => glyph)
        .join("");

    expect(rowText(0).trimEnd()).toBe(
      "Look Mode (arrows/D-pad/stick move; Esc/Circle/B return)",
    );
    expect(rowText(VIEWPORT_HEIGHT + 2).trimEnd()).toBe("Item: health potion");
    expect(rowText(VIEWPORT_HEIGHT + 3).trimEnd()).toBe("Creature: it's you");
    expect(rowText(VIEWPORT_HEIGHT + 4).trimEnd()).toBe("Landscape: low grass");
    expect(rowText(VIEWPORT_HEIGHT + 5).trim()).toBe("");
    expect(rowText(VIEWPORT_HEIGHT + 6).trim()).toBe("");
    expect(
      display.calls.some(
        ({ x, y, glyph }) =>
          x === 0 && y === VIEWPORT_HEIGHT + 6 && glyph === " ",
      ),
    ).toBe(true);
    expect(
      display.calls
        .filter(({ x, y }) => x === cursor.x && y === cursor.y + 1)
        .slice(-1)[0],
    ).toEqual({
      x: cursor.x,
      y: cursor.y + 1,
      glyph: player.glyph,
      foreground: NIGHT_PALETTE.cursor.foreground,
      background: NIGHT_PALETTE.cursor.background,
    });
  });

  it("shows current, explored, and unseen cells distinctly", () => {
    const display = new RecordingDisplay();
    const exploredCells = new Set<number>();
    const map = createTestMap(80, 50);
    const player = createPlayer(map);
    player.x = 20;
    player.y = 20;
    const state = {
      map,
      player,
      creatures: [],
      gameTimeSeconds: GAME_START_TIME_SECONDS,
      turn: 1,
      logMessages: [],
    };

    expect(FIELD_OF_VIEW_RADIUS).toBe(20);
    drawGame(display, state, exploredCells);
    player.x = 50;
    state.turn += 1;
    display.calls = [];
    drawGame(display, state, exploredCells);

    expect(
      display.calls.find(({ x, y }) => x === 0 && y === 18),
    ).toEqual({
      x: 0,
      y: 18,
      glyph: ".",
      foreground: NIGHT_PALETTE.terrain.explored[FLOOR],
      background: NIGHT_PALETTE.terrain.background,
    });
    expect(
      display.calls.find(({ x, y }) => x === 71 && y === 18),
    ).toEqual({
      x: 71,
      y: 18,
      glyph: " ",
      foreground: NIGHT_PALETTE.terrain.unseen.foreground,
      background: NIGHT_PALETTE.terrain.unseen.background,
    });
    expect(
      display.calls.find(({ x, y }) => x === 29 && y === 18),
    ).toEqual({
      x: 29,
      y: 18,
      glyph: ".",
      foreground: NIGHT_PALETTE.terrain.visible[FLOOR],
      background: NIGHT_PALETTE.terrain.background,
    });
  });

  it("shows blocking walls and hides cells behind them", () => {
    const display = new RecordingDisplay();
    const map = createTestMap(60, 40);
    const player = createPlayer(map);
    player.x = 20;
    player.y = 20;
    for (let y = 0; y < map.height; y += 1) {
      map.cells[23][y] = WALL;
    }

    drawGame(display, {
      map,
      player,
      creatures: [],
      gameTimeSeconds: GAME_START_TIME_SECONDS,
      turn: 1,
      logMessages: [],
    });

    expect(display.calls.find(({ x, y }) => x === 23 && y === 18)).toEqual({
      x: 23,
      y: 18,
      glyph: "#",
      foreground: NIGHT_PALETTE.terrain.visible[WALL],
      background: NIGHT_PALETTE.terrain.background,
    });
    expect(display.calls.find(({ x, y }) => x === 24 && y === 18)).toEqual({
      x: 24,
      y: 18,
      glyph: " ",
      foreground: NIGHT_PALETTE.terrain.unseen.foreground,
      background: NIGHT_PALETTE.terrain.unseen.background,
    });
  });

  it("shows blocking trees and hides cells behind them", () => {
    const display = new RecordingDisplay();
    const map = createTestMap(60, 40);
    const player = createPlayer(map);
    player.x = 20;
    player.y = 20;
    for (let y = 1; y < map.height - 1; y += 1) {
      map.cells[23][y] = TREE;
    }

    drawGame(display, {
      map,
      player,
      creatures: [],
      gameTimeSeconds: GAME_START_TIME_SECONDS,
      turn: 1,
      logMessages: [],
    });

    expect(display.calls.find(({ x, y }) => x === 23 && y === 18)).toEqual({
      x: 23,
      y: 18,
      glyph: "T",
      foreground: NIGHT_PALETTE.terrain.visible[TREE],
      background: NIGHT_PALETTE.terrain.background,
    });
    expect(display.calls.find(({ x, y }) => x === 24 && y === 18)).toEqual({
      x: 24,
      y: 18,
      glyph: " ",
      foreground: NIGHT_PALETTE.terrain.unseen.foreground,
      background: NIGHT_PALETTE.terrain.unseen.background,
    });
  });

  it("uses half visibility and stable cave world colors without changing the UI palette", () => {
    const map = createTestMap(VIEWPORT_WIDTH, VIEWPORT_HEIGHT);
    map.environment = "cave";
    map.cells[31][17] = STAIRS_DOWN;
    map.cells[32][17] = STAIRS_UP;
    map.cells[37][15] = ROCK;
    const player = { ...createPlayer(map), x: 30, y: 17 };
    const creature = {
      x: 35,
      y: 17,
      glyph: "G",
      name: "Gargoyle",
      health: 10,
      maxHealth: 10,
      damage: 6,
      level: 1,
      skills: [{ name: "gargoyle-skill" }],
      ai: {
        type: "gargoyle" as const,
        originX: 35,
        originY: 17,
        hostile: false,
      },
    };
    const state = {
      map,
      player,
      creatures: [creature],
      groundItems: [{ name: "mushroom", glyph: "%", x: 36, y: 17 }],
      logMessages: [],
    };
    const renderWorld = (gameTimeSeconds: number): {
      terrain?: DrawCall;
      upStairs?: DrawCall;
      downStairs?: DrawCall;
      rock?: DrawCall;
      player?: DrawCall;
      creature?: DrawCall;
      mushroom?: DrawCall;
      visibleEdge?: DrawCall;
      unseenEdge?: DrawCall;
      status?: DrawCall;
    } => {
      const display = new RecordingDisplay();
      drawGame(display, { ...state, turn: 1, gameTimeSeconds });
      const at = (x: number, y: number): DrawCall | undefined =>
        display.calls
          .filter((call) => call.x === x && call.y === y)
          .slice(-1)[0];
      return {
        terrain: at(33, 18),
        downStairs: at(31, 18),
        upStairs: at(32, 18),
        rock: at(37, 16),
        player: at(30, 18),
        creature: at(35, 18),
        mushroom: at(36, 18),
        visibleEdge: at(40, 18),
        unseenEdge: at(41, 18),
        status: at(0, 0),
      };
    };

    const night = renderWorld(GAME_START_TIME_SECONDS);
    const day = renderWorld(secondsAt(DAY_START_HOUR));
    const dawnTime =
      secondsAt(DAY_START_HOUR) - PALETTE_TRANSITION_SECONDS / 2;
    const dawn = renderWorld(dawnTime);

    expect(CAVE_FIELD_OF_VIEW_RADIUS).toBe(FIELD_OF_VIEW_RADIUS / 2);
    expect(night.terrain).toMatchObject({
      glyph: ".",
      foreground: CAVE_PALETTE.terrain.visible[FLOOR],
      background: CAVE_PALETTE.terrain.background,
    });
    expect(night.player).toMatchObject({
      glyph: "@",
      foreground: CAVE_PALETTE.entities.player.foreground,
      background: CAVE_PALETTE.entities.player.background,
    });
    expect(night.downStairs).toMatchObject({
      glyph: ">",
      foreground: CAVE_PALETTE.terrain.visible[STAIRS_DOWN],
    });
    expect(night.upStairs).toMatchObject({
      glyph: "<",
      foreground: CAVE_PALETTE.terrain.visible[STAIRS_UP],
    });
    expect(night.rock).toMatchObject({
      glyph: "o",
      foreground: CAVE_PALETTE.terrain.visible[ROCK],
    });
    expect(night.creature?.foreground).toBe(CAVE_PALETTE.entities.creature.foreground);
    expect(night.mushroom?.foreground).toBe(CAVE_PALETTE.entities.item.foreground);
    expect(night.visibleEdge?.foreground).toBe(
      CAVE_PALETTE.terrain.visible[FLOOR],
    );
    expect(night.unseenEdge?.foreground).toBe(
      CAVE_PALETTE.terrain.unseen.foreground,
    );
    expect(night.status?.background).toBe(NIGHT_PALETTE.statusBar.background);
    expect(day.status?.background).toBe(DAY_PALETTE.statusBar.background);
    expect(dawn.status?.background).toBe(
      getPaletteForGameTime(dawnTime).statusBar.background,
    );
    expect({
      terrain: night.terrain,
      downStairs: night.downStairs,
      upStairs: night.upStairs,
      rock: night.rock,
      player: night.player,
      creature: night.creature,
      mushroom: night.mushroom,
      visibleEdge: night.visibleEdge,
    }).toEqual({
      terrain: day.terrain,
      downStairs: day.downStairs,
      upStairs: day.upStairs,
      rock: day.rock,
      player: day.player,
      creature: day.creature,
      mushroom: day.mushroom,
      visibleEdge: day.visibleEdge,
    });
    expect(dawn.terrain).toEqual(day.terrain);
    expect(dawn.player).toEqual(day.player);
    expect(dawn.creature).toEqual(day.creature);
    expect(dawn.status?.background).not.toBe(day.status?.background);
    expect(dawn.status?.background).not.toBe(night.status?.background);
    expect(night.status?.background).not.toBe(day.status?.background);
  });
});
