import { describe, expect, it } from "vitest";
import {
  advancePlayerTurn,
  createGameState,
  getInventoryEntries,
  getViewportOffset,
  movePlayer,
  pickUpItemsAtPosition,
  useInventoryItem,
  useSkill,
} from "../src/game";
import {
  awardPlayerExperience,
  experienceRequiredForLevel,
} from "../src/progression";
import {
  createPlayer,
  createHealthPotion,
  createCreatures,
} from "../src/factory";
import {
  ACTION_TIME_SECONDS,
  CELLULAR_CREATURES_PER_TYPE,
  DAY_START_HOUR,
  FLOOR,
  LOW_GRASS,
  MAP_HEIGHT,
  MAP_WIDTH,
  NIGHT_START_HOUR,
  PALETTE_TRANSITION_SECONDS,
  SHRUB,
  TREE,
  TALL_GRASS,
  VIEWPORT_HEIGHT,
  VIEWPORT_WIDTH,
  WALL,
  SECONDS_PER_DAY,
  SUN_WARNING_SECONDS_BEFORE_TRANSITION,
} from "../src/constants";
import type { GameMap } from "../src/model";
import { blocksMovementOrVision } from "../src/map";

function createTestMap(width = MAP_WIDTH, height = MAP_HEIGHT): GameMap {
  const cells = Array.from({ length: width }, (_, x) =>
    Array.from({ length: height }, (_, y) =>
      x === 0 || y === 0 || x === width - 1 || y === height - 1
        ? WALL
        : FLOOR,
    ),
  );
  return { width, height, cells };
}

describe("createPlayer", () => {
  it("places the player at the world center", () => {
    expect(createPlayer(createTestMap())).toEqual({
      x: Math.floor(MAP_WIDTH / 2),
      y: Math.floor(MAP_HEIGHT / 2),
      glyph: "@",
      health: 20,
      maxHealth: 20,
      level: 1,
      experience: 0,
      skills: [{ name: "player-skill" }],
    });
  });
});

describe("items", () => {
  it("creates health potions and picks up items on the player's cell", () => {
    const player = createPlayer(createTestMap());
    const potion = createHealthPotion(player.x + 1, player.y);
    const otherPotion = createHealthPotion(player.x + 2, player.y);

    expect(potion).toMatchObject({
      type: "health-potion",
      name: "health potion",
      glyph: "!",
      x: player.x + 1,
      y: player.y,
    });
    expect(pickUpItemsAtPosition(player, [potion, otherPotion])).toEqual({
      pickedUp: [],
      remainingItems: [potion, otherPotion],
    });
    player.x += 1;
    expect(pickUpItemsAtPosition(player, [potion, otherPotion])).toEqual({
      pickedUp: [potion],
      remainingItems: [otherPotion],
    });
  });

  it("sorts and counts inventory items, then uses one by its letter key", () => {
    const player = createPlayer(createTestMap());
    player.health = 12;
    const potions = [
      createHealthPotion(1, 1),
      createHealthPotion(2, 2),
      createHealthPotion(3, 3),
    ];
    const inventory = [
      { name: "zinc key", glyph: "?", x: 0, y: 0 },
      ...potions,
      { name: "antidote", glyph: "!", x: 0, y: 0 },
    ];

    expect(getInventoryEntries(inventory).map(({ key, name, count }) => ({
      key,
      name,
      count,
    }))).toEqual([
      { key: "a", name: "antidote", count: 1 },
      { key: "b", name: "health potion", count: 3 },
      { key: "c", name: "zinc key", count: 1 },
    ]);
    const result = useInventoryItem(player, inventory, "b", 7);

    expect(result).toMatchObject({
      player: { health: 20 },
      inventory: expect.not.arrayContaining([potions[0]]),
      events: [
        {
          type: "item-used",
          itemName: "health potion",
          healthRestored: 8,
          turn: 7,
        },
      ],
    });
    expect(player.health).toBe(12);
    expect(inventory).toHaveLength(5);
    expect(result?.inventory).toHaveLength(4);
    expect(getInventoryEntries(result?.inventory ?? [])[1].count).toBe(2);
  });

  it("does not heal above maximum health or use an invalid key", () => {
    const player = createPlayer(createTestMap());
    const potion = createHealthPotion(1, 1);
    const inventory = [potion];

    const result = useInventoryItem(player, inventory, "a", 3);

    if (!result) {
      throw new Error("Expected the health potion to be usable");
    }
    expect(result).toMatchObject({
      player: { health: player.maxHealth },
      inventory: [],
      events: [
        {
          type: "item-used",
          itemName: "health potion",
          healthRestored: 0,
          turn: 3,
        },
      ],
    });
    expect(player.health).toBe(20);
    expect(inventory).toEqual([potion]);
    expect(useInventoryItem(result.player, result.inventory, "a", 4)).toBeNull();
  });
});

