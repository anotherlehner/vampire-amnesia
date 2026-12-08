import * as ROT from "rot-js";
import {
  CAVE_ENTRANCE,
  FLOOR,
  LOW_GRASS,
  MAP_HEIGHT,
  MAP_WIDTH,
  TREE,
  SHRUB,
  ROCK,
  STAIRS_DOWN,
  STAIRS_UP,
  TALL_GRASS,
  VIEWPORT_HEIGHT,
  VIEWPORT_WIDTH,
  WALL,
} from "./constants";
import { createMushroom } from "./factory";
import type { CaveEntrance, GameMap, MapCell } from "./model";

const CELLULAR_ITERATIONS = 4;
const START_AREA_RADIUS = 1;
const DEFAULT_CAVE_ENTRANCE_COUNT = 5;
const CAVE_ROOM_COUNT_MIN = 4;
const CAVE_ROOM_COUNT_VARIATION = 3;
const CAVE_ROCK_CHANCE = 0.04;
const CAVE_MUSHROOM_CHANCE = 0.002;

export function blocksMovementOrVision(cell: MapCell): boolean {
  return cell === WALL || cell === TREE || cell === ROCK;
}

export function getTileName(cell: MapCell | undefined): string {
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
    case CAVE_ENTRANCE:
      return "cave entrance";
    case STAIRS_UP:
      return "stairs up";
    case STAIRS_DOWN:
      return "stairs down";
    case ROCK:
      return "rock";
    default:
      return "unknown";
  }
}

export interface CaveLevel {
  map: GameMap;
  start: { x: number; y: number };
  downstairs?: { x: number; y: number };
  mushrooms: ReturnType<typeof createMushroom>[];
}

export function createCellularMap(
  width = MAP_WIDTH,
  height = MAP_HEIGHT,
  random: () => number = Math.random,
  caveEntranceCount = DEFAULT_CAVE_ENTRANCE_COUNT,
): GameMap {
  if (!Number.isInteger(width) || width < 3) {
    throw new RangeError("Map width must be an integer of at least 3.");
  }
  if (!Number.isInteger(height) || height < 3) {
    throw new RangeError("Map height must be an integer of at least 3.");
  }
  if (!Number.isInteger(caveEntranceCount) || caveEntranceCount < 0) {
    throw new RangeError("Cave entrance count must be a non-negative integer.");
  }

  const cellular = new ROT.Map.Cellular(width, height, {
    topology: 4,
    born: [3, 4],
    survive: [2, 3, 4],
  });
  cellular.randomize(0.5);
  for (let iteration = 0; iteration < CELLULAR_ITERATIONS; iteration += 1) {
    cellular.create();
  }

  const startX = Math.floor(width / 2);
  const startY = Math.floor(height / 2);
  for (let x = startX - START_AREA_RADIUS; x <= startX + START_AREA_RADIUS; x += 1) {
    for (let y = startY - START_AREA_RADIUS; y <= startY + START_AREA_RADIUS; y += 1) {
      cellular.set(x, y, 0);
    }
  }

  const cells = Array.from({ length: width }, () =>
    Array.from({ length: height }, () => FLOOR as MapCell),
  );
  cellular.connect(
    (x, y, value) => {
      if (value === 1) {
        cells[x][y] = TREE;
        return;
      }
      cells[x][y] = isStartArea(x, y, startX, startY)
        ? FLOOR
        : createGroundTile(random());
    },
    0,
  );

  const openCells: { x: number; y: number }[] = [];
  for (let x = 1; x < width - 1; x += 1) {
    for (let y = 1; y < height - 1; y += 1) {
      if (
        !blocksMovementOrVision(cells[x][y]) &&
        !isStartArea(x, y, startX, startY)
      ) {
        openCells.push({ x, y });
      }
    }
  }
  shuffleCells(openCells, random);

  const caveEntrances: CaveEntrance[] = [];
  for (
    let index = 0;
    index < Math.min(caveEntranceCount, openCells.length);
    index += 1
  ) {
    const position = openCells[index];
    cells[position.x][position.y] = CAVE_ENTRANCE;
    caveEntrances.push({ id: `cave-${index + 1}`, ...position });
  }

  return { width, height, cells, environment: "forest", caveEntrances };
}

