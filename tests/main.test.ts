import { describe, expect, it } from "vitest";
import { advancePlayerTurn, GameState, getTurnAction } from "../src/main";
import { FLOOR, GameMap, WALL } from "../src/game";
import { MessageLog } from "../src/messageLog";

function createGameState(): GameState {
  const width = 12;
  const height = 12;
  const map: GameMap = {
    width,
    height,
    cells: Array.from({ length: width }, () =>
      Array.from({ length: height }, () => FLOOR),
    ),
  };
  return {
    map,
    player: { x: 4, y: 4, glyph: "@", health: 30, maxHealth: 30 },
    creatures: [
      {
        x: 7,
        y: 4,
        glyph: "G",
        name: "Gargoyle",
        health: 10,
        maxHealth: 10,
        damage: 6,
        ai: {
          type: "gargoyle",
          originX: 7,
          originY: 4,
          hostile: false,
          provoked: false,
        },
      },
    ],
    groundItems: [],
    inventory: [],
    turn: 1,
  };
}

describe("turn advancement", () => {
  it("advances the turn and creature AI when movement is blocked", () => {
    const game = createGameState();
    game.map.cells[3][4] = WALL;

    const next = advancePlayerTurn(game, "left", new MessageLog());

    expect(next.turn).toBe(2);
    expect(next.player).toMatchObject({ x: 4, y: 4 });
    expect(next.creatures[0]).toMatchObject({ x: 6, y: 4 });
  });

  it("advances a wait action without moving the player", () => {
    const game = createGameState();
    const next = advancePlayerTurn(game, null, new MessageLog());

    expect(next.turn).toBe(2);
    expect(next.player).toMatchObject({ x: 4, y: 4 });
    expect(next.creatures[0]).toMatchObject({ x: 6, y: 4 });
  });

  it("maps the period key to a wait action", () => {
    expect(getTurnAction(".")).toBe("wait");
    expect(getTurnAction("ArrowUp")).toBe("up");
    expect(getTurnAction("x")).toBeNull();
  });
});