describe("sun transition warnings", () => {
  it("warns once when a turn crosses dawn or dusk, including the next day", () => {
    const gameAt = (seconds: number) => {
      const game = createGameState();
      const location = game.maps[game.currentMapId];
      location.creatures = [];
      location.groundItems = [];
      return { ...game, gameTimeSeconds: seconds };
    };
    const dawnWarningTime =
      DAY_START_HOUR * 60 * 60 -
      PALETTE_TRANSITION_SECONDS -
      SUN_WARNING_SECONDS_BEFORE_TRANSITION;
    const duskWarningTime =
      NIGHT_START_HOUR * 60 * 60 -
      PALETTE_TRANSITION_SECONDS -
      SUN_WARNING_SECONDS_BEFORE_TRANSITION;
    const dawn = advancePlayerTurn(
      gameAt(dawnWarningTime - ACTION_TIME_SECONDS.wait),
      "wait",
    );
    const afterDawn = advancePlayerTurn(dawn.game, "wait");
    const dusk = advancePlayerTurn(
      gameAt(duskWarningTime - ACTION_TIME_SECONDS.wait),
      "wait",
    );
    const nextDayDawn = advancePlayerTurn(
      gameAt(SECONDS_PER_DAY + dawnWarningTime - ACTION_TIME_SECONDS.wait),
      "wait",
    );

    expect(dawn.events.map(({ type }) => type)).toContain("sunrise-warning");
    expect(afterDawn.events.map(({ type }) => type)).not.toContain(
      "sunrise-warning",
    );
    expect(dusk.events.map(({ type }) => type)).toContain("sunset-warning");
    expect(nextDayDawn.events.map(({ type }) => type)).toContain(
      "sunrise-warning",
    );
  });
});

