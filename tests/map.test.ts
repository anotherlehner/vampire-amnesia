import { describe, expect, it } from "vitest";
import {
  CAVE_ENTRANCE,
  DEFAULT_CAVE_ENTRANCE_COUNT,
  FLOOR,
  LOW_GRASS,
  MAP_HEIGHT,
  MAP_WIDTH,
  ROCK,
  SHRUB,
  STAIRS_DOWN,
  STAIRS_UP,
  TREE,
  TALL_GRASS,
  WALL,
} from "../src/constants";
import {
  blocksMovementOrVision,
  createCaveLevel,
  createCellularMap,
} from "../src/map";
import type { GameMap } from "../src/model";

function getReachableCells(
  map: GameMap,
  startPosition = {
    x: Math.floor(map.width / 2),
    y: Math.floor(map.height / 2),
  },
): Set<string> {
  const start = `${startPosition.x},${startPosition.y}`;
  const visited = new Set([start]);
  const queue = [start];

  while (queue.length > 0) {
    const [x, y] = queue.shift()!.split(",").map(Number);
    for (const [offsetX, offsetY] of [
      [0, -1],
      [0, 1],
      [-1, 0],
      [1, 0],
    ]) {
      const nextX = x + offsetX;
      const nextY = y + offsetY;
      const key = `${nextX},${nextY}`;
      if (
        nextX >= 0 &&
        nextX < map.width &&
        nextY >= 0 &&
        nextY < map.height &&
        !blocksMovementOrVision(map.cells[nextX][nextY]) &&
        !visited.has(key)
      ) {
        visited.add(key);
        queue.push(key);
      }
    }
  }

  return visited;
}

