import { chooseCreatureIntent } from "./creatureAi";
import type {
  CreatureAIContext,
  CreatureAIType,
  CreatureMovement,
} from "./creatureAi";

export const MAP_WIDTH = 100;
export const MAP_HEIGHT = 100;
export const VIEWPORT_WIDTH = 60;
export const VIEWPORT_HEIGHT = 35;

export const FLOOR = 0;
export const WALL = 1;
export const LOW_GRASS = 2;
export const TALL_GRASS = 3;
export const SHRUB = 4;
export const TREE = 5;
export const CAVE_ENTRANCE = 6;
export const STAIRS_UP = 7;
export const STAIRS_DOWN = 8;
export const ROCK = 9;

export type MapCell =
  | typeof FLOOR
  | typeof WALL
  | typeof LOW_GRASS
  | typeof TALL_GRASS
  | typeof SHRUB
  | typeof TREE
  | typeof CAVE_ENTRANCE
  | typeof STAIRS_UP
  | typeof STAIRS_DOWN
  | typeof ROCK;

export type MapEnvironment = "forest" | "cave";

export interface CaveEntrance {
  id: string;
  x: number;
  y: number;
}

export interface GameMap {
  width: number;
  height: number;
  cells: MapCell[][];
  environment?: MapEnvironment;
  caveEntrances?: CaveEntrance[];
}

export interface Player {
  x: number;
  y: number;
  glyph: "@";
  health: number;
  maxHealth: number;
}

export interface BaseItem {
  name: string;
  glyph: string;
  x: number;
  y: number;
}

export interface HealthPotion extends BaseItem {
  type: "health-potion";
}

export interface Mushroom extends BaseItem {
  type: "mushroom";
}

export interface InventoryEntry {
  key: string;
  name: string;
  count: number;
  item: BaseItem;
}

export interface Creature {
  x: number;
  y: number;
  glyph: string;
  name: string;
  health: number;
  maxHealth: number;
  damage: number;
  ai: CreatureAIState;
}

export interface CreatureAIState {
  type: CreatureAIType;
  originX: number;
  originY: number;
  hostile: boolean;
  provoked?: boolean;
}

export const CELLULAR_CREATURES_PER_TYPE = 10;
const PLAYER_ATTACK_DAMAGE = 5;

const CREATURE_TYPES: Array<
  Omit<Creature, "x" | "y" | "health" | "ai"> & { aiType: CreatureAIType }
> = [
  {
    glyph: "m",
    name: "Monkey",
    maxHealth: 15,
    damage: 4,
    aiType: "monkey",
  },
  {
    glyph: "A",
    name: "Ape",
    maxHealth: 30,
    damage: 6,
    aiType: "ape",
  },
  {
    glyph: "G",
    name: "Gargoyle",
    maxHealth: 10,
    damage: 6,
    aiType: "gargoyle",
  },
  {
    glyph: "t",
    name: "Tortoise",
    maxHealth: 30,
    damage: 1,
    aiType: "tortoise",
  },
];

export interface CombatDamage {
  creatureName: string;
  damageToCreature: number;
  damageToPlayer: number;
  creatureDied: boolean;
}

export interface PlayerTurnResult {
  player: Player;
  creatures: Creature[];
  attackedCreatureAI?: CreatureAIState;
  combatDamage?: CombatDamage;
}

export interface CreatureTurnResult {
  player: Player;
  creatures: Creature[];
  attacks: Array<{ creatureName: string; damage: number }>;
}

export type Direction = "up" | "down" | "left" | "right";

export function blocksMovementOrVision(cell: MapCell): boolean {
  return cell === WALL || cell === TREE || cell === ROCK;
}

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

export function takeCreatureTurns(
  map: GameMap,
  player: Player,
  creatures: Creature[],
  random: () => number = Math.random,
  skipCreatureAI?: CreatureAIState,
): CreatureTurnResult {
  let updatedPlayer = player;
  let updatedCreatures = [...creatures];
  const attacks: CreatureTurnResult["attacks"] = [];

  for (const originalCreature of creatures) {
    if (originalCreature.ai === skipCreatureAI || updatedPlayer.health <= 0) {
      continue;
    }

    const creature = updatedCreatures.find(
      (candidate) => candidate.ai === originalCreature.ai,
    );
    if (!creature) {
      continue;
    }

    const context: CreatureAIContext = {
      creature,
      player: updatedPlayer,
      nearbyPlayer:
        Math.max(
          Math.abs(creature.x - updatedPlayer.x),
          Math.abs(creature.y - updatedPlayer.y),
        ) <= 1,
      random,
      isTree: (x, y) => map.cells[x]?.[y] === TREE,
      isGround: (x, y) => {
        const cell = map.cells[x]?.[y];
        return cell !== undefined && cell !== WALL && cell !== TREE;
      },
      canMoveTo: (x, y, movement) =>
        canCreatureMoveTo(
          map,
          updatedPlayer,
          updatedCreatures,
          creature,
          x,
          y,
          movement,
        ),
    };
    const intent = chooseCreatureIntent(context);

    if (intent.type === "attack") {
      const damage = Math.min(creature.damage, updatedPlayer.health);
      if (damage > 0) {
        updatedPlayer = {
          ...updatedPlayer,
          health: updatedPlayer.health - damage,
        };
        attacks.push({ creatureName: creature.name, damage });
      }
    } else if (intent.type === "move") {
      updatedCreatures = updatedCreatures.map((candidate) =>
        candidate.ai === creature.ai
          ? { ...candidate, x: intent.x, y: intent.y }
          : candidate,
      );
    }
  }

  return {
    player: updatedPlayer,
    creatures: updatedCreatures,
    attacks,
  };
}