function isStartArea(
  x: number,
  y: number,
  startX: number,
  startY: number,
): boolean {
  return (
    Math.abs(x - startX) <= START_AREA_RADIUS &&
    Math.abs(y - startY) <= START_AREA_RADIUS
  );
}

function createGroundTile(roll: number): MapCell {
  if (roll < 0.5) {
    return FLOOR;
  }
  if (roll < 0.7) {
    return LOW_GRASS;
  }
  if (roll < 0.85) {
    return TALL_GRASS;
  }
  return SHRUB;
}

export function createCaveLevel(
  width = VIEWPORT_WIDTH,
  height = VIEWPORT_HEIGHT,
  random: () => number = Math.random,
): CaveLevel {
  if (!Number.isInteger(width) || width < 12) {
    throw new RangeError("Cave width must be an integer of at least 12.");
  }
  if (!Number.isInteger(height) || height < 10) {
    throw new RangeError("Cave height must be an integer of at least 10.");
  }

  const cells = Array.from({ length: width }, () =>
    Array.from({ length: height }, () => WALL as MapCell),
  );
  const roomCount =
    CAVE_ROOM_COUNT_MIN + Math.floor(random() * CAVE_ROOM_COUNT_VARIATION);
  const roomCenters: Array<{ x: number; y: number }> = [];
  for (let index = 0; index < roomCount; index += 1) {
    const center = {
      x: 1 + Math.floor(random() * (width - 2)),
      y: 1 + Math.floor(random() * (height - 2)),
    };
    const roomWidth = Math.min(7 + Math.floor(random() * 9), width - 2);
    const roomHeight = Math.min(4 + Math.floor(random() * 5), height - 2);
    carveRoom(cells, center, roomWidth, roomHeight);
    const previousCenter = roomCenters[index - 1];
    if (previousCenter) {
      carveCorridor(cells, previousCenter, center, random() < 0.5);
    }
    roomCenters.push(center);
  }

  const start = roomCenters[Math.floor(random() * roomCenters.length)];
  cells[start.x][start.y] = STAIRS_UP;
  const floorCells = getFloorCells(cells);
  let downstairs: { x: number; y: number } | undefined;
  if (random() < 0.1) {
    const candidates = floorCells.filter(
      ({ x, y }) =>
        Math.abs(x - start.x) + Math.abs(y - start.y) >= 5,
    );
    if (candidates.length > 0) {
      downstairs = candidates[Math.floor(random() * candidates.length)];
      cells[downstairs.x][downstairs.y] = STAIRS_DOWN;
    }
  }

  const mushrooms: ReturnType<typeof createMushroom>[] = [];
  for (const position of floorCells) {
    if (
      (position.x !== start.x || position.y !== start.y) &&
      (!downstairs ||
        position.x !== downstairs.x ||
        position.y !== downstairs.y) &&
      getAdjacentFloorCount(cells, position) >= 3 &&
      random() < CAVE_ROCK_CHANCE
    ) {
      cells[position.x][position.y] = ROCK;
    }
  }
  if (downstairs) {
    carveCorridor(cells, start, downstairs, true);
    cells[start.x][start.y] = STAIRS_UP;
    cells[downstairs.x][downstairs.y] = STAIRS_DOWN;
  }
  const reachableCells = getReachablePositions(cells, start);
  for (const position of getFloorCells(cells)) {
    if (!reachableCells.has(`${position.x},${position.y}`)) {
      cells[position.x][position.y] = WALL;
    }
  }
  for (const position of getFloorCells(cells)) {
    if (random() < CAVE_MUSHROOM_CHANCE) {
      mushrooms.push(createMushroom(position.x, position.y));
    }
  }

  return {
    map: { width, height, cells, environment: "cave" },
    start,
    downstairs,
    mushrooms,
  };
}