function seededRandom(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

describe("createCellularMap", () => {
  it("creates a connected cellular map with trees as its only blocking tile", () => {
    const map = createCellularMap();
    const allowedTiles = new Set([
      FLOOR,
      LOW_GRASS,
      TALL_GRASS,
      SHRUB,
      TREE,
      CAVE_ENTRANCE,
    ]);
    const walkableCells: string[] = [];

    expect(map.width).toBe(MAP_WIDTH);
    expect(map.height).toBe(MAP_HEIGHT);
    for (let x = 0; x < map.width; x += 1) {
      for (let y = 0; y < map.height; y += 1) {
        const cell = map.cells[x][y];
        expect(allowedTiles.has(cell)).toBe(true);
        if (!blocksMovementOrVision(cell)) {
          walkableCells.push(`${x},${y}`);
        } else {
          expect([TREE]).toContain(cell);
        }
      }
    }

    const reachableCells = getReachableCells(map);
    for (const cell of walkableCells) {
      expect(reachableCells.has(cell)).toBe(true);
    }
  });

  it("places cave entrances on distinct walkable forest cells", () => {
    const map = createCellularMap();
    const entrances = map.caveEntrances ?? [];

    expect(map.environment).toBe("forest");
    expect(entrances).toHaveLength(DEFAULT_CAVE_ENTRANCE_COUNT);
    expect(new Set(entrances.map(({ x, y }) => `${x},${y}`)).size).toBe(
      DEFAULT_CAVE_ENTRANCE_COUNT,
    );
    for (const entrance of entrances) {
      expect(map.cells[entrance.x][entrance.y]).toBe(CAVE_ENTRANCE);
      expect(blocksMovementOrVision(map.cells[entrance.x][entrance.y])).toBe(
        false,
      );
    }
  });

  it("keeps the spawn area as dirt without cave entrances", () => {
    const map = createCellularMap(MAP_WIDTH, MAP_HEIGHT, () => 0.9);
    const startX = Math.floor(map.width / 2);
    const startY = Math.floor(map.height / 2);

    for (let x = startX - 1; x <= startX + 1; x += 1) {
      for (let y = startY - 1; y <= startY + 1; y += 1) {
        expect(map.cells[x][y]).toBe(FLOOR);
      }
    }
    expect(
      map.caveEntrances?.some(
        ({ x, y }) =>
          Math.abs(x - startX) <= 1 && Math.abs(y - startY) <= 1,
      ),
    ).toBe(false);
  });

  it("rejects dimensions too small to contain a cellular map", () => {
    expect(() => createCellularMap(2, MAP_HEIGHT)).toThrow(RangeError);
    expect(() => createCellularMap(MAP_WIDTH, 2)).toThrow(RangeError);
  });
});

describe("createCaveLevel", () => {
  function randomForCave(descend: boolean): () => number {
    const values = [
      0,
      0.15, 0.2, 0.5, 0.5,
      0.75, 0.8, 0.5, 0.5, 0.5,
      0.2, 0.7, 0.5, 0.5, 0.5,
      0.8, 0.15, 0.5, 0.5, 0.5,
      0.5,
      descend ? 0 : 0.5,
      0.5,
    ];
    let index = 0;
    return () => values[index++] ?? 0.99;
  }

  it("creates connected cave floors with walls, an entry stair, and optional descent", () => {
    const cave = createCaveLevel(60, 35, randomForCave(true));
    const allowedTiles = new Set([
      FLOOR,
      WALL,
      ROCK,
      STAIRS_UP,
      STAIRS_DOWN,
    ]);

    expect(cave.map).toMatchObject({
      width: 60,
      height: 35,
      environment: "cave",
    });
    expect(cave.map.cells[cave.start.x][cave.start.y]).toBe(STAIRS_UP);
    expect(cave.downstairs).toBeDefined();
    expect(cave.map.cells[cave.downstairs!.x][cave.downstairs!.y]).toBe(
      STAIRS_DOWN,
    );
    expect(cave.map.cells.flat().every((cell) => allowedTiles.has(cell))).toBe(
      true,
    );
    for (let x = 0; x < cave.map.width; x += 1) {
      expect(cave.map.cells[x][0]).toBe(WALL);
      expect(cave.map.cells[x][cave.map.height - 1]).toBe(WALL);
    }
    for (let y = 0; y < cave.map.height; y += 1) {
      expect(cave.map.cells[0][y]).toBe(WALL);
      expect(cave.map.cells[cave.map.width - 1][y]).toBe(WALL);
    }
    const reachable = getReachableCells(cave.map, cave.start);
    expect(
      reachable.has(`${cave.downstairs!.x},${cave.downstairs!.y}`),
    ).toBe(true);
    expect(
      cave.mushrooms.every(({ x, y }) => cave.map.cells[x][y] === FLOOR),
    ).toBe(true);
  });

  it("does not add a deeper stair when the 10% roll misses", () => {
    const cave = createCaveLevel(60, 35, randomForCave(false));

    expect(cave.downstairs).toBeUndefined();
    expect(cave.map.cells.flat().filter((cell) => cell === STAIRS_DOWN)).toHaveLength(
      0,
    );
  });

  it("can randomly place collectible mushrooms on cave dirt floors", () => {
    let totalCalls = 0;
    const baseline = randomForCave(false);
    createCaveLevel(60, 35, () => {
      totalCalls += 1;
      return baseline();
    });

    let currentCall = 0;
    const forcedMushroomRandom = randomForCave(false);
    const cave = createCaveLevel(60, 35, () => {
      currentCall += 1;
      return currentCall === totalCalls ? 0 : forcedMushroomRandom();
    });

    expect(cave.mushrooms.length).toBeGreaterThan(0);
    expect(
      cave.mushrooms.every(({ x, y }) => cave.map.cells[x][y] === FLOOR),
    ).toBe(true);
  });

  it("keeps every cave floor and stair reachable across varied layouts", () => {
    for (let seed = 1; seed <= 25; seed += 1) {
      const cave = createCaveLevel(60, 35, seededRandom(seed));
      const reachable = getReachableCells(cave.map, cave.start);
      for (let x = 0; x < cave.map.width; x += 1) {
        for (let y = 0; y < cave.map.height; y += 1) {
          const cell = cave.map.cells[x][y];
          if (!blocksMovementOrVision(cell)) {
            expect(reachable.has(`${x},${y}`)).toBe(true);
          }
        }
      }
    }
  });

  it("rejects cave dimensions that cannot fit rooms", () => {
    expect(() => createCaveLevel(11, 35)).toThrow(RangeError);
    expect(() => createCaveLevel(60, 9)).toThrow(RangeError);
  });
});
