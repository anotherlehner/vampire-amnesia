import { describe, expect, it } from "vitest";
import {
  advanceInventoryUse,
  advancePlayerTurn,
  getTurnAction,
} from "../src/game";
import {
  ACTION_TIME_SECONDS,
  CAVE_ENTRANCE,
  FLOOR,
  GAME_START_TIME_SECONDS,
  PLAYER_ATTACK_DAMAGE,
  STAIRS_DOWN,
  STAIRS_UP,
  WALL,
} from "../src/constants";
import { createHealthPotion, createMushroom } from "../src/factory";
import type { GameMap, GameMapState, GameState } from "../src/model";

function advanceGame(game: GameState, action: Parameters<typeof advancePlayerTurn>[1]) {
  return advancePlayerTurn(game, action, () => 0.99).game;
}

function createGameState(): GameState {
  const width = 12;
  const height = 12;
  const map: GameMap = {
    width,
    height,
    environment: "forest",
    caveEntrances: [{ id: "cave-test", x: 8, y: 8 }],
    cells: Array.from({ length: width }, (_, x) =>
      Array.from({ length: height }, (_, y) =>
        x === 0 || y === 0 || x === width - 1 || y === height - 1
          ? WALL
          : FLOOR,
      ),
    ),
  };
  map.cells[8][8] = CAVE_ENTRANCE;
  const forest: GameMapState = {
    id: "forest",
    map,
    player: {
      x: 4,
      y: 4,
      glyph: "@",
      health: 30,
      maxHealth: 30,
      level: 1,
      experience: 0,
      skills: [{ name: "player-skill" }],
    },
    creatures: [
      {
        x: 7,
        y: 4,
        glyph: "G",
        name: "Gargoyle",
        health: 10,
        maxHealth: 10,
        damage: 6,
        level: 1,
        skills: [{ name: "gargoyle-skill" }],
        ai: {
          type: "gargoyle",
          originX: 7,
          originY: 4,
          hostile: false,
          provoked: false,
        },
      },
    ],
    groundItems: [],
    exploredCells: new Set<number>(),
  };
  return {
    currentMapId: forest.id,
    mapStack: [forest.id],
    maps: { [forest.id]: forest },
    inventory: [],
    turn: 1,
    gameTimeSeconds: GAME_START_TIME_SECONDS,
  };
}

