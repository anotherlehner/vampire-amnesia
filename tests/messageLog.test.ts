import { describe, expect, it } from "vitest";
import {
  MessageLog,
  MESSAGE_EXPIRATION_TURNS,
  getLogMessageColor,
  logGameEvent,
} from "../src/messageLog";
import { TREE } from "../src/constants";
import { DAY_PALETTE } from "../src/palette";

const LOG_COLORS = DAY_PALETTE.messages;

describe("MessageLog", () => {
  it("stores messages and returns recent messages newest first", () => {
    const log = new MessageLog();
    log.add("first", 1);
    log.add("second", 2);

    expect(log.getVisibleMessages(2, 2).map(({ text }) => text)).toEqual([
      "second",
      "first",
    ]);
  });

  it("translates domain events into user-facing messages and expires old entries", () => {
    const log = new MessageLog();
    logGameEvent(log, {
      type: "item-picked-up",
      itemName: "health potion",
      turn: 1,
    });
    logGameEvent(log, {
      type: "player-attacked-creature",
      creatureName: "Monkey",
      damageToCreature: 5,
      damageToPlayer: 4,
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
      turn: 2,
    });
    logGameEvent(log, {
      type: "creature-died",
      creatureName: "Monkey",
      turn: 2,
    });
    const messages = log.getVisibleMessages(2, 4);
    logGameEvent(log, { type: "turn-advanced", turn: 12 });

    expect(log.getVisibleMessages(12, 4)).toEqual([]);
    expect(messages.map(({ text, kind }) => [text, kind])).toEqual([
      ["Monkey dies", "combat"],
      [
        "You deal 5 damage to Monkey; Monkey deals 4 damage to you",
        "combat",
      ],
      ["Picked up health potion", undefined],
    ]);
  });

  it("limits the visible messages", () => {
    const log = new MessageLog();
    log.add("first", 1);
    log.add("second", 2);
    log.add("third", 3);

    expect(log.getVisibleMessages(3, 2).map(({ text }) => text)).toEqual([
      "third",
      "second",
    ]);
  });

  it("logs sunrise and sunset warnings", () => {
    const log = new MessageLog();
    logGameEvent(log, { type: "sunrise-warning", turn: 4 });
    logGameEvent(log, { type: "sunset-warning", turn: 5 });

    expect(
      log.getVisibleMessages(5, 2).map(({ text }) => text),
    ).toEqual([
      "You sense the sun is setting",
      "You feel the sun is rising",
    ]);
  });

  it("logs combat misses and level-ups", () => {
    const log = new MessageLog();
    logGameEvent(log, {
      type: "player-attacked-creature",
      creatureName: "Ape",
      damageToCreature: 0,
      damageToPlayer: 0,
      playerAttack: {
        skillName: "player-skill",
        roll: 5,
        success: false,
      },
      creatureCounterattack: {
        skillName: "ape-skill",
        roll: 5,
        success: false,
      },
      experienceGained: 0,
      turn: 3,
    });
    logGameEvent(log, {
      type: "player-leveled-up",
      level: 2,
      maxHealth: 25,
      turn: 3,
    });

    expect(log.getVisibleMessages(3, 2).map(({ text }) => text)).toEqual([
      "Level up! You are level 2 with 25 maximum HP",
      "You miss; Ape misses",
    ]);
  });

  it("logs direct creature attacks without skill names", () => {
    const log = new MessageLog();
    logGameEvent(log, {
      type: "creature-attacked-player",
      creatureName: "Gargoyle",
      damage: 3,
      skill: {
        skillName: "gargoyle-skill",
        roll: 20,
        success: true,
      },
      turn: 4,
    });
    logGameEvent(log, {
      type: "creature-attacked-player",
      creatureName: "Tortoise",
      damage: 0,
      skill: {
        skillName: "tortoise-skill",
        roll: 2,
        success: false,
      },
      turn: 4,
    });

    expect(log.getVisibleMessages(4, 2).map(({ text }) => text)).toEqual([
      "Tortoise misses",
      "Gargoyle deals 3 damage to you",
    ]);
  });

  it("logs the name of terrain blocking player movement", () => {
    const log = new MessageLog();
    logGameEvent(log, {
      type: "player-blocked",
      tile: TREE,
      turn: 3,
    });

    expect(log.getVisibleMessages(3, 1).map(({ text }) => text)).toEqual([
      "Blocked by tree",
    ]);
  });

  it("expires messages after ten turns", () => {
    const log = new MessageLog();
    log.add("welcome", 1);

    expect(
      log.getVisibleMessages(1 + MESSAGE_EXPIRATION_TURNS - 2, 4),
    ).toHaveLength(1);
    expect(
      log.getVisibleMessages(1 + MESSAGE_EXPIRATION_TURNS - 1, 4),
    ).toEqual([]);
  });

  it("fades messages over three age bands before expiration", () => {
    const message = { text: "combat", turn: 4 };

    expect(getLogMessageColor(message, 4, LOG_COLORS)).toBe(LOG_COLORS.bright);
    expect(getLogMessageColor(message, 6, LOG_COLORS)).toBe(LOG_COLORS.bright);
    expect(getLogMessageColor(message, 7, LOG_COLORS)).toBe(LOG_COLORS.dim);
    expect(getLogMessageColor(message, 9, LOG_COLORS)).toBe(LOG_COLORS.dim);
    expect(getLogMessageColor(message, 10, LOG_COLORS)).toBe(LOG_COLORS.dimmest);
    expect(getLogMessageColor(message, 12, LOG_COLORS)).toBe(LOG_COLORS.dimmest);
  });

  it("uses message-specific colors and highlights combat damage numbers", () => {
    const log = new MessageLog();
    log.add("Welcome to Vampire Amnesia", 1, "welcome");
    log.add("You take 1 damage, Monkey takes 5 damage", 1, "combat");
    log.add("Picked up health potion", 1);
    const [pickup, combat, welcome] = log.getVisibleMessages(1, 3);

    expect(getLogMessageColor(welcome, 1, LOG_COLORS, 0)).toBe(LOG_COLORS.welcome);
    expect(getLogMessageColor(combat, 1, LOG_COLORS, 0)).toBe(LOG_COLORS.combat);
    expect(
      getLogMessageColor(
        combat,
        combat.turn,
        LOG_COLORS,
        combat.text.indexOf("1"),
      ),
    ).toBe(LOG_COLORS.damage);
    expect(
      getLogMessageColor(
        combat,
        combat.turn,
        LOG_COLORS,
        combat.text.indexOf("5"),
      ),
    ).toBe(LOG_COLORS.damage);
    expect(getLogMessageColor(pickup, 1, LOG_COLORS, 0)).toBe(LOG_COLORS.bright);
  });
});
