import { describe, expect, it } from "vitest";
import {
  createPlayer,
  createRoomMap,
  FLOOR,
  getViewportOffset,
  LOW_GRASS,
  MAP_HEIGHT,
  MAP_WIDTH,
  movePlayer,
  SHRUB,
  SMALL_TREE,
  TALL_GRASS,
  VIEWPORT_HEIGHT,
  VIEWPORT_WIDTH,
  WALL,
} from "../src/game";

describe("createRoomMap", () => {
  it("creates a 100 by 100 map in x/y order", () => {
    const map = createRoomMap();

    expect(MAP_WIDTH).toBe(100);
    expect(MAP_HEIGHT).toBe(100);
    expect(map.width).toBe(MAP_WIDTH);
    expect(map.height).toBe(MAP_HEIGHT);
    expect(map.cells).toHaveLength(MAP_WIDTH);
    expect(map.cells[0]).toHaveLength(MAP_HEIGHT);
  });

  it("creates a wall perimeter and dirt floor without obstacles", () => {
    const map = createRoomMap(MAP_WIDTH, MAP_HEIGHT, () => 0.25);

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

  it("randomly assigns each flora type to open room cells", () => {
    const terrainRolls = [
      { randomValue: 0.21, terrain: FLOOR },
      { randomValue: 0.5, terrain: LOW_GRASS },
      { randomValue: 0.7, terrain: TALL_GRASS },
      { randomValue: 0.9, terrain: SHRUB },
      { randomValue: 0.98, terrain: SMALL_TREE },
    ];

    for (const { randomValue, terrain } of terrainRolls) {
      const map = createRoomMap(6, 6, () => randomValue);
      expect(map.cells[1][1]).toBe(terrain);
    }
  });

  it("scatters obstacles at 2% density while keeping the start clear", () => {
    let randomCall = 0;
    const map = createRoomMap(MAP_WIDTH, MAP_HEIGHT, () => {
      const value = randomCall % 50 === 0 ? 0.01 : 0.02;
      randomCall += 1;
      return value;
    });
    const startX = Math.floor(map.width / 2);
    const startY = Math.floor(map.height / 2);
    const interiorObstacleCount = map.cells.reduce(
      (count, column, x) =>
        count +
        column.filter(
          (cell, y) =>
            cell === WALL &&
            x > 0 &&
            x < map.width - 1 &&
            y > 0 &&
            y < map.height - 1,
        ).length,
      0,
    );

    expect(interiorObstacleCount).toBe(Math.ceil((98 * 98 - 9) / 50));
    for (let x = startX - 1; x <= startX + 1; x += 1) {
      for (let y = startY - 1; y <= startY + 1; y += 1) {
        expect(map.cells[x][y]).toBe(FLOOR);
      }
    }
  });

  it("rejects dimensions too small to contain an interior floor", () => {
    expect(() => createRoomMap(2, MAP_HEIGHT)).toThrow(RangeError);
    expect(() => createRoomMap(MAP_WIDTH, 2)).toThrow(RangeError);
  });
});

describe("createPlayer", () => {
  it("places the player at the world center", () => {
    expect(createPlayer(createRoomMap())).toEqual({
      x: 50,
      y: 50,
      glyph: "@",
    });
  });
});

describe("getViewportOffset", () => {
  it("keeps the player centered while the viewport can scroll", () => {
    const map = createRoomMap();
    const player = createPlayer(map);

    expect(VIEWPORT_WIDTH).toBe(60);
    expect(VIEWPORT_HEIGHT).toBe(35);
    expect(getViewportOffset(map, player)).toEqual({ x: 20, y: 33 });
  });

  it("clamps the viewport at map edges and lets the player move off-center", () => {
    const map = createRoomMap();

    expect(getViewportOffset(map, { x: 1, y: 1, glyph: "@" })).toEqual({
      x: 0,
      y: 0,
    });
    expect(getViewportOffset(map, { x: 98, y: 98, glyph: "@" })).toEqual({
      x: 40,
      y: 65,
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
    expect(player).toEqual({ x: 50, y: 50, glyph: "@" });
  });

  it("does not move into a wall", () => {
    const map = createRoomMap(MAP_WIDTH, MAP_HEIGHT, () => 1);
    const player = { x: 1, y: 1, glyph: "@" as const };

    expect(movePlayer(player, map, "left")).toBe(player);
    expect(movePlayer(player, map, "up")).toBe(player);
  });

  it("allows movement through grass and shrubs", () => {
    const map = createRoomMap(MAP_WIDTH, MAP_HEIGHT, () => 0.25);
    const player = createPlayer(map);

    for (const terrain of [
      LOW_GRASS,
      TALL_GRASS,
      SHRUB,
      SMALL_TREE,
    ] as const) {
      map.cells[player.x + 1][player.y] = terrain;
      expect(movePlayer(player, map, "right")).toEqual({
        ...player,
        x: player.x + 1,
      });
    }
  });

  it("stops the player at the world boundary", () => {
    const map = createRoomMap(MAP_WIDTH, MAP_HEIGHT, () => 1);
    const player = { x: map.width - 2, y: 50, glyph: "@" as const };

    expect(movePlayer(player, map, "right")).toBe(player);
  });
});
