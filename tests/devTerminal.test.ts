import { describe, expect, it } from "vitest";
import {
  createDevTerminal,
  drawDevTerminal,
  executeDevTerminalCommand,
  executeDevTerminalInput,
  formatTerminalValue,
  handleDevTerminalKey,
} from "../src/devTerminal";
import type { GameDisplay } from "../src/renderer";
import type { GameMapState } from "../src/model";
import { DAY_PALETTE } from "../src/palette";
import { FLOOR } from "../src/constants";

interface DrawCall {
  x: number;
  y: number;
  glyph: string;
}

class RecordingDisplay implements GameDisplay {
  calls: DrawCall[] = [];

  draw(
    x: number,
    y: number,
    glyph: string,
  ): void {
    this.calls.push({ x, y, glyph });
  }
}

function createState(): GameMapState {
  return {
    id: "forest",
    map: {
      width: 2,
      height: 2,
      cells: [
        [FLOOR, FLOOR],
        [FLOOR, FLOOR],
      ],
    },
    player: {
      x: 1,
      y: 1,
      glyph: "@",
      health: 30,
      maxHealth: 30,
      level: 1,
      experience: 0,
      skills: [{ name: "player-skill" }],
    },
    creatures: [],
    groundItems: [],
    exploredCells: new Set([0, 1]),
  };
}

function rowText(display: RecordingDisplay, row: number): string {
  const cells = new Map<number, string>();
  for (const call of display.calls.filter((candidate) => candidate.y === row)) {
    cells.set(call.x, call.glyph);
  }
  return [...cells.entries()]
    .sort(([firstX], [secondX]) => firstX - secondX)
    .map(([, glyph]) => glyph)
    .join("")
    .trimEnd();
}

describe("developer terminal commands", () => {
  it("inspects state objects exactly one level deep", () => {
    const state = createState();

    const inspectedState = executeDevTerminalCommand("state", state);
    const inspectedPlayer = executeDevTerminalCommand("state.player", state);

    expect(inspectedState).toContain('id: "forest"');
    expect(inspectedState).toContain("map: {...}");
    expect(inspectedState).toContain("player: {...}");
    expect(inspectedState).toContain("exploredCells: Set(2)");
    expect(inspectedState).not.toContain("health:");
    expect(inspectedPlayer).toBe(`{
  x: 1,
  y: 1,
  glyph: "@",
  health: 30,
  maxHealth: 30,
  level: 1,
  experience: 0,
  skills: Array(1)
}`);
  });

  it("formats primitive values and collection summaries", () => {
    expect(formatTerminalValue("hello")).toBe('"hello"');
    expect(formatTerminalValue(null)).toBe("null");
    expect(formatTerminalValue([])).toBe("[]");
    expect(formatTerminalValue([{ x: 1 }])).toBe(`[
  0: {...}
]`);
    expect(formatTerminalValue(new Set([1, 2]))).toBe("Set(2)");
  });

  it("assigns JSON primitive values to existing members", () => {
    const state = createState();

    expect(
      executeDevTerminalCommand("state.player.health = 50", state),
    ).toBe("50");
    expect(
      executeDevTerminalCommand('state.id = "night-forest"', state),
    ).toBe('"night-forest"');
    expect(
      executeDevTerminalCommand("state.player.x = true", state),
    ).toBe("true");
    expect(
      executeDevTerminalCommand("state.player.maxHealth = null", state),
    ).toBe("null");

    expect(state.player.health).toBe(50);
    expect(state.id).toBe("night-forest");
    expect(state.player.x).toBe(true);
    expect(state.player.maxHealth).toBeNull();
  });

  it("rejects invalid paths and unsupported assignment values", () => {
    const state = createState();

    expect(executeDevTerminalCommand("game", state)).toMatch(
      /^Error: expected/,
    );
    expect(executeDevTerminalCommand("state.missing", state)).toMatch(
      /^Error: unknown/,
    );
    expect(
      executeDevTerminalCommand("state.player.toString", state),
    ).toMatch(/^Error: unknown/);
    expect(
      executeDevTerminalCommand("state.player.__proto__.health = 1", state),
    ).toMatch(/^Error: path component "__proto__" is not allowed/);
    expect(executeDevTerminalCommand("state = 1", state)).toMatch(
      /^Error: state itself/,
    );
    expect(
      executeDevTerminalCommand("state.player.health = {}", state),
    ).toMatch(/^Error: assignment value must be a primitive/);
    expect(
      executeDevTerminalCommand("state.player.health = fifty", state),
    ).toMatch(/^Error: assignment value must be valid JSON/);
  });
});

describe("developer terminal history and rendering", () => {
  it("echoes commands, places results below them, and resets input", () => {
    const terminal = createDevTerminal();
    const state = createState();
    terminal.input = "state.player.health = 45";

    executeDevTerminalInput(terminal, state);

    expect(terminal.history).toEqual([
      "> state.player.health = 45",
      "45",
    ]);
    expect(terminal.input).toBe("");
  });

  it("handles typing, backspace, Enter, and Escape", () => {
    const terminal = createDevTerminal();
    const state = createState();

    expect(handleDevTerminalKey(terminal, "a", state)).toBe("render");
    expect(handleDevTerminalKey(terminal, "b", state)).toBe("render");
    expect(handleDevTerminalKey(terminal, "Backspace", state)).toBe(
      "render",
    );
    expect(terminal.input).toBe("a");
    expect(handleDevTerminalKey(terminal, "Escape", state)).toBe("close");
  });

  it("wraps history and keeps the latest result above the fixed input row", () => {
    const terminal = createDevTerminal();
    const display = new RecordingDisplay();
    terminal.history = [
      ...Array.from({ length: 50 }, (_, index) => `old-${index}`),
      `> ${"x".repeat(70)}`,
      "latest result",
    ];
    terminal.input = "still typing";

    drawDevTerminal(display, terminal, DAY_PALETTE);

    expect(rowText(display, 0)).toContain("Developer Terminal");
    expect(rowText(display, 39)).toBe("latest result");
    expect(rowText(display, 40)).toBe("> still typing|");
  });

  it("fills a resized terminal grid and keeps the cursor on its input row", () => {
    const terminal = createDevTerminal();
    const display = new RecordingDisplay();
    terminal.history = ["latest result"];
    terminal.input = "state";

    drawDevTerminal(display, terminal, DAY_PALETTE, 80, 50);

    expect(rowText(display, 48)).toBe("latest result");
    expect(rowText(display, 49)).toBe("> state|");
    expect(display.calls.some(({ x, y }) => x === 79 && y === 49)).toBe(true);
  });
});
