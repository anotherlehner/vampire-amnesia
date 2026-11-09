import { afterEach, describe, expect, it, vi } from "vitest";
import {
  LOG_MESSAGE_COLORS,
  MessageLog,
  MESSAGE_EXPIRATION_TURNS,
  getLogMessageColor,
} from "../src/messageLog";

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

    expect(getLogMessageColor(message, 4)).toBe(LOG_MESSAGE_COLORS.bright);
    expect(getLogMessageColor(message, 6)).toBe(LOG_MESSAGE_COLORS.bright);
    expect(getLogMessageColor(message, 7)).toBe(LOG_MESSAGE_COLORS.dim);
    expect(getLogMessageColor(message, 9)).toBe(LOG_MESSAGE_COLORS.dim);
    expect(getLogMessageColor(message, 10)).toBe(LOG_MESSAGE_COLORS.dimmest);
    expect(getLogMessageColor(message, 12)).toBe(LOG_MESSAGE_COLORS.dimmest);
  });
});
