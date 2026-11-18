import {
  CAVE_ENTRANCE,
  CREATURE_TYPES,
  ROCK,
  STAIRS_DOWN,
  STAIRS_UP,
  TREE,
  WALL,
} from "./constants";
import type {
  Creature,
  GameMap,
  HealthPotion,
  Mushroom,
  Player,
} from "./model";

export function createPlayer(map: GameMap): Player {
  return {
    x: Math.floor(map.width / 2),
    y: Math.floor(map.height / 2),
    glyph: "@",
    health: 30,
    maxHealth: 30,
  };
}

export function createMushroom(x: number, y: number): Mushroom {
  return {
    type: "mushroom",
    name: "mushroom",
    glyph: "%",
    x,
    y,
  };
}

export function createHealthPotion(x: number, y: number): HealthPotion {
  return {
    type: "health-potion",
    name: "health potion",
    glyph: "!",
    x,
    y,
  };
}

export function createCreatures(
  map: GameMap,
  player: Player,
  creaturesPerType: number,
  random: () => number = Math.random,
): Creature[] {
  if (!Number.isInteger(creaturesPerType) || creaturesPerType < 0) {
    throw new RangeError("Creature count must be a non-negative integer.");
  }
  if (creaturesPerType === 0) {
    return [];
  }

  const openCells: { x: number; y: number }[] = [];
  for (let x = 1; x < map.width - 1; x += 1) {
    for (let y = 1; y < map.height - 1; y += 1) {
      const cell = map.cells[x][y];
      if (
        cell !== WALL &&
        cell !== TREE &&
        cell !== ROCK &&
        cell !== CAVE_ENTRANCE &&
        cell !== STAIRS_UP &&
        cell !== STAIRS_DOWN &&
        (x !== player.x || y !== player.y)
      ) {
        openCells.push({ x, y });
      }
    }
  }

  const requiredCells = CREATURE_TYPES.length * creaturesPerType;
  if (openCells.length < requiredCells) {
    throw new RangeError("Not enough open map cells to place all creatures.");
  }

  shuffleCells(openCells, random);

  const creatures: Creature[] = [];
  let cellIndex = 0;
  for (const type of CREATURE_TYPES) {
    for (let count = 0; count < creaturesPerType; count += 1) {
      const { x, y } = openCells[cellIndex];
      cellIndex += 1;
      const { aiType, ...creature } = type;
      creatures.push({
        ...creature,
        x,
        y,
        health: type.maxHealth,
        ai: {
          type: aiType,
          originX: x,
          originY: y,
          hostile: aiType === "ape" && random() < 0.5,
          provoked: false,
        },
      });
    }
  }
  return creatures;
}

function shuffleCells(
  cells: { x: number; y: number }[],
  random: () => number,
): void {
  for (let index = cells.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(random() * (index + 1));
    [cells[index], cells[swapIndex]] = [cells[swapIndex], cells[index]];
  }
}
