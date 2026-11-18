import {
  FLOOR,
  LOW_GRASS,
  SHRUB,
  TALL_GRASS,
  TREE,
  WALL,
} from "./game";
import type { MapCell } from "./game";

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
    },
    explored: {
      [FLOOR]: "#241914",
      [WALL]: "#333333",
      [LOW_GRASS]: "#374e1d",
      [TALL_GRASS]: "#1e4620",
      [SHRUB]: "#163818",
      [TREE]: "#0a250c",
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
    },
    explored: {
      [FLOOR]: "#3b3028",
      [WALL]: "#484151",
      [LOW_GRASS]: "#3e4a2e",
      [TALL_GRASS]: "#304434",
      [SHRUB]: "#304a38",
      [TREE]: "#2e412f",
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
