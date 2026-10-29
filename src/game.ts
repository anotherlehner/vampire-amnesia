export const MAP_WIDTH = 40;
export const MAP_HEIGHT = 20;

export const FLOOR = 0;
export const WALL = 1;

export type MapCell = typeof FLOOR | typeof WALL;

export interface GameMap {
  width: number;
  height: number;
  cells: MapCell[][];
}

export interface Player {
  x: number;
  y: number;
  glyph: "@";
}

export interface Creature {
  x: number;
  y: number;
  glyph: string;
}

export type Direction = "up" | "down" | "left" | "right";

export function createRoomMap(
  width = MAP_WIDTH,
  height = MAP_HEIGHT,
): GameMap {
  if (!Number.isInteger(width) || width < 3) {
    throw new RangeError("Map width must be an integer of at least 3.");
  }
  if (!Number.isInteger(height) || height < 3) {
    throw new RangeError("Map height must be an integer of at least 3.");
  }

  const cells = Array.from({ length: width }, (_, x) =>
    Array.from({ length: height }, (_, y) =>
      x === 0 || y === 0 || x === width - 1 || y === height - 1
        ? WALL
        : FLOOR,
    ),
  );

  return { width, height, cells };
}

export function createPlayer(map: GameMap): Player {
  return {
    x: Math.floor(map.width / 2),
    y: Math.floor(map.height / 2),
    glyph: "@",
  };
}

export function movePlayer(
  player: Player,
  map: GameMap,
  direction: Direction,
): Player {
  const nextPosition = {
    up: { x: player.x, y: player.y - 1 },
    down: { x: player.x, y: player.y + 1 },
    left: { x: player.x - 1, y: player.y },
    right: { x: player.x + 1, y: player.y },
  }[direction];

  if (
    nextPosition.x < 0 ||
    nextPosition.x >= map.width ||
    nextPosition.y < 0 ||
    nextPosition.y >= map.height ||
    map.cells[nextPosition.x][nextPosition.y] !== FLOOR
  ) {
    return player;
  }

  return { ...player, ...nextPosition };
}
