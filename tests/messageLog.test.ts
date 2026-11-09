import { afterEach, describe, expect, it, vi } from "vitest";
import {
  addLogMessage,
  getActiveLogMessages,
  getLogMessageColor,
  LOG_MESSAGE_COLORS,
  getVisibleLogMessages,
  MESSAGE_EXPIRATION_TURNS,
} from "../src/messageLog";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("message log", () => {
  it("echoes messages to the browser console when adding them", () => {
    const consoleLog = vi.spyOn(console, "log").mockImplementation(() => {});

    expect(addLogMessage([], "Welcome to Vampire Amnesia", 1)).toEqual([
      { text: "Welcome to Vampire Amnesia", turn: 1 },
    ]);
    expect(consoleLog).toHaveBeenCalledWith("Welcome to Vampire Amnesia");
  });

  it("returns recent messages newest first and limits the visible entries", () => {
    const messages = [
      { text: "oldest", turn: 2 },
      { text: "middle", turn: 3 },
      { text: "newest", turn: 4 },
    ];

    expect(getVisibleLogMessages(messages, 4, 2).map(({ text }) => text)).toEqual(
      ["newest", "middle"],
    );
  });

  it("expires messages after ten turns", () => {
    const messages = [{ text: "welcome", turn: 1 }];

    expect(getActiveLogMessages(messages, 1 + MESSAGE_EXPIRATION_TURNS - 2)).toEqual(
      messages,
    );
    expect(getActiveLogMessages(messages, 1 + MESSAGE_EXPIRATION_TURNS - 1)).toEqual(
      [],
    );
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
