import { describe, expect, it } from "vitest";
import {
  createPlayer,
  createRoomMap,
  LOW_GRASS,
  TALL_GRASS,
  VIEWPORT_HEIGHT,
  VIEWPORT_WIDTH,
  WALL,
} from "../src/game";
import { drawGame, GameDisplay, LOG_LINE_COUNT } from "../src/renderer";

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

describe("drawGame", () => {
  it("draws the HUD, terrain, player, and four log rows", () => {
    const display = new RecordingDisplay();
    const map = createRoomMap(6, 6, () => 0.25);
    const player = createPlayer(map);

    drawGame(display, {
      map,
      player,
      creatures: [{ x: 1, y: 1, glyph: "d", name: "dummy", health: 10 }],
      turn: 1,
      logMessages: [{ text: "Welcome", turn: 1 }],
    });

    expect(LOG_LINE_COUNT).toBe(4);
    expect(display.calls).toContainEqual({
      x: 0,
      y: 0,
      glyph: "T",
      foreground: "#000000",
      background: "#ffffff",
    });
    expect(
      display.calls.some(
        ({ glyph, foreground }) => glyph === "." && foreground === "#5c4033",
      ),
    ).toBe(true);
    expect(
      display.calls.some(
        ({ glyph, foreground }) => glyph === "@" && foreground === "#ffffff",
      ),
    ).toBe(true);
    expect(
      display.calls.some(
        ({ glyph, foreground }) => glyph === "d" && foreground === "#ffffff",
      ),
    ).toBe(true);
    expect(
      display.calls.some(
        ({ y, glyph }) => y === VIEWPORT_HEIGHT + 2 && glyph === "W",
      ),
    ).toBe(true);
    expect(
      display.calls.some(
        ({ y, glyph }) => y === VIEWPORT_HEIGHT + 5 && glyph === " ",
      ),
    ).toBe(true);
  });

  it("renders terrain and recent log messages with their colors", () => {
    const display = new RecordingDisplay();
    const map = createRoomMap(6, 6, () => 0.25);
    map.cells[1][1] = WALL;
    map.cells[2][1] = LOW_GRASS;
    map.cells[3][1] = TALL_GRASS;
    const player = createPlayer(map);

    drawGame(display, {
      map,
      player,
      creatures: [],
      turn: 5,
      logMessages: [
        { text: "newer", turn: 5 },
        { text: "older", turn: 1 },
      ],
    });

    expect(
      display.calls.some(
        ({ glyph, foreground }) => glyph === "#" && foreground === "#808080",
      ),
    ).toBe(true);
    expect(
      display.calls.some(
        ({ glyph, foreground }) => glyph === "," && foreground === "#8bc34a",
      ),
    ).toBe(true);
    expect(
      display.calls.some(
        ({ glyph, foreground }) => glyph === ";" && foreground === "#4caf50",
      ),
    ).toBe(true);
    expect(
      display.calls.some(
        ({ y, glyph, foreground }) =>
          y === VIEWPORT_HEIGHT + 2 &&
          glyph === "n" &&
          foreground === "#ffffff",
      ),
    ).toBe(true);
    expect(
      display.calls.some(
        ({ y, glyph, foreground }) =>
          y === VIEWPORT_HEIGHT + 3 &&
          glyph === "o" &&
          foreground === "#a0a0a0",
      ),
    ).toBe(true);
  });
});