describe("createCreatures", () => {
  it("creates one of each creature type with the specified stats", () => {
    const map = createTestMap();
    const player = createPlayer(map);
    const creatures = createCreatures(map, player, 1, () => 0);

    expect(creatures).toMatchObject([
      {
        name: "Monkey",
        glyph: "m",
        health: 15,
        maxHealth: 15,
        damage: 4,
        ai: { type: "monkey" },
      },
      {
        name: "Ape",
        glyph: "A",
        health: 30,
        maxHealth: 30,
        damage: 6,
        ai: { type: "ape" },
      },
      {
        name: "Gargoyle",
        glyph: "G",
        health: 10,
        maxHealth: 10,
        damage: 6,
        ai: { type: "gargoyle" },
      },
      {
        name: "Tortoise",
        glyph: "t",
        health: 30,
        maxHealth: 30,
        damage: 1,
        ai: { type: "tortoise" },
      },
    ]);

    const positions = creatures.map(({ x, y }) => `${x},${y}`);
    expect(new Set(positions).size).toBe(creatures.length);
    expect(positions).not.toContain(`${player.x},${player.y}`);
    for (const creature of creatures) {
      expect(blocksMovementOrVision(map.cells[creature.x][creature.y])).toBe(
        false,
      );
    }
  });

  it("creates multiple dispersed creatures per type when requested", () => {
    const map = createTestMap();
    const player = createPlayer(map);
    const creatures = createCreatures(
      map,
      player,
      CELLULAR_CREATURES_PER_TYPE,
      () => 0.5,
    );

    expect(creatures).toHaveLength(40);
    for (const name of ["Monkey", "Ape", "Gargoyle", "Tortoise"]) {
      expect(creatures.filter((creature) => creature.name === name)).toHaveLength(
        CELLULAR_CREATURES_PER_TYPE,
      );
    }
  });

  it("scales creature levels and health around the player's level", () => {
    const map = createTestMap();
    const player = {
      ...createPlayer(map),
      level: 3,
    };
    const lower = createCreatures(map, player, 1, () => 0);
    const equal = createCreatures(map, player, 1, () => 0.5);
    const higher = createCreatures(map, player, 1, () => 0.99);

    expect(lower.map(({ level }) => level)).toEqual([2, 2, 2, 2]);
    expect(lower.map(({ maxHealth }) => maxHealth)).toEqual([
      30, 60, 20, 60,
    ]);
    expect(equal.map(({ level }) => level)).toEqual([3, 3, 3, 3]);
    expect(higher.map(({ level }) => level)).toEqual([4, 4, 4, 4]);
    expect(lower.map(({ skills }) => skills[0].name)).toEqual([
      "monkey-skill",
      "ape-skill",
      "gargoyle-skill",
      "tortoise-skill",
    ]);
  });

  it("does not place a creature on the player's cell in a full tiny map", () => {
    const map: GameMap = {
      width: 5,
      height: 5,
      cells: [
        [WALL, WALL, WALL, WALL, WALL],
        [WALL, FLOOR, WALL, WALL, WALL],
        [WALL, WALL, FLOOR, FLOOR, WALL],
        [WALL, FLOOR, FLOOR, WALL, WALL],
        [WALL, WALL, WALL, WALL, WALL],
      ],
    };
    const player = createPlayer(map);
    const creatures = createCreatures(map, player, 1, () => 0.5);
    const positions = creatures.map(({ x, y }) => `${x},${y}`);

    expect(creatures).toHaveLength(4);
    expect(new Set(positions).size).toBe(4);
    expect(positions).not.toContain(`${player.x},${player.y}`);
  });

  it("randomly assigns apes as hostile and records each creature's home", () => {
    const map = createTestMap();
    const player = createPlayer(map);
    const hostileApe = createCreatures(map, player, 1, () => 0)[1];
    const nonHostileApe = createCreatures(map, player, 1, () => 0.5)[1];

    expect(hostileApe.ai.hostile).toBe(true);
    expect(nonHostileApe.ai.hostile).toBe(false);
    for (const creature of [hostileApe, nonHostileApe]) {
      expect(creature.ai).toMatchObject({
        originX: creature.x,
        originY: creature.y,
      });
    }
  });

  it("rejects invalid counts and maps without enough open cells", () => {
    const map = createTestMap(3, 3);
    const player = createPlayer(map);

    expect(() => createCreatures(map, player, -1)).toThrow(RangeError);
    expect(() => createCreatures(map, player, 1)).toThrow(RangeError);
  });

  it("uses each creature's damage when the player bumps into it", () => {
    const map = createTestMap();
    const player = createPlayer(map);
    map.cells[player.x + 1][player.y] = FLOOR;
    const creatures = createCreatures(map, player, 1, () => 0);

    for (const creature of creatures) {
      const target = { ...creature, x: player.x + 1, y: player.y };
      const result = movePlayer(
        { ...player },
        map,
        "right",
        [target],
        () => 0.99,
      );
      expect(result.combatDamage?.damageToPlayer).toBe(creature.damage);
    }
  });

  describe("skills and progression", () => {
    it("uses a strict greater-than-5 d20 success threshold", () => {
      expect(useSkill({ name: "test-skill" }, () => 0.2)).toEqual({
        skillName: "test-skill",
        roll: 5,
        success: false,
      });
      expect(useSkill({ name: "test-skill" }, () => 0.25)).toEqual({
        skillName: "test-skill",
        roll: 6,
        success: true,
      });
    });

    it("calculates target-level thresholds and carries XP across level-ups", () => {
      const player = createPlayer(createTestMap());
      const leveled = awardPlayerExperience(player, 55);

      expect(experienceRequiredForLevel(2)).toBe(20);
      expect(experienceRequiredForLevel(3)).toBe(30);
      expect(leveled).toMatchObject({
        level: 3,
        experience: 5,
        health: 30,
        maxHealth: 30,
      });
      expect(player).toMatchObject({
        level: 1,
        experience: 0,
        health: 20,
        maxHealth: 20,
      });
    });

    it("does not deal damage or award XP when both combat skills fail", () => {
      const map = createTestMap();
      const player = createPlayer(map);
      const creature = createCreatures(map, player, 1, () => 0)[0];
      const target = { ...creature, x: player.x + 1, y: player.y };
      const result = movePlayer(
        player,
        map,
        "right",
        [target],
        () => 0.2,
      );

      expect(result.player).toMatchObject({ health: 20, experience: 0 });
      expect(result.creatures[0]).toMatchObject({ health: creature.health });
      expect(result.combatDamage).toMatchObject({
        damageToCreature: 0,
        damageToPlayer: 0,
        experienceGained: 0,
        playerAttack: { roll: 5, success: false },
        creatureCounterattack: { roll: 5, success: false },
      });
    });

    it("emits level-up events in level order after a monster kill", () => {
      const game = createGameState();
      const location = game.maps[game.currentMapId];
      const player = {
        ...location.player,
        experience: 15,
      };
      location.player = player;
      const creature = {
        ...location.creatures[0],
        x: player.x + 1,
        y: player.y,
        health: 5,
      };
      location.creatures = [creature];
      const randomValues = [0.99, 0];
      const transition = advancePlayerTurn(
        game,
        "right",
        () => randomValues.shift() ?? 0,
      );
      const eventTypes = transition.events.map(({ type }) => type);

      expect(transition.game.maps.forest.player).toMatchObject({
        level: 2,
        experience: 0,
        health: 25,
        maxHealth: 25,
      });
      expect(eventTypes.indexOf("player-attacked-creature"))
        .toBeLessThan(eventTypes.indexOf("player-leveled-up"));
      expect(eventTypes.indexOf("player-leveled-up"))
        .toBeLessThan(eventTypes.indexOf("turn-advanced"));
    });
  });

  it("does not reduce player health below zero during a creature attack", () => {
    const map = createTestMap();
    const player = createPlayer(map);
    player.health = 2;
    const creature = createCreatures(map, player, 1, () => 0)[1];
    const target = { ...creature, x: player.x + 1, y: player.y };

    expect(
      movePlayer(player, map, "right", [target], () => 0.99).player.health,
    ).toBe(0);
  });
});

