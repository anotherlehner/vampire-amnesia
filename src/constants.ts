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

export const CELLULAR_CREATURES_PER_TYPE = 10;
export const PLAYER_ATTACK_DAMAGE = 5;

export const GAME_START_TIME_SECONDS = 20 * 60 * 60;
export const SECONDS_PER_DAY = 24 * 60 * 60;
export const ACTION_TIME_SECONDS = {
  move: 10 * 60,
  combat: 10,
  pickup: 10,
  wait: 10 * 60,
  mapTransition: 10 * 60,
  useInventoryItem: 10,
} as const;

export const CREATURE_TYPES = [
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
] as const;
