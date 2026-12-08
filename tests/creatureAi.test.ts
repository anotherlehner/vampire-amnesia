import { describe, expect, it } from "vitest";
import {
  Creature,
  GameMap,
  Player,
} from "../src/model";
import { FLOOR, TREE, WALL } from "../src/constants";
import {
  movePlayer,
  takeCreatureTurns,
} from "../src/game";

function createMap(width = 20, height = 20): GameMap {
  return {
    width,
    height,
    cells: Array.from({ length: width }, () =>
      Array.from({ length: height }, () => FLOOR),
    ),
  };
}

function createCreature(
  type: Creature["ai"]["type"],
  x: number,
  y: number,
  options: {
    originX?: number;
    originY?: number;
    hostile?: boolean;
    provoked?: boolean;
  } = {},
): Creature {
  return {
    x,
    y,
    glyph: "c",
    name: type,
    health: 20,
    maxHealth: 20,
    damage: type === "tortoise" ? 1 : 6,
    level: 1,
    skills: [{ name: `${type}-skill` }],
    ai: {
      type,
      originX: options.originX ?? x,
      originY: options.originY ?? y,
      hostile: options.hostile ?? false,
      provoked: options.provoked ?? false,
    },
  };
}

function createPlayer(x: number, y: number): Player {
  return {
    x,
    y,
    glyph: "@",
    health: 30,
    maxHealth: 30,
    level: 1,
    experience: 0,
    skills: [{ name: "player-skill" }],
  };
}

