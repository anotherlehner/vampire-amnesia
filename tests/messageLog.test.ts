import { afterEach, describe, expect, it, vi } from "vitest";
import {
  MessageLog,
  MESSAGE_EXPIRATION_TURNS,
  getLogMessageColor,
} from "../src/messageLog";
import { DAY_PALETTE } from "../src/palette";

const LOG_COLORS = DAY_PALETTE.messages;

afterEach(() => {
  vi.restoreAllMocks();
});

describe("MessageLog", () => {
  it("echoes messages to the console and returns recent messages newest first", () => {
    const consoleLog = vi.spyOn(console, "log").mockImplementation(() => {});
    vi.spyOn(Date.prototype, "toISOString").mockReturnValue(
      "2026-11-09T14:00:00.000Z",
    );
    const log = new MessageLog();
    log.add("first", 1);
    log.add("second", 2);

    expect(log.getVisibleMessages(2, 2).map(({ text }) => text)).toEqual([
      "second",
      "first",
    ]);
    expect(consoleLog.mock.calls).toEqual([
      ["GAME_LOG: 2026-11-09T14:00:00.000Z [TICK 1] first"],
      ["GAME_LOG: 2026-11-09T14:00:00.000Z [TICK 2] second"],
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
