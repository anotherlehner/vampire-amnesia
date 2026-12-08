import {
  CAVE_ENTRANCE,
  CREATURE_TYPES,
  PLAYER_SKILL_NAME,
  PLAYER_START_HEALTH,
  PLAYER_START_LEVEL,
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
    health: PLAYER_START_HEALTH,
    maxHealth: PLAYER_START_HEALTH,
    level: PLAYER_START_LEVEL,
    experience: 0,
    skills: [{ name: PLAYER_SKILL_NAME }],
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

  const occupiedCells = new Set([positionKey(player.x, player.y)]);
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
        !occupiedCells.has(positionKey(x, y))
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
      let position = openCells[cellIndex];
      while (
        position !== undefined &&
        occupiedCells.has(positionKey(position.x, position.y))
      ) {
        cellIndex += 1;
        position = openCells[cellIndex];
      }
      if (position === undefined) {
        throw new RangeError("Not enough open map cells to place all creatures.");
      }
      cellIndex += 1;
      const { x, y } = position;
      occupiedCells.add(positionKey(x, y));
      const { aiType, baseHealth, skillName, ...creature } = type;
      const level = Math.max(
        1,
        player.level + Math.floor(random() * 3) - 1,
      );
      const maxHealth = baseHealth * level;
      creatures.push({
        ...creature,
        x,
        y,
        level,
        health: maxHealth,
        maxHealth,
        skills: [{ name: skillName }],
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

function positionKey(x: number, y: number): string {
  return `${x},${y}`;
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