function carveRoom(
  cells: MapCell[][],
  center: { x: number; y: number },
  width: number,
  height: number,
): void {
  const radiusX = Math.floor(width / 2);
  const radiusY = Math.floor(height / 2);
  for (
    let x = Math.max(1, center.x - radiusX);
    x <= Math.min(cells.length - 2, center.x + radiusX);
    x += 1
  ) {
    for (
      let y = Math.max(1, center.y - radiusY);
      y <= Math.min(cells[0].length - 2, center.y + radiusY);
      y += 1
    ) {
      const offsetX = (x - center.x) / Math.max(radiusX, 1);
      const offsetY = (y - center.y) / Math.max(radiusY, 1);
      if (offsetX * offsetX + offsetY * offsetY <= 1) {
        cells[x][y] = FLOOR;
      }
    }
  }
}

function carveCorridor(
  cells: MapCell[][],
  start: { x: number; y: number },
  end: { x: number; y: number },
  horizontalFirst: boolean,
): void {
  const carveHorizontal = (fromX: number, toX: number, y: number): void => {
    for (
      let x = Math.min(fromX, toX);
      x <= Math.max(fromX, toX);
      x += 1
    ) {
      cells[x][y] = FLOOR;
    }
  };
  const carveVertical = (x: number, fromY: number, toY: number): void => {
    for (
      let y = Math.min(fromY, toY);
      y <= Math.max(fromY, toY);
      y += 1
    ) {
      cells[x][y] = FLOOR;
    }
  };

  if (horizontalFirst) {
    carveHorizontal(start.x, end.x, start.y);
    carveVertical(end.x, start.y, end.y);
  } else {
    carveVertical(start.x, start.y, end.y);
    carveHorizontal(start.x, end.x, end.y);
  }
}

function getFloorCells(
  cells: MapCell[][],
): Array<{ x: number; y: number }> {
  const positions: Array<{ x: number; y: number }> = [];
  for (let x = 1; x < cells.length - 1; x += 1) {
    for (let y = 1; y < cells[x].length - 1; y += 1) {
      if (cells[x][y] === FLOOR) {
        positions.push({ x, y });
      }
    }
  }
  return positions;
}

function getReachablePositions(
  cells: MapCell[][],
  start: { x: number; y: number },
): Set<string> {
  const visited = new Set([`${start.x},${start.y}`]);
  const queue = [start];
  for (let index = 0; index < queue.length; index += 1) {
    const position = queue[index];
    for (const [offsetX, offsetY] of [
      [0, -1],
      [0, 1],
      [-1, 0],
      [1, 0],
    ]) {
      const x = position.x + offsetX;
      const y = position.y + offsetY;
      const key = `${x},${y}`;
      if (
        x > 0 &&
        x < cells.length - 1 &&
        y > 0 &&
        y < cells[0].length - 1 &&
        !blocksMovementOrVision(cells[x][y]) &&
        !visited.has(key)
      ) {
        visited.add(key);
        queue.push({ x, y });
      }
    }
  }
  return visited;
}

function getAdjacentFloorCount(
  cells: MapCell[][],
  position: { x: number; y: number },
): number {
  return [
    cells[position.x - 1][position.y],
    cells[position.x + 1][position.y],
    cells[position.x][position.y - 1],
    cells[position.x][position.y + 1],
  ].filter((cell) => cell === FLOOR).length;
}

function shuffleCells<T>(cells: T[], random: () => number): void {
  for (let index = cells.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(random() * (index + 1));
    [cells[index], cells[swapIndex]] = [cells[swapIndex], cells[index]];
  }
}
