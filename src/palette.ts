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
import type { MapCell } from "./model";

export interface ColorPair {
  foreground: string;
  background: string;
}

export interface GamePalette {
  screen: ColorPair;
  window: {
    border: string;
    foreground: string;
    background: string;
  };
  welcome: ColorPair;
  panel: ColorPair;
  statusBar: ColorPair & {
    clock: ColorPair;
    health: {
      healthy: ColorPair;
      damaged: ColorPair;
    };
  };
  terrain: {
    background: string;
    unseen: ColorPair;
    visible: Record<MapCell, string>;
    explored: Record<MapCell, string>;
  };
  entities: {
    player: ColorPair;
    creature: ColorPair;
    item: ColorPair;
  };
  cursor: ColorPair;
  separator: ColorPair;
  messages: {
    background: string;
    bright: string;
    dim: string;
    dimmest: string;
    welcome: string;
    combat: string;
    damage: string;
  };
}

export const DAY_PALETTE: GamePalette = {
  screen: { foreground: "#ffffff", background: "#000000" },
  window: {
    border: "#404040",
    foreground: "#000000",
    background: "#808080",
  },
  welcome: { foreground: "#ffffff", background: "#000000" },
  panel: { foreground: "#ffffff", background: "#000000" },
  statusBar: {
    foreground: "#1f1b16",
    background: "#f4efe3",
    clock: { foreground: "#000000", background: "#ffff00" },
    health: {
      healthy: { foreground: "#000000", background: "#00aa00" },
      damaged: { foreground: "#000000", background: "#ff0000" },
    },
  },
  terrain: {
    background: "#000000",
    unseen: { foreground: "#000000", background: "#000000" },
    visible: {
      [FLOOR]: "#5c4033",
      [WALL]: "#808080",
      [LOW_GRASS]: "#8bc34a",
      [TALL_GRASS]: "#4caf50",
      [SHRUB]: "#388e3c",
      [TREE]: "#1b5e20",
      [CAVE_ENTRANCE]: "#d4a72c",
      [STAIRS_UP]: "#d6c6a5",
      [STAIRS_DOWN]: "#a36b3c",
      [ROCK]: "#777777",
    },
    explored: {
      [FLOOR]: "#241914",
      [WALL]: "#333333",
      [LOW_GRASS]: "#374e1d",
      [TALL_GRASS]: "#1e4620",
      [SHRUB]: "#163818",
      [TREE]: "#0a250c",
      [CAVE_ENTRANCE]: "#4e3e12",
      [STAIRS_UP]: "#494235",
      [STAIRS_DOWN]: "#422a18",
      [ROCK]: "#303030",
    },
  },
  entities: {
    player: { foreground: "#ffffff", background: "#000000" },
    creature: { foreground: "#ffffff", background: "#000000" },
    item: { foreground: "#ffd54f", background: "#000000" },
  },
  cursor: { foreground: "#000000", background: "#ffffff" },
  separator: { foreground: "#ffffff", background: "#000000" },
  messages: {
    background: "#000000",
    bright: "#ffffff",
    dim: "#a0a0a0",
    dimmest: "#606060",
    welcome: "#0000ff",
    combat: "#ffa500",
    damage: "#ff0000",
  },
};

export const NIGHT_PALETTE: GamePalette = {
  screen: { foreground: "#e8e1f3", background: "#080611" },
  window: {
    border: "#615476",
    foreground: "#f5efff",
    background: "#2b2438",
  },
  welcome: { foreground: "#e6d9ff", background: "#080611" },
  panel: { foreground: "#d8d1e8", background: "#080611" },
  statusBar: {
    foreground: "#eee8ff",
    background: "#191522",
    clock: { foreground: "#ffffff", background: "#800080" },
    health: {
      healthy: { foreground: "#ffffff", background: "#176b37" },
      damaged: { foreground: "#ffffff", background: "#8e3038" },
    },
  },
  terrain: {
    background: "#080611",
    unseen: { foreground: "#080611", background: "#080611" },
    visible: {
      [FLOOR]: "#92765c",
      [WALL]: "#b2a4c5",
      [LOW_GRASS]: "#9dbb73",
      [TALL_GRASS]: "#76aa7d",
      [SHRUB]: "#78b887",
      [TREE]: "#74a27a",
      [CAVE_ENTRANCE]: "#d8b15e",
      [STAIRS_UP]: "#ddd0b6",
      [STAIRS_DOWN]: "#c49b71",
      [ROCK]: "#a49e95",
    },
    explored: {
      [FLOOR]: "#3b3028",
      [WALL]: "#484151",
      [LOW_GRASS]: "#3e4a2e",
      [TALL_GRASS]: "#304434",
      [SHRUB]: "#304a38",
      [TREE]: "#2e412f",
      [CAVE_ENTRANCE]: "#59491f",
      [STAIRS_UP]: "#4f4a40",
      [STAIRS_DOWN]: "#4a3a2a",
      [ROCK]: "#44413c",
    },
  },
  entities: {
    player: { foreground: "#fff1b8", background: "#080611" },
    creature: { foreground: "#f0d8ff", background: "#080611" },
    item: { foreground: "#ffe08a", background: "#080611" },
  },
  cursor: { foreground: "#080611", background: "#e6d9ff" },
  separator: { foreground: "#85779a", background: "#080611" },
  messages: {
    background: "#080611",
    bright: "#eee9ff",
    dim: "#aaa1bf",
    dimmest: "#6c647d",
    welcome: "#8cb4ff",
    combat: "#ffc477",
    damage: "#ff8e8e",
  },
};

export const CAVE_PALETTE: Pick<GamePalette, "terrain" | "entities"> = {
  terrain: {
    background: "#11100f",
    unseen: { foreground: "#11100f", background: "#11100f" },
    visible: {
      [FLOOR]: "#a7977e",
      [WALL]: "#77716a",
      [LOW_GRASS]: "#8b806d",
      [TALL_GRASS]: "#857a68",
      [SHRUB]: "#7d7668",
      [TREE]: "#706b61",
      [CAVE_ENTRANCE]: "#d8b15e",
      [STAIRS_UP]: "#dfd0b1",
      [STAIRS_DOWN]: "#c49b71",
      [ROCK]: "#989188",
    },
    explored: {
      [FLOOR]: "#494239",
      [WALL]: "#393633",
      [LOW_GRASS]: "#423d34",
      [TALL_GRASS]: "#3e392f",
      [SHRUB]: "#3a372f",
      [TREE]: "#35322d",
      [CAVE_ENTRANCE]: "#59491f",
      [STAIRS_UP]: "#4f4a40",
      [STAIRS_DOWN]: "#4a3a2a",
      [ROCK]: "#44413c",
    },
  },
  entities: {
    player: { foreground: "#fff1cf", background: "#11100f" },
    creature: { foreground: "#e5d6c3", background: "#11100f" },
    item: { foreground: "#d8c59d", background: "#11100f" },
  },
};
