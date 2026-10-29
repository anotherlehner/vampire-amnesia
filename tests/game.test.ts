import { describe, expect, it } from "vitest";
import {
  createPlayer,
  createRoomMap,
  FLOOR,
  MAP_HEIGHT,
  MAP_WIDTH,
  movePlayer,
  WALL,
} from "../src/game";

describe("createRoomMap", () => {
  it("creates a 40 by 20 map in x/y order", () => {
    const map = createRoomMap();

    expect(map.width).toBe(MAP_WIDTH);
    expect(map.height).toBe(MAP_HEIGHT);
    expect(map.cells).toHaveLength(MAP_WIDTH);
    expect(map.cells[0]).toHaveLength(MAP_HEIGHT);
  });

  it("creates a wall perimeter and a floor interior", () => {
    const map = createRoomMap();

    for (let x = 0; x < map.width; x += 1) {
      for (let y = 0; y < map.height; y += 1) {
        const isPerimeter =
          x === 0 ||
          y === 0 ||
          x === map.width - 1 ||
          y === map.height - 1;

        expect(map.cells[x][y]).toBe(isPerimeter ? WALL : FLOOR);
      }
    }
  });

  it("rejects dimensions too small to contain an interior floor", () => {
    expect(() => createRoomMap(2, MAP_HEIGHT)).toThrow(RangeError);
    expect(() => createRoomMap(MAP_WIDTH, 2)).toThrow(RangeError);
  });
});

describe("createPlayer", () => {
  it("places the player at the room center", () => {
    expect(createPlayer(createRoomMap())).toEqual({
      x: 20,
      y: 10,
      glyph: "@",
    });
  });
});

describe("movePlayer", () => {
  it("moves one cell in the requested direction", () => {
    const map = createRoomMap();
    const player = createPlayer(map);

    expect(movePlayer(player, map, "right")).toEqual({
      ...player,
      x: player.x + 1,
    });
    expect(player).toEqual({ x: 20, y: 10, glyph: "@" });
  });

  it("does not move into a wall", () => {
    const map = createRoomMap();
    const player = { x: 1, y: 1, glyph: "@" as const };

    expect(movePlayer(player, map, "left")).toBe(player);
    expect(movePlayer(player, map, "up")).toBe(player);
  });
});
