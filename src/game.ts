export const MAP_WIDTH = 100;
export const MAP_HEIGHT = 100;
export const VIEWPORT_WIDTH = 60;
export const VIEWPORT_HEIGHT = 35;

export const FLOOR = 0;
export const WALL = 1;
export const LOW_GRASS = 2;
export const TALL_GRASS = 3;
export const SHRUB = 4;
export const SMALL_TREE = 5;

const OBSTACLE_CHANCE = 0.02;
const DIRT_CHANCE = 0.4;
const LOW_GRASS_CHANCE = 0.25;
const TALL_GRASS_CHANCE = 0.17;
const SHRUB_CHANCE = 0.12;

export type MapCell =
  | typeof FLOOR
  | typeof WALL
  | typeof LOW_GRASS
  | typeof TALL_GRASS
  | typeof SHRUB
  | typeof SMALL_TREE;

export interface GameMap {
  width: number;
  height: number;
  cells: MapCell[][];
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
  movement: "walking" | "flying";
}

export const CELLULAR_CREATURES_PER_TYPE = 10;

const CREATURE_TYPES: Omit<
  Creature,
  "x" | "y" | "health"
>[] = [
  {
    glyph: "m",
    name: "Monkey",
    maxHealth: 15,
    damage: 4,
    movement: "walking",
  },
  {
    glyph: "A",
    name: "Ape",
    maxHealth: 30,
    damage: 6,
    movement: "walking",
  },
  {
    glyph: "G",
    name: "Gargoyle",
    maxHealth: 10,
    damage: 6,
    movement: "flying",
  },
  {
    glyph: "t",
    name: "Tortoise",
    maxHealth: 30,
    damage: 0,
    movement: "walking",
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
  combatDamage?: CombatDamage;
}

export type Direction = "up" | "down" | "left" | "right";

export function blocksMovementOrVision(cell: MapCell): boolean {
  return cell === WALL || cell === SMALL_TREE;
}

export function createRoomMap(
  width = MAP_WIDTH,
  height = MAP_HEIGHT,
  random: () => number = Math.random,
): GameMap {
  if (!Number.isInteger(width) || width < 3) {
    throw new RangeError("Map width must be an integer of at least 3.");
  }
  if (!Number.isInteger(height) || height < 3) {
    throw new RangeError("Map height must be an integer of at least 3.");
  }

  const startX = Math.floor(width / 2);
  const startY = Math.floor(height / 2);
  const cells = Array.from({ length: width }, (_, x) =>
    Array.from({ length: height }, (_, y) => {
      const isPerimeter =
        x === 0 || y === 0 || x === width - 1 || y === height - 1;

      if (isPerimeter) {
        return WALL;
      }

      const nearPlayerStart =
        Math.abs(x - startX) <= 1 && Math.abs(y - startY) <= 1;
      if (nearPlayerStart) {
        return FLOOR;
      }

      const roll = random();
      if (roll < OBSTACLE_CHANCE) {
        return WALL;
      }

      const terrainRoll = (roll - OBSTACLE_CHANCE) / (1 - OBSTACLE_CHANCE);
      if (terrainRoll < DIRT_CHANCE) {
        return FLOOR;
      }
      if (terrainRoll < DIRT_CHANCE + LOW_GRASS_CHANCE) {
        return LOW_GRASS;
      }
      if (terrainRoll < DIRT_CHANCE + LOW_GRASS_CHANCE + TALL_GRASS_CHANCE) {
        return TALL_GRASS;
      }
      if (
        terrainRoll <
        DIRT_CHANCE + LOW_GRASS_CHANCE + TALL_GRASS_CHANCE + SHRUB_CHANCE
      ) {
        return SHRUB;
      }
      return SMALL_TREE;
    }),
  );

  return { width, height, cells };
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
  const groupedItems = new Map<string, BaseItem[]>();
  for (const item of inventory) {
    const items = groupedItems.get(item.name) ?? [];
    items.push(item);
    groupedItems.set(item.name, items);
  }

  return [...groupedItems.entries()]
    .sort(([firstName], [secondName]) => firstName.localeCompare(secondName))
    .map(([name, items], index) => ({
      key: String.fromCharCode("a".charCodeAt(0) + index),
      name,
      count: items.length,
      item: items[0],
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

export function createDummy(map: GameMap, player: Player): Creature {
  for (let distance = 1; distance < map.width + map.height; distance += 1) {
    for (let x = 1; x < map.width - 1; x += 1) {
      for (let y = 1; y < map.height - 1; y += 1) {
        if (
          Math.abs(x - player.x) + Math.abs(y - player.y) === distance &&
          !blocksMovementOrVision(map.cells[x][y])
        ) {
          return {
            x,
            y,
            glyph: "d",
            name: "dummy",
            health: 10,
            maxHealth: 10,
            damage: 1,
            movement: "walking",
          };
        }
      }
    }
  }

  throw new RangeError("Could not place a dummy on the map.");
}

export function createCreatures(
  map: GameMap,
  player: Player,
  creaturesPerType: number,
  random: () => number = Math.random,
  existingCreatures: Creature[] = [],
): Creature[] {
  if (!Number.isInteger(creaturesPerType) || creaturesPerType < 0) {
    throw new RangeError("Creature count must be a non-negative integer.");
  }
  if (creaturesPerType === 0) {
    return [];
  }

  const occupiedCells = new Set(
    existingCreatures.map((creature) => `${creature.x},${creature.y}`),
  );
  occupiedCells.add(`${player.x},${player.y}`);

  const openCells: { x: number; y: number }[] = [];
  for (let x = 1; x < map.width - 1; x += 1) {
    for (let y = 1; y < map.height - 1; y += 1) {
      if (
        !blocksMovementOrVision(map.cells[x][y]) &&
        !occupiedCells.has(`${x},${y}`)
      ) {
        openCells.push({ x, y });
      }
    }
  }

  const requiredCells = CREATURE_TYPES.length * creaturesPerType;
  if (openCells.length < requiredCells) {
    throw new RangeError("Not enough open map cells to place all creatures.");
  }

  for (let index = openCells.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(random() * (index + 1));
    [openCells[index], openCells[swapIndex]] = [
      openCells[swapIndex],
      openCells[index],
    ];
  }

  const creatures: Creature[] = [];
  let cellIndex = 0;
  for (const type of CREATURE_TYPES) {
    for (let count = 0; count < creaturesPerType; count += 1) {
      const { x, y } = openCells[cellIndex];
      cellIndex += 1;
      creatures.push({ ...type, x, y, health: type.maxHealth });
    }
  }
  return creatures;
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
    nextPosition.y >= map.height ||
    blocksMovementOrVision(map.cells[nextPosition.x][nextPosition.y])
  ) {
    return { player, creatures };
  }

  const targetCreature = creatures.find(
    (creature) =>
      creature.x === nextPosition.x && creature.y === nextPosition.y,
  );
  if (targetCreature) {
    const damageToCreature = Math.min(5, targetCreature.health);
    const damageToPlayer = Math.min(targetCreature.damage, player.health);
    const updatedCreatures = creatures
      .map((creature) =>
        creature === targetCreature
          ? { ...creature, health: creature.health - damageToCreature }
          : creature,
      )
      .filter((creature) => creature.health > 0);

    return {
      player: { ...player, health: player.health - damageToPlayer },
      creatures: updatedCreatures,
      combatDamage: {
        creatureName: targetCreature.name,
        damageToCreature,
        damageToPlayer,
        creatureDied: targetCreature.health <= damageToCreature,
      },
    };
  }

  return {
    player: { ...player, ...nextPosition },
    creatures,
  };
}