describe("creature AI", () => {
  it("makes apes wait about 75% of turns and attack within their home radius", () => {
    const map = createMap();
    const ape = createCreature("ape", 5, 5);
    const player = createPlayer(6, 5);

    const waitingTurn = takeCreatureTurns(map, player, [ape], () => 0.74);
    expect(waitingTurn.attacks).toEqual([]);
    expect(waitingTurn.creatures[0]).toMatchObject({ x: 5, y: 5 });

    const hostileApe = createCreature("ape", 5, 5, { hostile: true });
    const attackTurn = takeCreatureTurns(
      map,
      player,
      [hostileApe],
      () => 0.75,
    );
    expect(attackTurn.player.health).toBe(24);
    expect(attackTurn.attacks).toEqual([
      {
        creatureName: "ape",
        damage: 6,
        skill: { skillName: "ape-skill", roll: 16, success: true },
      },
    ]);

    const peacefulApe = createCreature("ape", 5, 5);
    const peacefulTurn = takeCreatureTurns(
      map,
      player,
      [peacefulApe],
      () => 0.75,
    );
    expect(peacefulTurn.attacks).toEqual([]);
  });

  it("keeps ape movement within five cells of its starting point", () => {
    const map = createMap();
    const ape = createCreature("ape", 7, 5, {
      originX: 5,
      originY: 5,
      hostile: false,
    });
    const result = takeCreatureTurns(
      map,
      createPlayer(18, 18),
      [ape],
      () => 0.99,
    );
    const movedApe = result.creatures[0];

    expect(Math.max(Math.abs(movedApe.x - 5), Math.abs(movedApe.y - 5))).toBeLessThanOrEqual(5);
  });

  it("makes attacked apes pursue players beyond their home radius", () => {
    const map = createMap();
    const ape = createCreature("ape", 5, 5, {
      originX: 5,
      originY: 5,
      hostile: true,
      provoked: true,
    });
    const result = takeCreatureTurns(
      map,
      createPlayer(12, 5),
      [ape],
      () => 0.99,
    );

    expect(result.creatures[0]).toMatchObject({ x: 6, y: 5 });
  });

  it("keeps monkeys in trees away from the player, but allows ground movement nearby", () => {
    const map = createMap();
    const monkey = createCreature("monkey", 5, 5);
    map.cells[5][4] = TREE;

    const inTrees = takeCreatureTurns(
      map,
      createPlayer(1, 1),
      [monkey],
      () => 0,
    );
    expect(inTrees.creatures[0]).toMatchObject({ x: 5, y: 4 });

    const nearbyMap = createMap();
    const nearbyMonkey = createCreature("monkey", 5, 5);
    const onGround = takeCreatureTurns(
      nearbyMap,
      createPlayer(5, 4),
      [nearbyMonkey],
      () => 0,
    );
    expect(onGround.creatures[0]).not.toMatchObject({ x: 5, y: 5 });
    expect(nearbyMap.cells[onGround.creatures[0].x][onGround.creatures[0].y])
      .toBe(FLOOR);
  });

  it("prefers tree cells for monkeys near the player", () => {
    const map = createMap();
    const monkey = createCreature("monkey", 5, 5);
    map.cells[5][4] = TREE;
    const randomValues = [0.79, 0];

    const result = takeCreatureTurns(
      map,
      createPlayer(5, 6),
      [monkey],
      () => randomValues.shift() ?? 0,
    );

    expect(result.creatures[0]).toMatchObject({ x: 5, y: 4 });
  });

  it("only lets monkeys move to and from trees adjacent to ground", () => {
    const map = createMap();
    for (const column of map.cells) {
      column.fill(WALL);
    }

    const monkeyOnGround = createCreature("monkey", 5, 5);
    map.cells[5][4] = FLOOR;
    map.cells[5][5] = TREE;
    map.cells[6][5] = TREE;
    const noEligibleDestination = takeCreatureTurns(
      map,
      createPlayer(1, 1),
      [monkeyOnGround],
      () => 0,
    );
    expect(noEligibleDestination.creatures[0]).toMatchObject({ x: 5, y: 5 });

    map.cells[7][5] = FLOOR;
    const monkeyInTree = createCreature("monkey", 5, 5);
    map.cells[5][5] = TREE;
    const enteredEligibleTree = takeCreatureTurns(
      map,
      createPlayer(1, 1),
      [monkeyInTree],
      () => 0,
    );
    expect(enteredEligibleTree.creatures[0]).toMatchObject({ x: 6, y: 5 });

    const monkeyInInteriorTree = createCreature("monkey", 5, 5);
    map.cells[5][5] = TREE;
    map.cells[5][4] = WALL;
    map.cells[7][5] = TREE;
    map.cells[8][5] = FLOOR;
    const leftIneligibleTree = takeCreatureTurns(
      map,
      createPlayer(1, 1),
      [monkeyInInteriorTree],
      () => 0,
    );
    expect(leftIneligibleTree.creatures[0]).toMatchObject({ x: 5, y: 5 });
  });

  it("makes attacked monkeys and tortoises attack adjacent players", () => {
    const map = createMap();
    const player = createPlayer(6, 5);
    const monkey = createCreature("monkey", 5, 5, { provoked: true });
    const monkeyTurn = takeCreatureTurns(map, player, [monkey], () => 0.99);
    expect(monkeyTurn.player.health).toBe(24);
    expect(monkeyTurn.attacks).toEqual([
      {
        creatureName: "monkey",
        damage: 6,
        skill: { skillName: "monkey-skill", roll: 20, success: true },
      },
    ]);

    const tortoise = createCreature("tortoise", 5, 5, { provoked: true });
    const tortoiseTurn = takeCreatureTurns(
      map,
      player,
      [tortoise],
      () => 0.99,
    );
    expect(tortoiseTurn.creatures[0]).toMatchObject({ x: 5, y: 5 });
    expect(tortoiseTurn.player.health).toBe(player.health - 1);
    expect(tortoiseTurn.attacks).toEqual([
      {
        creatureName: "tortoise",
        damage: 1,
        skill: { skillName: "tortoise-skill", roll: 20, success: true },
      },
    ]);
  });

  it("makes tortoises wait 90% of turns and never attack", () => {
    const map = createMap();
    const tortoise = createCreature("tortoise", 5, 5);
    const result = takeCreatureTurns(
      map,
      createPlayer(6, 5),
      [tortoise],
      () => 0.89,
    );

    expect(result.creatures[0]).toBe(tortoise);
    expect(result.player.health).toBe(30);
    expect(result.attacks).toEqual([]);
  });

  it("allows tortoises to wander beyond their starting area", () => {
    const map = createMap();
    const tortoise = createCreature("tortoise", 15, 5, {
      originX: 5,
      originY: 5,
    });
    const result = takeCreatureTurns(
      map,
      createPlayer(1, 18),
      [tortoise],
      () => 0.99,
    );

    expect(result.creatures[0].x).toBe(16);
    expect(result.creatures[0].x - tortoise.ai.originX).toBeGreaterThan(10);
  });

  it("lets gargoyles fly over walls and attack adjacent players", () => {
    const map = createMap();
    const gargoyle = createCreature("gargoyle", 5, 5);
    map.cells[5][4] = WALL;
    const flyingTurn = takeCreatureTurns(
      map,
      createPlayer(18, 18),
      [gargoyle],
      () => 0,
    );
    expect(flyingTurn.creatures[0]).toMatchObject({ x: 5, y: 4 });

    const attackTurn = takeCreatureTurns(
      map,
      createPlayer(6, 5),
      [gargoyle],
      () => 0.99,
    );
    expect(attackTurn.player.health).toBe(24);
  });

  it("makes gargoyles pursue players within ten cells", () => {
    const map = createMap();
    const gargoyle = createCreature("gargoyle", 5, 5);
    const result = takeCreatureTurns(
      map,
      createPlayer(8, 5),
      [gargoyle],
      () => 0,
    );

    expect(result.creatures[0]).toMatchObject({ x: 6, y: 5 });
  });

  it("lets a gargoyle approach and attack a diagonally offset player", () => {
    const map = createMap();
    const player = createPlayer(7, 7);
    let creatures = [createCreature("gargoyle", 5, 5)];

    for (let turn = 0; turn < 3; turn += 1) {
      creatures = takeCreatureTurns(map, player, creatures, () => 0).creatures;
    }

    expect(creatures[0]).toMatchObject({ x: 6, y: 7 });

    const attackTurn = takeCreatureTurns(
      map,
      player,
      creatures,
      () => 0.99,
    );
    expect(attackTurn.player.health).toBe(24);
    expect(attackTurn.attacks).toEqual([
      {
        creatureName: "gargoyle",
        damage: 6,
        skill: { skillName: "gargoyle-skill", roll: 20, success: true },
      },
    ]);
  });

  it("does not give a player-attacked creature a second action that turn", () => {
    const map = createMap();
    const player = createPlayer(5, 5);
    const ape = createCreature("ape", 6, 5, { hostile: true });
    const playerAttack = movePlayer(
      player,
      map,
      "right",
      [ape],
      () => 0.99,
    );
    const aiTurn = takeCreatureTurns(
      map,
      playerAttack.player,
      playerAttack.creatures,
      () => 0.99,
      playerAttack.attackedCreatureAI,
    );

    expect(aiTurn.creatures[0]).toMatchObject({ x: 6, y: 5, health: 15 });
    expect(aiTurn.attacks).toEqual([]);
  });
});
