import { describe, expect, it } from "vitest";
import {
  blocksMovementOrVision,
  createPlayer,
  createHealthPotion,
  createRoomMap,
  createDummy,
  createCreatures,
  CELLULAR_CREATURES_PER_TYPE,
  Creature,
  FLOOR,
  getInventoryEntries,
  getViewportOffset,
  LOW_GRASS,
  MAP_HEIGHT,
  MAP_WIDTH,
  movePlayer,
  pickUpItemsAtPosition,
  useInventoryItem,
  SHRUB,
  SMALL_TREE,
  TALL_GRASS,
  VIEWPORT_HEIGHT,
  VIEWPORT_WIDTH,
  WALL,
} from "../src/game";

describe("createRoomMap", () => {
  it("creates a 100 by 100 map in x/y order", () => {
    const map = createRoomMap();

    expect(MAP_WIDTH).toBe(100);
    expect(MAP_HEIGHT).toBe(100);
    expect(map.width).toBe(MAP_WIDTH);
    expect(map.height).toBe(MAP_HEIGHT);
    expect(map.cells).toHaveLength(MAP_WIDTH);
    expect(map.cells[0]).toHaveLength(MAP_HEIGHT);
  });

  it("creates a wall perimeter and dirt floor without obstacles", () => {
    const map = createRoomMap(MAP_WIDTH, MAP_HEIGHT, () => 0.25);

    for (let x = 0; x < map.width; x += 1) {
      for (let y = 0; y < map.height; y += 1) {
        const isPerimeter =
          x === 0 ||
          y === 0 ||
          x === map.width - 1 ||
          y === map.height - 1;

        expect(map.cells[x][y]).toBe(isPerimeter ? WALL : FLOOR);
      }
    }
  });

  it("randomly assigns each flora type to open room cells", () => {
    const terrainRolls = [
      { randomValue: 0.21, terrain: FLOOR },
      { randomValue: 0.5, terrain: LOW_GRASS },
      { randomValue: 0.7, terrain: TALL_GRASS },
      { randomValue: 0.9, terrain: SHRUB },
      { randomValue: 0.98, terrain: SMALL_TREE },
    ];

    for (const { randomValue, terrain } of terrainRolls) {
      const map = createRoomMap(6, 6, () => randomValue);
      expect(map.cells[1][1]).toBe(terrain);
    }
  });

  it("scatters obstacles at 2% density while keeping the start clear", () => {
    let randomCall = 0;
    const map = createRoomMap(MAP_WIDTH, MAP_HEIGHT, () => {
      const value = randomCall % 50 === 0 ? 0.01 : 0.02;
      randomCall += 1;
      return value;
    });
    const startX = Math.floor(map.width / 2);
    const startY = Math.floor(map.height / 2);
    const interiorObstacleCount = map.cells.reduce(
      (count, column, x) =>
        count +
        column.filter(
          (cell, y) =>
            cell === WALL &&
            x > 0 &&
            x < map.width - 1 &&
            y > 0 &&
            y < map.height - 1,
        ).length,
      0,
    );

    expect(interiorObstacleCount).toBe(Math.ceil((98 * 98 - 9) / 50));
    for (let x = startX - 1; x <= startX + 1; x += 1) {
      for (let y = startY - 1; y <= startY + 1; y += 1) {
        expect(map.cells[x][y]).toBe(FLOOR);
      }
    }
  });

  it("rejects dimensions too small to contain an interior floor", () => {
    expect(() => createRoomMap(2, MAP_HEIGHT)).toThrow(RangeError);
    expect(() => createRoomMap(MAP_WIDTH, 2)).toThrow(RangeError);
  });
});

