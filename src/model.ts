import type { CreatureAIType } from "./creatureAi";
import type { DevTerminalState } from "./devTerminal";
import type { GameEventBus } from "./gameEvents";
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
  level: number;
  experience: number;
  skills: Skill[];
}

export interface Skill {
  name: string;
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
  level: number;
  skills: Skill[];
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
  playerAttack: SkillUseResult;
  creatureCounterattack: SkillUseResult;
  experienceGained: number;
}

export interface SkillUseResult {
  skillName: string;
  roll: number;
  success: boolean;
}

export interface PlayerTurnResult {
  player: Player;
  creatures: Creature[];
  attackedCreatureAI?: CreatureAIState;
  combatDamage?: CombatDamage;
  blockedBy?: MapCell;
}

export interface GamePosition {
  readonly x: number;
  readonly y: number;
}

export interface CreatureTurnResult {
  player: Player;
  creatures: Creature[];
  attacks: Array<{
    creatureName: string;
    damage: number;
    skill: SkillUseResult;
  }>;
  actions: Array<
    | {
        type: "move";
        creatureName: string;
        from: GamePosition;
        to: GamePosition;
      }
    | {
        type: "attack";
        creatureName: string;
        damage: number;
        skill: SkillUseResult;
      }
  >;
}

export type GameEvent =
  | Readonly<{
      type: "map-changed";
      fromMapId: string;
      toMapId: string;
      turn: number;
    }>
  | Readonly<{
      type: "player-moved";
      from: GamePosition;
      to: GamePosition;
      turn: number;
    }>
  | Readonly<{
      type: "player-blocked";
      tile: MapCell;
      turn: number;
    }>
  | Readonly<{
      type: "creature-moved";
      creatureName: string;
      from: GamePosition;
      to: GamePosition;
      turn: number;
    }>
  | Readonly<{
      type: "item-picked-up";
      itemName: string;
      turn: number;
    }>
  | Readonly<{
      type: "player-attacked-creature";
      creatureName: string;
      damageToCreature: number;
      damageToPlayer: number;
      playerAttack: SkillUseResult;
      creatureCounterattack: SkillUseResult;
      experienceGained: number;
      turn: number;
    }>
  | Readonly<{
      type: "creature-died";
      creatureName: string;
      turn: number;
    }>
  | Readonly<{
      type: "creature-attacked-player";
      creatureName: string;
      damage: number;
      skill: SkillUseResult;
      turn: number;
    }>
  | Readonly<{
      type: "player-leveled-up";
      level: number;
      maxHealth: number;
      turn: number;
    }>
  | Readonly<{
      type: "item-used";
      itemName: string;
      healthRestored: number;
      turn: number;
    }>
  | Readonly<{
      type: "sunrise-warning";
      turn: number;
    }>
  | Readonly<{
      type: "sunset-warning";
      turn: number;
    }>
  | Readonly<{
      type: "turn-advanced";
      turn: number;
    }>
  | Readonly<{
      type: "player-died";
      turn: number;
    }>;

export interface GameTransition {
  game: GameState;
  events: readonly GameEvent[];
}

export interface InventoryUseResult {
  player: Player;
  inventory: BaseItem[];
  events: readonly GameEvent[];
}

export interface GameState {
  currentMapId: string;
  mapStack: string[];
  maps: Record<string, GameMapState>;
  inventory: BaseItem[];
  turn: number;
  gameTimeSeconds: number;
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
export type TurnAction =
  | Direction
  | "wait"
  | "enter"
  | "ascend"
  | "contextual";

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
  eventBus: GameEventBus;
  game?: GameState;
  lookCursor?: LookCursorPosition;
  gameOver: boolean;
  helpOpen: boolean;
  gameStarted: boolean;
  inventoryOpen: boolean;
  inventorySelection: number;
  devTerminal?: DevTerminalState;
}
