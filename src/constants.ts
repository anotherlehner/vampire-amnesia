export const MAP_WIDTH = 100;
export const MAP_HEIGHT = 100;
export const VIEWPORT_WIDTH = 72;
export const VIEWPORT_HEIGHT = 42;
export const LOG_LINE_COUNT = 5;
export const DEVELOPER_MODE = true;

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
export const DEFAULT_CAVE_ENTRANCE_COUNT = 20;
export const PLAYER_START_LEVEL = 1;
export const PLAYER_START_HEALTH = 20;
export const PLAYER_HEALTH_PER_LEVEL = 5;
export const BASE_EXPERIENCE_THRESHOLD = 10;
export const EXPERIENCE_PER_MONSTER_KILL = 5;
export const SKILL_SUCCESS_THRESHOLD = 5;
export const PLAYER_SKILL_NAME = "player-skill";

export const GAME_START_TIME_SECONDS = 20 * 60 * 60;
export const SECONDS_PER_DAY = 24 * 60 * 60;
export const DAY_START_HOUR = 6;
export const NIGHT_START_HOUR = 18;
export const PALETTE_TRANSITION_SECONDS = 30 * 60;
export const SUN_WARNING_SECONDS_BEFORE_TRANSITION = 10 * 60;
export const ACTION_TIME_SECONDS = {
  move: 5 * 60,
  combat: 10,
  pickup: 10,
  wait: 5 * 60,
  mapTransition: 5 * 60,
  useInventoryItem: 10,
} as const;

export type InputContext =
  | "welcome"
  | "gameplay"
  | "help"
  | "look"
  | "inventory"
  | "terminal"
  | "game-over";

export type InputAction =
  | "start"
  | "up"
  | "down"
  | "left"
  | "right"
  | "wait"
  | "enter"
  | "ascend"
  | "contextual"
  | "help"
  | "look"
  | "inventory"
  | "close"
  | "inventory-previous"
  | "inventory-next"
  | "confirm"
  | "restart";

export type ControlMap = ReadonlyMap<string, InputAction>;
export type ContextControlMap = ReadonlyMap<InputContext, ControlMap>;

function createControlMap(
  entries: ReadonlyArray<readonly [string, InputAction]>,
): ControlMap {
  return new Map(entries);
}

function createContextControlMap(
  entries: ReadonlyArray<readonly [InputContext, ControlMap]>,
): ContextControlMap {
  return new Map(entries);
}

export const KEYBOARD_CONTROLS = createContextControlMap([
  ["welcome", createControlMap([["any", "start"]])],
  [
    "gameplay",
    createControlMap([
      ["ArrowUp", "up"],
      ["ArrowDown", "down"],
      ["ArrowLeft", "left"],
      ["ArrowRight", "right"],
      [".", "wait"],
      [">", "enter"],
      ["<", "ascend"],
      ["h", "help"],
      ["l", "look"],
      ["i", "inventory"],
    ]),
  ],
  ["help", createControlMap([["Escape", "close"]])],
  [
    "look",
    createControlMap([
      ["ArrowUp", "up"],
      ["ArrowDown", "down"],
      ["ArrowLeft", "left"],
      ["ArrowRight", "right"],
      ["Escape", "close"],
    ]),
  ],
  [
    "inventory",
    createControlMap([
      ["ArrowUp", "inventory-previous"],
      ["ArrowDown", "inventory-next"],
      ["Enter", "confirm"],
      ["Escape", "close"],
    ]),
  ],
  ["terminal", createControlMap([])],
  [
    "game-over",
    createControlMap([
      ["Enter", "restart"],
      ["r", "restart"],
    ]),
  ],
]);

export const GAMEPAD_CONTROLS = createContextControlMap([
  ["welcome", createControlMap([["any-button", "start"]])],
  [
    "gameplay",
    createControlMap([
      ["button:12", "up"],
      ["button:13", "down"],
      ["button:14", "left"],
      ["button:15", "right"],
      ["axis:0:-1", "left"],
      ["axis:0:1", "right"],
      ["axis:1:-1", "up"],
      ["axis:1:1", "down"],
      ["button:5", "wait"],
      ["button:7", "contextual"],
      ["button:9", "help"],
      ["button:2", "look"],
      ["button:3", "inventory"],
    ]),
  ],
  ["help", createControlMap([["button:1", "close"]])],
  [
    "look",
    createControlMap([
      ["button:12", "up"],
      ["button:13", "down"],
      ["button:14", "left"],
      ["button:15", "right"],
      ["axis:0:-1", "left"],
      ["axis:0:1", "right"],
      ["axis:1:-1", "up"],
      ["axis:1:1", "down"],
      ["button:1", "close"],
    ]),
  ],
  [
    "inventory",
    createControlMap([
      ["button:12", "inventory-previous"],
      ["button:13", "inventory-next"],
      ["axis:1:-1", "inventory-previous"],
      ["axis:1:1", "inventory-next"],
      ["button:0", "confirm"],
      ["button:1", "close"],
    ]),
  ],
  ["terminal", createControlMap([])],
  ["game-over", createControlMap([["button:0", "restart"]])],
]);

export const GAMEPAD_AXIS_DEADZONE = 0.45;
export const GAMEPAD_REPEAT_DELAY_MS = 350;
export const GAMEPAD_REPEAT_INTERVAL_MS = 140;

export const CREATURE_TYPES = [
  {
    glyph: "m",
    name: "Monkey",
    baseHealth: 15,
    damage: 4,
    aiType: "monkey",
    skillName: "monkey-skill",
  },
  {
    glyph: "A",
    name: "Ape",
    baseHealth: 30,
    damage: 6,
    aiType: "ape",
    skillName: "ape-skill",
  },
  {
    glyph: "G",
    name: "Gargoyle",
    baseHealth: 10,
    damage: 6,
    aiType: "gargoyle",
    skillName: "gargoyle-skill",
  },
  {
    glyph: "t",
    name: "Tortoise",
    baseHealth: 30,
    damage: 1,
    aiType: "tortoise",
    skillName: "tortoise-skill",
  },
] as const;
