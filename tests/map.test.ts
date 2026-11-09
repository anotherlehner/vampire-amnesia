import { describe, expect, it } from "vitest";
import {
  blocksMovementOrVision,
  FLOOR,
  GameMap,
  LOW_GRASS,
  MAP_HEIGHT,
  MAP_WIDTH,
  SHRUB,
  SMALL_TREE,
  TALL_GRASS,
} from "../src/game";
import { createCellularMap } from "../src/map";

function getReachableCells(map: GameMap): Set<string> {
  const start = `${Math.floor(map.width / 2)},${Math.floor(map.height / 2)}`;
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

describe("createCellularMap", () => {
  it("creates a connected cellular map with trees as its only blocking tile", () => {
    const map = createCellularMap();
    const allowedTiles = new Set([
      FLOOR,
      LOW_GRASS,
      TALL_GRASS,
      SHRUB,
      SMALL_TREE,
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
          expect(cell).toBe(SMALL_TREE);
        }
      }
    }

    const reachableCells = getReachableCells(map);
    for (const cell of walkableCells) {
      expect(reachableCells.has(cell)).toBe(true);
    }
  });

  it("rejects dimensions too small to contain a cellular map", () => {
    expect(() => createCellularMap(2, MAP_HEIGHT)).toThrow(RangeError);
    expect(() => createCellularMap(MAP_WIDTH, 2)).toThrow(RangeError);
  });
});