describe("getViewportOffset", () => {
  it("keeps the player centered while the viewport can scroll", () => {
    const map = createTestMap();
    const player = createPlayer(map);

    expect(getViewportOffset(map, player)).toEqual({
      x: player.x - Math.floor(VIEWPORT_WIDTH / 2),
      y: player.y - Math.floor(VIEWPORT_HEIGHT / 2),
    });
  });

  it("clamps the viewport at map edges and lets the player move off-center", () => {
    const map = createTestMap();
    const player = createPlayer(map);

    expect(
      getViewportOffset(map, {
        ...player,
        x: 1,
        y: 1,
      }),
    ).toEqual({
      x: 0,
      y: 0,
    });
    expect(
      getViewportOffset(map, {
        ...player,
        x: MAP_WIDTH - 2,
        y: MAP_HEIGHT - 2,
      }),
    ).toEqual({
      x: MAP_WIDTH - VIEWPORT_WIDTH,
      y: MAP_HEIGHT - VIEWPORT_HEIGHT,
    });
  });
});

describe("movePlayer", () => {
  it("moves one cell in the requested direction", () => {
    const map = createTestMap();
    const player = createPlayer(map);

    expect(movePlayer(player, map, "right")).toEqual({
      player: { ...player, x: player.x + 1 },
      creatures: [],
    });
    expect(player).toEqual({
      x: Math.floor(MAP_WIDTH / 2),
      y: Math.floor(MAP_HEIGHT / 2),
      glyph: "@",
      health: 20,
      maxHealth: 20,
      level: 1,
      experience: 0,
      skills: [{ name: "player-skill" }],
    });
  });

  it("does not move into a wall", () => {
    const map = createTestMap();
    const player = {
      x: 1,
      y: 1,
      glyph: "@" as const,
      health: 30,
      maxHealth: 30,
      level: 1,
      experience: 0,
      skills: [{ name: "player-skill" }],
    };

    const left = movePlayer(player, map, "left");
    const up = movePlayer(player, map, "up");

    expect(left.player).toBe(player);
    expect(left.blockedBy).toBe(WALL);
    expect(up.player).toBe(player);
    expect(up.blockedBy).toBe(WALL);
  });

  it("allows movement through grass and shrubs but not trees", () => {
    const map = createTestMap();
    const player = createPlayer(map);

    for (const terrain of [LOW_GRASS, TALL_GRASS, SHRUB] as const) {
      map.cells[player.x + 1][player.y] = terrain;
      expect(movePlayer(player, map, "right")).toMatchObject({
        player: { x: player.x + 1, y: player.y },
      });
    }

    map.cells[player.x + 1][player.y] = TREE;
    const blocked = movePlayer(player, map, "right");
    expect(blocked.player).toBe(player);
    expect(blocked.blockedBy).toBe(TREE);
  });

  it("damages the player and creature and provokes it when bumped", () => {
    const map = createTestMap();
    const player = createPlayer(map);
    const monkey = {
      x: player.x + 1,
      y: player.y,
      glyph: "m",
      name: "Monkey",
      health: 10,
      maxHealth: 15,
      damage: 4,
      level: 1,
      skills: [{ name: "monkey-skill" }],
      ai: {
        type: "monkey" as const,
        originX: player.x + 1,
        originY: player.y,
        hostile: false,
      },
    };

    const firstHit = movePlayer(
      player,
      map,
      "right",
      [monkey],
      () => 0.99,
    );
    expect(firstHit.player).toMatchObject({
      x: player.x,
      health: 16,
      experience: 0,
    });
    expect(firstHit.creatures).toEqual([
      {
        ...monkey,
        health: 5,
        ai: { ...monkey.ai, hostile: true, provoked: true },
      },
    ]);
    expect(firstHit.attackedCreatureAI).toBe(firstHit.creatures[0].ai);
    expect(firstHit.combatDamage).toEqual({
      creatureName: "Monkey",
      damageToCreature: 5,
      damageToPlayer: 4,
      creatureDied: false,
      playerAttack: {
        skillName: "player-skill",
        roll: 20,
        success: true,
      },
      creatureCounterattack: {
        skillName: "monkey-skill",
        roll: 20,
        success: true,
      },
      experienceGained: 0,
    });

    const secondHit = movePlayer(
      firstHit.player,
      map,
      "right",
      firstHit.creatures,
      () => 0.99,
    );
    expect(secondHit.player).toMatchObject({
      health: 12,
      experience: 5,
    });
    expect(secondHit.creatures).toEqual([]);
    expect(secondHit.combatDamage).toEqual({
      creatureName: "Monkey",
      damageToCreature: 5,
      damageToPlayer: 4,
      creatureDied: true,
      playerAttack: {
        skillName: "player-skill",
        roll: 20,
        success: true,
      },
      creatureCounterattack: {
        skillName: "monkey-skill",
        roll: 20,
        success: true,
      },
      experienceGained: 5,
    });
  });

  it("allows bumping into a monkey in a tree and provokes it", () => {
    const map = createTestMap();
    const player = createPlayer(map);
    const monkey = {
      x: player.x + 1,
      y: player.y,
      glyph: "m",
      name: "Monkey",
      health: 15,
      maxHealth: 15,
      damage: 4,
      level: 1,
      skills: [{ name: "monkey-skill" }],
      ai: {
        type: "monkey" as const,
        originX: player.x + 1,
        originY: player.y,
        hostile: false,
      },
    };
    map.cells[monkey.x][monkey.y] = TREE;

    const result = movePlayer(
      player,
      map,
      "right",
      [monkey],
      () => 0.99,
    );

    expect(result.player).toMatchObject({ x: player.x, health: 16 });
    expect(result.creatures[0]).toMatchObject({
      health: 10,
      ai: { hostile: true, provoked: true },
    });
  });

  it("stops the player at the world boundary", () => {
    const map = createTestMap();
    const player = {
      x: map.width - 2,
      y: 50,
      glyph: "@" as const,
      health: 30,
      maxHealth: 30,
      level: 1,
      experience: 0,
      skills: [{ name: "player-skill" }],
    };

    expect(movePlayer(player, map, "right").player).toBe(player);
  });
});
