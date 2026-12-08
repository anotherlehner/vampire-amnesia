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
  screen: { foreground: "#2b1a0f", background: "#fff2c8" },
  window: {
    border: "#aa6321",
    foreground: "#2b1a0f",
    background: "#ffe099",
  },
  welcome: { foreground: "#5c2d00", background: "#fff2c8" },
  panel: { foreground: "#352116", background: "#fff2c8" },
  statusBar: {
    foreground: "#2b1a0f",
    background: "#ffe4a8",
    clock: { foreground: "#342000", background: "#ffd45c" },
    health: {
      healthy: { foreground: "#000000", background: "#00aa00" },
      damaged: { foreground: "#000000", background: "#ff0000" },
    },
  },
  terrain: {
    background: "#fff0c2",
    unseen: { foreground: "#fff0c2", background: "#fff0c2" },
    visible: {
      [FLOOR]: "#895735",
      [WALL]: "#6f6255",
      [LOW_GRASS]: "#397f2c",
      [TALL_GRASS]: "#28743a",
      [SHRUB]: "#28643a",
      [TREE]: "#194d2b",
      [CAVE_ENTRANCE]: "#956100",
      [STAIRS_UP]: "#8a6843",
      [STAIRS_DOWN]: "#77431f",
      [ROCK]: "#655e55",
    },
    explored: {
      [FLOOR]: "#b78a64",
      [WALL]: "#9a8a79",
      [LOW_GRASS]: "#78a14d",
      [TALL_GRASS]: "#60956b",
      [SHRUB]: "#58825d",
      [TREE]: "#446f50",
      [CAVE_ENTRANCE]: "#b68a35",
      [STAIRS_UP]: "#aa9272",
      [STAIRS_DOWN]: "#a06d45",
      [ROCK]: "#91887b",
    },
  },
  entities: {
    player: { foreground: "#24170f", background: "#fff0c2" },
    creature: { foreground: "#5b285d", background: "#fff0c2" },
    item: { foreground: "#765000", background: "#fff0c2" },
  },
  cursor: { foreground: "#fff7dc", background: "#5b285d" },
  separator: { foreground: "#70421f", background: "#fff2c8" },
  messages: {
    background: "#fff2c8",
    bright: "#2b1a0f",
    dim: "#69584a",
    dimmest: "#928171",
    welcome: "#2753a0",
    combat: "#9b4b00",
    damage: "#b5212b",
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

function interpolateHexColor(
  from: string,
  to: string,
  amount: number,
): string {
  const channels = [1, 3, 5].map((offset) => {
    const fromChannel = Number.parseInt(from.slice(offset, offset + 2), 16);
    const toChannel = Number.parseInt(to.slice(offset, offset + 2), 16);
    return Math.round(fromChannel + (toChannel - fromChannel) * amount)
      .toString(16)
      .padStart(2, "0");
  });
  return `#${channels.join("")}`;
}

function interpolateColorPair(
  from: ColorPair,
  to: ColorPair,
  amount: number,
): ColorPair {
  return {
    foreground: interpolateHexColor(from.foreground, to.foreground, amount),
    background: interpolateHexColor(from.background, to.background, amount),
  };
}

export function interpolateGamePalette(
  from: GamePalette,
  to: GamePalette,
  amount: number,
): GamePalette {
  return {
    screen: interpolateColorPair(from.screen, to.screen, amount),
    window: {
      border: interpolateHexColor(from.window.border, to.window.border, amount),
      foreground: interpolateHexColor(
        from.window.foreground,
        to.window.foreground,
        amount,
      ),
      background: interpolateHexColor(
        from.window.background,
        to.window.background,
        amount,
      ),
    },
    welcome: interpolateColorPair(from.welcome, to.welcome, amount),
    panel: interpolateColorPair(from.panel, to.panel, amount),
    statusBar: {
      ...interpolateColorPair(from.statusBar, to.statusBar, amount),
      clock: interpolateColorPair(
        from.statusBar.clock,
        to.statusBar.clock,
        amount,
      ),
      health: {
        healthy: interpolateColorPair(
          from.statusBar.health.healthy,
          to.statusBar.health.healthy,
          amount,
        ),
        damaged: interpolateColorPair(
          from.statusBar.health.damaged,
          to.statusBar.health.damaged,
          amount,
        ),
      },
    },
    terrain: {
      background: interpolateHexColor(
        from.terrain.background,
        to.terrain.background,
        amount,
      ),
      unseen: interpolateColorPair(
        from.terrain.unseen,
        to.terrain.unseen,
        amount,
      ),
      visible: {
        [FLOOR]: interpolateHexColor(
          from.terrain.visible[FLOOR],
          to.terrain.visible[FLOOR],
          amount,
        ),
        [WALL]: interpolateHexColor(
          from.terrain.visible[WALL],
          to.terrain.visible[WALL],
          amount,
        ),
        [LOW_GRASS]: interpolateHexColor(
          from.terrain.visible[LOW_GRASS],
          to.terrain.visible[LOW_GRASS],
          amount,
        ),
        [TALL_GRASS]: interpolateHexColor(
          from.terrain.visible[TALL_GRASS],
          to.terrain.visible[TALL_GRASS],
          amount,
        ),
        [SHRUB]: interpolateHexColor(
          from.terrain.visible[SHRUB],
          to.terrain.visible[SHRUB],
          amount,
        ),
        [TREE]: interpolateHexColor(
          from.terrain.visible[TREE],
          to.terrain.visible[TREE],
          amount,
        ),
        [CAVE_ENTRANCE]: interpolateHexColor(
          from.terrain.visible[CAVE_ENTRANCE],
          to.terrain.visible[CAVE_ENTRANCE],
          amount,
        ),
        [STAIRS_UP]: interpolateHexColor(
          from.terrain.visible[STAIRS_UP],
          to.terrain.visible[STAIRS_UP],
          amount,
        ),
        [STAIRS_DOWN]: interpolateHexColor(
          from.terrain.visible[STAIRS_DOWN],
          to.terrain.visible[STAIRS_DOWN],
          amount,
        ),
        [ROCK]: interpolateHexColor(
          from.terrain.visible[ROCK],
          to.terrain.visible[ROCK],
          amount,
        ),
      },
      explored: {
        [FLOOR]: interpolateHexColor(
          from.terrain.explored[FLOOR],
          to.terrain.explored[FLOOR],
          amount,
        ),
        [WALL]: interpolateHexColor(
          from.terrain.explored[WALL],
          to.terrain.explored[WALL],
          amount,
        ),
        [LOW_GRASS]: interpolateHexColor(
          from.terrain.explored[LOW_GRASS],
          to.terrain.explored[LOW_GRASS],
          amount,
        ),
        [TALL_GRASS]: interpolateHexColor(
          from.terrain.explored[TALL_GRASS],
          to.terrain.explored[TALL_GRASS],
          amount,
        ),
        [SHRUB]: interpolateHexColor(
          from.terrain.explored[SHRUB],
          to.terrain.explored[SHRUB],
          amount,
        ),
        [TREE]: interpolateHexColor(
          from.terrain.explored[TREE],
          to.terrain.explored[TREE],
          amount,
        ),
        [CAVE_ENTRANCE]: interpolateHexColor(
          from.terrain.explored[CAVE_ENTRANCE],
          to.terrain.explored[CAVE_ENTRANCE],
          amount,
        ),
        [STAIRS_UP]: interpolateHexColor(
          from.terrain.explored[STAIRS_UP],
          to.terrain.explored[STAIRS_UP],
          amount,
        ),
        [STAIRS_DOWN]: interpolateHexColor(
          from.terrain.explored[STAIRS_DOWN],
          to.terrain.explored[STAIRS_DOWN],
          amount,
        ),
        [ROCK]: interpolateHexColor(
          from.terrain.explored[ROCK],
          to.terrain.explored[ROCK],
          amount,
        ),
      },
    },
    entities: {
      player: interpolateColorPair(
        from.entities.player,
        to.entities.player,
        amount,
      ),
      creature: interpolateColorPair(
        from.entities.creature,
        to.entities.creature,
        amount,
      ),
      item: interpolateColorPair(from.entities.item, to.entities.item, amount),
    },
    cursor: interpolateColorPair(from.cursor, to.cursor, amount),
    separator: interpolateColorPair(from.separator, to.separator, amount),
    messages: {
      background: interpolateHexColor(
        from.messages.background,
        to.messages.background,
        amount,
      ),
      bright: interpolateHexColor(
        from.messages.bright,
        to.messages.bright,
        amount,
      ),
      dim: interpolateHexColor(
        from.messages.dim,
        to.messages.dim,
        amount,
      ),
      dimmest: interpolateHexColor(
        from.messages.dimmest,
        to.messages.dimmest,
        amount,
      ),
      welcome: interpolateHexColor(
        from.messages.welcome,
        to.messages.welcome,
        amount,
      ),
      combat: interpolateHexColor(
        from.messages.combat,
        to.messages.combat,
        amount,
      ),
      damage: interpolateHexColor(
        from.messages.damage,
        to.messages.damage,
        amount,
      ),
    },
  };
}
