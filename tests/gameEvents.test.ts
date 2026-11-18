import { describe, expect, it } from "vitest";
import { GameEventBus } from "../src/gameEvents";

describe("GameEventBus", () => {
  it("dispatches each event to subscribers in event and subscription order", () => {
    const bus = new GameEventBus();
    const received: string[] = [];
    bus.subscribe((event) => received.push(`first:${event.type}`));
    bus.subscribe((event) => received.push(`second:${event.type}`));

    bus.dispatch([
      { type: "turn-advanced", turn: 1 },
      { type: "player-died", turn: 1 },
    ]);

    expect(received).toEqual([
      "first:turn-advanced",
      "second:turn-advanced",
      "first:player-died",
      "second:player-died",
    ]);
  });

  it("stops notifying a listener after its unsubscribe function is called", () => {
    const bus = new GameEventBus();
    const received: string[] = [];
    const unsubscribe = bus.subscribe((event) => received.push(event.type));
    unsubscribe();

    bus.dispatch([{ type: "turn-advanced", turn: 1 }]);

    expect(received).toEqual([]);
  });
});
