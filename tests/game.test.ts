import { describe, expect, it } from "vitest";
import {
  blocksMovementOrVision,
  createPlayer,
  createHealthPotion,
  createCreatures,
  CELLULAR_CREATURES_PER_TYPE,
  FLOOR,
  GameMap,
  getInventoryEntries,
  getViewportOffset,
  LOW_GRASS,
  MAP_HEIGHT,
  MAP_WIDTH,
  movePlayer,
  pickUpItemsAtPosition,
  useInventoryItem,
  SHRUB,
  TREE,
  TALL_GRASS,
  VIEWPORT_HEIGHT,
  VIEWPORT_WIDTH,
  WALL,
} from "../src/game";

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
      x: 50,
      y: 50,
      glyph: "@",
      health: 30,
      maxHealth: 30,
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
    expect(useInventoryItem(player, inventory, "b")).toBe(potions[0]);
    expect(player.health).toBe(22);
    expect(inventory).toHaveLength(4);
    expect(getInventoryEntries(inventory)[1].count).toBe(2);
  });

  it("does not heal above maximum health or use an invalid key", () => {
    const player = createPlayer(createTestMap());
    const potion = createHealthPotion(1, 1);
    const inventory = [potion];

    expect(useInventoryItem(player, inventory, "a")).toBe(potion);
    expect(player.health).toBe(player.maxHealth);
    expect(inventory).toEqual([]);
    expect(useInventoryItem(player, inventory, "a")).toBeNull();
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
        movement: "walking" as const,
      },
      {
        name: "Ape",
        glyph: "A",
        health: 30,
        maxHealth: 30,
        damage: 6,
        movement: "walking",
      },
      {
        name: "Gargoyle",
        glyph: "G",
        health: 10,
        maxHealth: 10,
        damage: 6,
        movement: "flying",
      },
      {
        name: "Tortoise",
        glyph: "t",
        health: 30,
        maxHealth: 30,
        damage: 0,
        movement: "walking",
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
      const result = movePlayer({ ...player }, map, "right", [target]);
      expect(result.combatDamage?.damageToPlayer).toBe(creature.damage);
    }
  });

  it("does not reduce player health below zero during a creature attack", () => {
    const map = createTestMap();
    const player = createPlayer(map);
    player.health = 2;
    const creature = createCreatures(map, player, 1, () => 0)[1];
    const target = { ...creature, x: player.x + 1, y: player.y };

    expect(movePlayer(player, map, "right", [target]).player.health).toBe(0);
  });
});

describe("getViewportOffset", () => {
  it("keeps the player centered while the viewport can scroll", () => {
    const map = createTestMap();
    const player = createPlayer(map);

    expect(VIEWPORT_WIDTH).toBe(60);
    expect(VIEWPORT_HEIGHT).toBe(35);
    expect(getViewportOffset(map, player)).toEqual({ x: 20, y: 33 });
  });

  it("clamps the viewport at map edges and lets the player move off-center", () => {
    const map = createTestMap();

    expect(
      getViewportOffset(map, {
        x: 1,
        y: 1,
        glyph: "@",
        health: 30,
        maxHealth: 30,
      }),
    ).toEqual({
      x: 0,
      y: 0,
    });
    expect(
      getViewportOffset(map, {
        x: 98,
        y: 98,
        glyph: "@",
        health: 30,
        maxHealth: 30,
      }),
    ).toEqual({
      x: 40,
      y: 65,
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
      x: 50,
      y: 50,
      glyph: "@",
      health: 30,
      maxHealth: 30,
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
    };

    expect(movePlayer(player, map, "left").player).toBe(player);
    expect(movePlayer(player, map, "up").player).toBe(player);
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
    expect(movePlayer(player, map, "right").player).toBe(player);
  });

  it("damages the player and creature when bumping into a creature", () => {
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
      movement: "walking" as const,
    };

    const firstHit = movePlayer(player, map, "right", [monkey]);
    expect(firstHit.player).toMatchObject({ x: player.x, health: 26 });
    expect(firstHit.creatures).toEqual([{ ...monkey, health: 5 }]);
    expect(firstHit.combatDamage).toEqual({
      creatureName: "Monkey",
      damageToCreature: 5,
      damageToPlayer: 4,
      creatureDied: false,
    });

    const secondHit = movePlayer(
      firstHit.player,
      map,
      "right",
      firstHit.creatures,
    );
    expect(secondHit.player.health).toBe(22);
    expect(secondHit.creatures).toEqual([]);
    expect(secondHit.combatDamage).toEqual({
      creatureName: "Monkey",
      damageToCreature: 5,
      damageToPlayer: 4,
      creatureDied: true,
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
    };

    expect(movePlayer(player, map, "right").player).toBe(player);
  });
});