function canCreatureMoveTo(
  map: GameMap,
  player: Player,
  creatures: Creature[],
  creature: Creature,
  x: number,
  y: number,
  movement: CreatureMovement,
): boolean {
  if (
    x < 0 ||
    x >= map.width ||
    y < 0 ||
    y >= map.height ||
    (x === player.x && y === player.y) ||
    isTransitionCell(map.cells[x]?.[y]) ||
    creatures.some(
      (other) =>
        other.ai !== creature.ai && other.x === x && other.y === y,
    )
  ) {
    return false;
  }

  const cell = map.cells[x][y];
  if (movement === "flying") {
    return true;
  }
  if (cell === WALL) {
    return false;
  }
  if (cell === ROCK) {
    return false;
  }
  return movement === "tree" ? cell === TREE : cell !== TREE;
}

function isTransitionCell(cell: MapCell | undefined): boolean {
  return (
    cell === CAVE_ENTRANCE || cell === STAIRS_UP || cell === STAIRS_DOWN
  );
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

export function pickUpItemsAtPosition(
  player: Player,
  groundItems: BaseItem[],
): { pickedUp: BaseItem[]; remainingItems: BaseItem[] } {
  const pickedUp = groundItems.filter(
    (item) => item.x === player.x && item.y === player.y,
  );
  const remainingItems = groundItems.filter(
    (item) => item.x !== player.x || item.y !== player.y,
  );
  return { pickedUp, remainingItems };
}

export function getInventoryEntries(inventory: BaseItem[]): InventoryEntry[] {
  const groupedItems = new Map<string, { count: number; item: BaseItem }>();
  for (const item of inventory) {
    const group = groupedItems.get(item.name);
    if (group) {
      group.count += 1;
    } else {
      groupedItems.set(item.name, { count: 1, item });
    }
  }

  return [...groupedItems.entries()]
    .sort(([firstName], [secondName]) => firstName.localeCompare(secondName))
    .map(([name, group], index) => ({
      key: String.fromCharCode("a".charCodeAt(0) + index),
      name,
      count: group.count,
      item: group.item,
    }));
}

export function useInventoryItem(
  player: Player,
  inventory: BaseItem[],
  key: string,
): BaseItem | null {
  const entry = getInventoryEntries(inventory).find(
    (candidate) => candidate.key === key.toLowerCase(),
  );
  if (!entry || !("type" in entry.item) || entry.item.type !== "health-potion") {
    return null;
  }

  player.health = Math.min(player.health + 10, player.maxHealth);
  inventory.splice(inventory.indexOf(entry.item), 1);
  return entry.item;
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
      if (
        !blocksMovementOrVision(map.cells[x][y]) &&
        !isTransitionCell(map.cells[x][y]) &&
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

export function getViewportOffset(
  map: GameMap,
  player: Player,
): { x: number; y: number } {
  return {
    x: Math.min(
      Math.max(player.x - Math.floor(VIEWPORT_WIDTH / 2), 0),
      Math.max(map.width - VIEWPORT_WIDTH, 0),
    ),
    y: Math.min(
      Math.max(player.y - Math.floor(VIEWPORT_HEIGHT / 2), 0),
      Math.max(map.height - VIEWPORT_HEIGHT, 0),
    ),
  };
}

export function movePlayer(
  player: Player,
  map: GameMap,
  direction: Direction,
  creatures: Creature[] = [],
): PlayerTurnResult {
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
    nextPosition.y >= map.height
  ) {
    return { player, creatures };
  }

  const targetCreature = creatures.find(
    (creature) =>
      creature.x === nextPosition.x && creature.y === nextPosition.y,
  );
  if (targetCreature) {
    return resolveCreatureCollision(player, creatures, targetCreature);
  }

  if (blocksMovementOrVision(map.cells[nextPosition.x][nextPosition.y])) {
    return { player, creatures };
  }

  return {
    player: { ...player, ...nextPosition },
    creatures,
  };
}

function resolveCreatureCollision(
  player: Player,
  creatures: Creature[],
  targetCreature: Creature,
): PlayerTurnResult {
  const damageToCreature = Math.min(
    PLAYER_ATTACK_DAMAGE,
    targetCreature.health,
  );
  const damageToPlayer = Math.min(targetCreature.damage, player.health);
  const attackedCreature = {
    ...targetCreature,
    health: targetCreature.health - damageToCreature,
    ai: { ...targetCreature.ai, hostile: true, provoked: true },
  };
  const updatedCreatures = creatures
    .map((creature) =>
      creature === targetCreature
        ? attackedCreature
        : creature,
    )
    .filter((creature) => creature.health > 0);

  return {
    player: { ...player, health: player.health - damageToPlayer },
    creatures: updatedCreatures,
    attackedCreatureAI: attackedCreature.ai,
    combatDamage: {
      creatureName: targetCreature.name,
      damageToCreature,
      damageToPlayer,
      creatureDied: targetCreature.health <= damageToCreature,
    },
  };
}
