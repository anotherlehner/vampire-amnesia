import type { CreatureAIType } from "./creatureAi";
import type { MessageLog } from "./messageLog";
import type { GameRenderer } from "./renderer";
import {
  CAVE_ENTRANCE,
  FLOOR,
  LOW_GRASS,
  ROCK,
  SHRUB,
  STAIRS_DOWN,
  STAIRS_UP,
  TALL_GRASS,
  TREE,
  WALL,
} from "./constants";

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

export interface GameState {
  currentMapId: string;
  mapStack: string[];
  maps: Record<string, GameMapState>;
  inventory: BaseItem[];
  turn: number;
}

export interface GameMapState {
  id: string;
  map: GameMap;
  player: Player;
  creatures: Creature[];
  groundItems: BaseItem[];
  exploredCells: Set<number>;
  caveEntranceId?: string;
  depth?: number;
  parentMapId?: string;
  returnPosition?: { x: number; y: number };
}

export type Direction = "up" | "down" | "left" | "right";
export type TurnAction = Direction | "wait" | "enter" | "ascend";

export interface VampireAmnesia {
  start: (target: HTMLElement | string) => void;
}

export interface LookCursorPosition {
  x: number;
  y: number;
}

export interface GameSession {
  renderer: GameRenderer;
  log: MessageLog;
  game?: GameState;
  lookCursor?: LookCursorPosition;
  gameOver: boolean;
  helpOpen: boolean;
  gameStarted: boolean;
  inventoryOpen: boolean;
}