describe("createPlayer", () => {
  it("places the player at the world center", () => {
    expect(createPlayer(createRoomMap())).toEqual({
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
    const player = createPlayer(createRoomMap());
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
    const player = createPlayer(createRoomMap());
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
    const player = createPlayer(createRoomMap());
    const potion = createHealthPotion(1, 1);
    const inventory = [potion];

    expect(useInventoryItem(player, inventory, "a")).toBe(potion);
    expect(player.health).toBe(player.maxHealth);
    expect(inventory).toEqual([]);
    expect(useInventoryItem(player, inventory, "a")).toBeNull();
  });
});

describe("createDummy", () => {
  it("creates a 10-health dummy on an open tile", () => {
    const map = createRoomMap();
    const player = createPlayer(map);
    const dummy = createDummy(map, player);

    expect(dummy).toMatchObject({ glyph: "d", health: 10 });
    expect(map.cells[dummy.x][dummy.y]).not.toBe(WALL);
    expect(dummy.x === player.x && dummy.y === player.y).toBe(false);
  });
});

describe("createCreatures", () => {
  it("creates one of each creature type with the specified stats", () => {
    const map = createRoomMap();
    const player = createPlayer(map);
    const creatures = createCreatures(map, player, 1, () => 0);

    expect(creatures).toMatchObject([
      {
        name: "Monkey",
        glyph: "m",
        health: 15,
        maxHealth: 15,
        damage: 4,
        movement: "walking",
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
    const map = createRoomMap();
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

  it("uses each creature's damage when the player bumps into it", () => {
    const map = createRoomMap();
    const player = createPlayer(map);
    map.cells[player.x + 1][player.y] = FLOOR;
    const creatures = createCreatures(map, player, 1, () => 0);

    for (const creature of creatures) {
      const target = { ...creature, x: player.x + 1, y: player.y };
      const result = movePlayer({ ...player }, map, "right", [target]);
      expect(result.combatDamage?.damageToPlayer).toBe(creature.damage);
    }
  });
});

describe("getViewportOffset", () => {
  it("keeps the player centered while the viewport can scroll", () => {
    const map = createRoomMap();
    const player = createPlayer(map);

    expect(VIEWPORT_WIDTH).toBe(60);
    expect(VIEWPORT_HEIGHT).toBe(35);
    expect(getViewportOffset(map, player)).toEqual({ x: 20, y: 33 });
  });

  it("clamps the viewport at map edges and lets the player move off-center", () => {
    const map = createRoomMap();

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
    const map = createRoomMap();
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
    const map = createRoomMap(MAP_WIDTH, MAP_HEIGHT, () => 1);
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
    const map = createRoomMap(MAP_WIDTH, MAP_HEIGHT, () => 0.25);
    const player = createPlayer(map);

    for (const terrain of [LOW_GRASS, TALL_GRASS, SHRUB] as const) {
      map.cells[player.x + 1][player.y] = terrain;
      expect(movePlayer(player, map, "right")).toMatchObject({
        player: { x: player.x + 1, y: player.y },
      });
    }

    map.cells[player.x + 1][player.y] = SMALL_TREE;
    expect(movePlayer(player, map, "right").player).toBe(player);
  });

  it("damages the player and creature when bumping into a creature", () => {
    const map = createRoomMap();
    const player = createPlayer(map);
    const dummy: Creature = {
      x: player.x + 1,
      y: player.y,
      glyph: "d",
      name: "dummy",
      health: 10,
      maxHealth: 10,
      damage: 1,
      movement: "walking",
    };

    const firstHit = movePlayer(player, map, "right", [dummy]);
    expect(firstHit.player).toMatchObject({ x: player.x, health: 29 });
    expect(firstHit.creatures).toEqual([{ ...dummy, health: 5 }]);
    expect(firstHit.combatDamage).toEqual({
      creatureName: "dummy",
      damageToCreature: 5,
      damageToPlayer: 1,
      creatureDied: false,
    });

    const secondHit = movePlayer(
      firstHit.player,
      map,
      "right",
      firstHit.creatures,
    );
    expect(secondHit.player.health).toBe(28);
    expect(secondHit.creatures).toEqual([]);
    expect(secondHit.combatDamage).toEqual({
      creatureName: "dummy",
      damageToCreature: 5,
      damageToPlayer: 1,
      creatureDied: true,
    });
  });

  it("stops the player at the world boundary", () => {
    const map = createRoomMap(MAP_WIDTH, MAP_HEIGHT, () => 1);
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