describe("turn advancement", () => {
  it("emits movement and pickup events before the turn-completed event", () => {
    const game = createGameState();
    const mushroom = createMushroom(5, 4);
    game.maps.forest.groundItems.push(mushroom);

    const transition = advancePlayerTurn(game, "right");

    expect(transition.events).toContainEqual({
      type: "player-moved",
      from: { x: 4, y: 4 },
      to: { x: 5, y: 4 },
      turn: 2,
    });
    expect(transition.events).toContainEqual({
      type: "item-picked-up",
      itemName: "mushroom",
      turn: 2,
    });
    expect(transition.events[transition.events.length - 1]).toEqual({
      type: "turn-advanced",
      turn: 2,
    });
    expect(transition.game.inventory).toContain(mushroom);
    expect(transition.game.gameTimeSeconds - game.gameTimeSeconds).toBe(
      ACTION_TIME_SECONDS.move + ACTION_TIME_SECONDS.pickup,
    );
  });

  it("emits a blocked event without a movement event", () => {
    const game = createGameState();
    game.maps.forest.map.cells[3][4] = WALL;

    const transition = advancePlayerTurn(game, "left");

    expect(transition.events).not.toContainEqual(
      expect.objectContaining({ type: "player-moved" }),
    );
    expect(transition.events).toContainEqual({
      type: "player-blocked",
      tile: WALL,
      turn: 2,
    });
    expect(transition.events[transition.events.length - 1]).toEqual({
      type: "turn-advanced",
      turn: 2,
    });
    expect(transition.game.gameTimeSeconds - game.gameTimeSeconds).toBe(
      ACTION_TIME_SECONDS.move,
    );
  });

  it("emits a map-change event when entering a cave", () => {
    const game = createGameState();
    game.maps.forest.player = { ...game.maps.forest.player, x: 8, y: 8 };

    const transition = advancePlayerTurn(game, "enter");

    expect(transition.events[0]).toMatchObject({
      type: "map-changed",
      fromMapId: "forest",
      toMapId: "cave:cave-test:0",
    });
    expect(transition.game.gameTimeSeconds - game.gameTimeSeconds).toBe(
      ACTION_TIME_SECONDS.mapTransition,
    );
  });

  it("emits a player-death event after the lethal creature attack", () => {
    const game = createGameState();
    game.maps.forest.player.health = 1;
    game.maps.forest.creatures = [
      {
        ...game.maps.forest.creatures[0],
        x: 5,
        ai: { ...game.maps.forest.creatures[0].ai, provoked: true },
      },
    ];

    const transition = advancePlayerTurn(game, null);

    expect(transition.game.maps.forest.player.health).toBe(0);
    expect(transition.events.slice(-2)).toEqual([
      { type: "turn-advanced", turn: 2 },
      { type: "player-died", turn: 2 },
    ]);
  });

  it("advances the turn and creature AI when movement is blocked", () => {
    const game = createGameState();
    game.maps.forest.map.cells[3][4] = WALL;

    const next = advanceGame(game, "left");

    expect(next.turn).toBe(2);
    expect(next.gameTimeSeconds - game.gameTimeSeconds).toBe(
      ACTION_TIME_SECONDS.move,
    );
    expect(next.maps.forest.player).toMatchObject({ x: 4, y: 4 });
    expect(next.maps.forest.creatures[0]).toMatchObject({ x: 6, y: 4 });
  });

  it("advances a wait action without moving the player", () => {
    const game = createGameState();
    const next = advanceGame(game, "wait");

    expect(next.turn).toBe(2);
    expect(next.gameTimeSeconds - game.gameTimeSeconds).toBe(
      ACTION_TIME_SECONDS.wait,
    );
    expect(next.maps.forest.player).toMatchObject({ x: 4, y: 4 });
    expect(next.maps.forest.creatures[0]).toMatchObject({ x: 6, y: 4 });
  });

  it("maps movement, wait, and cave controls to turn actions", () => {
    expect(getTurnAction(".")).toBe("wait");
    expect(getTurnAction("ArrowUp")).toBe("up");
    expect(getTurnAction(">")).toBe("enter");
    expect(getTurnAction("<")).toBe("ascend");
    expect(getTurnAction("x")).toBeNull();
  });

  it("enters and revisits a cave without replacing its generated map", () => {
    const game = createGameState();
    game.maps.forest.player = { ...game.maps.forest.player, x: 8, y: 8 };

    const entered = advanceGame(game, "contextual");
    const caveId = "cave:cave-test:0";
    const cave = entered.maps[caveId];
    const caveMap = cave.map;
    const cavePlayer = cave.player;
    cave.exploredCells.add(cave.player.y * cave.map.width + cave.player.x);
    cave.groundItems.push(createMushroom(1, 1));
    expect(entered.currentMapId).toBe(caveId);
    expect(entered.mapStack).toEqual(["forest", caveId]);
    expect(cave.map.cells[cave.player.x][cave.player.y]).toBe(STAIRS_UP);

    const returned = advanceGame(entered, "contextual");
    expect(returned.currentMapId).toBe("forest");
    expect(returned.mapStack).toEqual(["forest"]);
    expect(returned.maps.forest.player).toMatchObject({ x: 8, y: 8 });
    expect(returned.maps[caveId].map).toBe(caveMap);

    const revisited = advanceGame(returned, "contextual");
    expect(revisited.currentMapId).toBe(caveId);
    expect(revisited.maps[caveId].map).toBe(caveMap);
    expect(revisited.maps[caveId].player).toEqual(cavePlayer);
    expect(revisited.maps[caveId].exploredCells).toEqual(
      new Set([cave.player.y * cave.map.width + cave.player.x]),
    );
    expect(revisited.maps[caveId].groundItems).toContainEqual(
      createMushroom(1, 1),
    );
  });

  it("preserves player progression when moving between retained maps", () => {
    const game = createGameState();
    game.maps.forest.player = {
      ...game.maps.forest.player,
      x: 8,
      y: 8,
      level: 2,
      experience: 12,
      health: 18,
      maxHealth: 25,
    };

    const entered = advanceGame(game, "contextual");
    expect(entered.maps[entered.currentMapId].player).toMatchObject({
      level: 2,
      experience: 12,
      health: 18,
      maxHealth: 25,
    });

    entered.maps[entered.currentMapId].player = {
      ...entered.maps[entered.currentMapId].player,
      level: 3,
      experience: 4,
      health: 29,
      maxHealth: 30,
    };
    const returned = advanceGame(entered, "contextual");

    expect(returned.maps.forest.player).toMatchObject({
      level: 3,
      experience: 4,
      health: 29,
      maxHealth: 30,
    });
  });

  it("descends to a new level and returns to the parent stair", () => {
    const game = createGameState();
    game.maps.forest.player = { ...game.maps.forest.player, x: 8, y: 8 };
    const entered = advanceGame(game, "enter");
    const caveId = entered.currentMapId;
    const cave = entered.maps[caveId];
    const downstairs = { x: cave.player.x + 1, y: cave.player.y };
    cave.map.cells[downstairs.x][downstairs.y] = STAIRS_DOWN;

    const atStairs = advanceGame(entered, "right");
    const descended = advanceGame(atStairs, "contextual");
    const deeperId = "cave:cave-test:1";
    const deeperMap = descended.maps[deeperId].map;
    expect(descended.currentMapId).toBe(deeperId);
    expect(descended.mapStack).toEqual(["forest", caveId, deeperId]);
    expect(
      descended.maps[deeperId].map.cells[
        descended.maps[deeperId].player.x
      ][descended.maps[deeperId].player.y],
    ).toBe(STAIRS_UP);

    const returned = advanceGame(descended, "contextual");
    expect(returned.currentMapId).toBe(caveId);
    expect(returned.maps[caveId].player).toMatchObject(downstairs);
    expect(returned.mapStack).toEqual(["forest", caveId]);

    const atUpStairs = advanceGame(returned, "left");
    const atDownStairs = advanceGame(atUpStairs, "right");
    const revisited = advanceGame(atDownStairs, "contextual");
    expect(revisited.currentMapId).toBe(deeperId);
    expect(revisited.maps[deeperId].map).toBe(deeperMap);
  });

  it("collects mushrooms into inventory without applying an effect", () => {
    const game = createGameState();
    const mushroom = createMushroom(4, 4);
    game.maps.forest.groundItems.push(mushroom);
    game.maps.forest.player.health = 20;

    const next = advanceGame(game, "wait");

    expect(next.inventory).toEqual([mushroom]);
    expect(next.maps.forest.groundItems).toEqual([]);
    expect(next.maps.forest.player.health).toBe(20);
    expect(next.gameTimeSeconds - game.gameTimeSeconds).toBe(
      ACTION_TIME_SECONDS.wait + ACTION_TIME_SECONDS.pickup,
    );
    expect(
      advancePlayerTurn(game, null).events,
    ).toContainEqual({
      type: "item-picked-up",
      itemName: "mushroom",
      turn: 2,
    });
  });

  it("charges combat as a small action without adding movement time", () => {
    const game = createGameState();
    game.maps.forest.creatures[0] = {
      ...game.maps.forest.creatures[0],
      x: 5,
      y: 4,
    };

    const next = advanceGame(game, "right");

    expect(next.gameTimeSeconds - game.gameTimeSeconds).toBe(
      ACTION_TIME_SECONDS.combat,
    );
    expect(next.turn).toBe(2);
    expect(next.maps.forest.creatures[0].health).toBe(
      game.maps.forest.creatures[0].health - PLAYER_ATTACK_DAMAGE,
    );
  });

  it("advances a full turn when a valid inventory item is used", () => {
    const game = createGameState();
    const potion = createHealthPotion(0, 0);
    game.inventory.push(potion);
    game.maps.forest.player.health = 20;

    const transition = advanceInventoryUse(game, "a");

    expect(transition.game.turn).toBe(2);
    expect(transition.game.gameTimeSeconds - game.gameTimeSeconds).toBe(
      ACTION_TIME_SECONDS.useInventoryItem,
    );
    expect(transition.game.inventory).toEqual([]);
    expect(transition.game.maps.forest.player.health).toBe(30);
    expect(transition.game.maps.forest.creatures[0]).toMatchObject({
      x: 6,
      y: 4,
    });
    expect(transition.events).toContainEqual({
      type: "item-used",
      itemName: "health potion",
      healthRestored: 10,
      turn: 2,
    });
    expect(transition.events[transition.events.length - 1]).toEqual({
      type: "turn-advanced",
      turn: 2,
    });
  });

  it("does not advance time or turns for an invalid inventory selection", () => {
    const game = createGameState();

    expect(advanceInventoryUse(game, "a")).toEqual({ game, events: [] });
  });

  it("ignores cave travel keys when the player is not on a transition cell", () => {
    const game = createGameState();

    expect(advancePlayerTurn(game, "enter")).toEqual({ game, events: [] });
    expect(advancePlayerTurn(game, "ascend")).toEqual({ game, events: [] });
    expect(advancePlayerTurn(game, "contextual")).toEqual({ game, events: [] });
  });
});
