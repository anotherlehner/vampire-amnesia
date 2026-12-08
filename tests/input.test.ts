import { describe, expect, it, vi } from "vitest";
import {
  GAMEPAD_CONTROLS,
  GAMEPAD_REPEAT_DELAY_MS,
  GAMEPAD_REPEAT_INTERVAL_MS,
  KEYBOARD_CONTROLS,
} from "../src/constants";
import {
  createGamepadInputState,
  getKeyboardAction,
  getInputContext,
  handleKeyDown,
  handleInputAction,
  readGamepadActions,
} from "../src/input";
import type { GamepadSnapshot } from "../src/input";
import { GameEventBus } from "../src/gameEvents";
import { MessageLog } from "../src/messageLog";
import { createGameState } from "../src/game";
import { createHealthPotion, createMushroom } from "../src/factory";
import type { GameSession } from "../src/model";
import type { GameRenderer } from "../src/renderer";

function createGamepad(
  pressedButtons: number[] = [],
  axes: number[] = [0, 0],
  options: Partial<Pick<GamepadSnapshot, "connected" | "index" | "mapping">> = {},
): GamepadSnapshot {
  return {
    connected: options.connected ?? true,
    index: options.index ?? 0,
    mapping: options.mapping ?? "standard",
    axes,
    buttons: Array.from({ length: 17 }, (_, index) => ({
      pressed: pressedButtons.includes(index),
      value: pressedButtons.includes(index) ? 1 : 0,
    })),
  };
}

function createSession(): {
  session: GameSession;
  renderer: GameRenderer;
} {
  const game = createGameState();
  const renderer: GameRenderer = {
    canvas: {} as HTMLElement,
    render: vi.fn(),
    showWindow: vi.fn(),
    showHelpScreen: vi.fn(),
    showWelcomeScreen: vi.fn(),
    showInventoryScreen: vi.fn(),
    showDevTerminal: vi.fn(),
  };
  return {
    session: {
      renderer,
      log: new MessageLog(),
      eventBus: new GameEventBus(),
      game,
      gameOver: false,
      helpOpen: false,
      gameStarted: true,
      inventoryOpen: false,
      inventorySelection: 0,
    },
    renderer,
  };
}

describe("control configuration", () => {
  it("uses the same context map structure for keyboard and gamepad", () => {
    expect(KEYBOARD_CONTROLS).toBeInstanceOf(Map);
    expect(GAMEPAD_CONTROLS).toBeInstanceOf(Map);
    expect([...KEYBOARD_CONTROLS.keys()]).toEqual([
      ...GAMEPAD_CONTROLS.keys(),
    ]);
  });

  it("resolves keyboard and standard gamepad inventory controls", () => {
    expect(getKeyboardAction("inventory", "ArrowDown")).toBe(
      "inventory-next",
    );
    expect(getKeyboardAction("inventory", "Enter")).toBe("confirm");
    expect(getKeyboardAction("inventory", "a")).toBeNull();
    expect(
      readGamepadActions(
        "inventory",
        [createGamepad([12])],
        createGamepadInputState(),
        0,
      ),
    ).toEqual(["inventory-previous"]);
    expect(
      readGamepadActions(
        "inventory",
        [createGamepad([0])],
        createGamepadInputState(),
        0,
      ),
    ).toEqual(["confirm"]);
  });
});

describe("gamepad polling", () => {
  it("supports standard buttons and left-stick directions", () => {
    const state = createGamepadInputState();
    expect(
      readGamepadActions(
        "gameplay",
        [createGamepad([2])],
        state,
        0,
      ),
    ).toEqual(["look"]);

    expect(
      readGamepadActions(
        "look",
        [createGamepad([], [0, -0.8])],
        createGamepadInputState(),
        0,
      ),
    ).toEqual(["up"]);
  });

  it.each([
    [5, "wait"],
    [7, "contextual"],
    [9, "help"],
    [2, "look"],
    [3, "inventory"],
  ] as const)("maps standard button %i to %s", (button, action) => {
    expect(
      readGamepadActions(
        "gameplay",
        [createGamepad([button])],
        createGamepadInputState(),
        0,
      ),
    ).toEqual([action]);
  });

  it("does not bind the left shoulder button to map travel", () => {
    expect(
      readGamepadActions(
        "gameplay",
        [createGamepad([4])],
        createGamepadInputState(),
        0,
      ),
    ).toEqual([]);
  });
  it("ignores axis movement inside the deadzone", () => {
    expect(
      readGamepadActions(
        "gameplay",
        [createGamepad([], [0.2, -0.2])],
        createGamepadInputState(),
        0,
      ),
    ).toEqual([]);
  });

  it("emits an initial action and repeats held directional input", () => {
    const state = createGamepadInputState();
    const gamepad = createGamepad([15]);

    expect(readGamepadActions("gameplay", [gamepad], state, 0)).toEqual([
      "right",
    ]);
    expect(
      readGamepadActions(
        "gameplay",
        [gamepad],
        state,
        GAMEPAD_REPEAT_DELAY_MS - 1,
      ),
    ).toEqual([]);
    expect(
      readGamepadActions(
        "gameplay",
        [gamepad],
        state,
        GAMEPAD_REPEAT_DELAY_MS,
      ),
    ).toEqual(["right"]);
    expect(
      readGamepadActions(
        "gameplay",
        [gamepad],
        state,
        GAMEPAD_REPEAT_DELAY_MS + GAMEPAD_REPEAT_INTERVAL_MS - 1,
      ),
    ).toEqual([]);
    expect(
      readGamepadActions(
        "gameplay",
        [gamepad],
        state,
        GAMEPAD_REPEAT_DELAY_MS + GAMEPAD_REPEAT_INTERVAL_MS,
      ),
    ).toEqual(["right"]);
    expect(readGamepadActions("gameplay", [createGamepad()], state, 1000)).toEqual(
      [],
    );
  });

  it("deduplicates D-pad and stick bindings for the same direction", () => {
    expect(
      readGamepadActions(
        "gameplay",
        [createGamepad([15], [1, 0])],
        createGamepadInputState(),
        0,
      ),
    ).toEqual(["right"]);
  });

  it("allows only one movement action per snapshot", () => {
    expect(
      readGamepadActions(
        "gameplay",
        [createGamepad([12, 15])],
        createGamepadInputState(),
        0,
      ),
    ).toEqual(["up"]);
  });

  it("prefers a standard-mapped pad and falls back to another connected pad", () => {
    const nonstandard = createGamepad([12], [0, 0], {
      index: 0,
      mapping: "",
    });
    const standard = createGamepad([15], [0, 0], { index: 1 });
    expect(
      readGamepadActions(
        "gameplay",
        [nonstandard, standard],
        createGamepadInputState(),
        0,
      ),
    ).toEqual(["right"]);
    expect(
      readGamepadActions(
        "gameplay",
        [{ ...standard, connected: false }, nonstandard],
        createGamepadInputState(),
        0,
      ),
    ).toEqual(["up"]);
  });

  it("allows any connected gamepad button to start", () => {
    expect(
      readGamepadActions(
        "welcome",
        [createGamepad([8])],
        createGamepadInputState(),
        0,
      ),
    ).toEqual(["start"]);
  });
});

describe("normalized action handling", () => {
  it("selects and confirms an inventory item without letter shortcuts", () => {
    const { session, renderer } = createSession();
    session.game!.inventory = [
      createHealthPotion(1, 1),
      createMushroom(2, 2),
    ];
    session.game!.maps[session.game!.currentMapId].player.health = 10;

    expect(handleInputAction(session, "inventory")).toBe(true);
    expect(session.inventoryOpen).toBe(true);
    expect(session.inventorySelection).toBe(0);

    expect(handleInputAction(session, "inventory-next")).toBe(true);
    expect(session.inventorySelection).toBe(1);
    expect(renderer.showInventoryScreen).toHaveBeenLastCalledWith(
      expect.anything(),
      expect.any(Number),
      session.game!.inventory,
      1,
      "dirt",
    );

    expect(getKeyboardAction("inventory", "b")).toBeNull();
    expect(handleInputAction(session, "inventory-previous")).toBe(true);
    expect(handleInputAction(session, "confirm")).toBe(true);
    expect(session.inventoryOpen).toBe(false);
    expect(session.game!.inventory).toHaveLength(1);
    expect(
      session.game!.maps[session.game!.currentMapId].player.health,
    ).toBe(20);
  });

  it("routes look and controller restart actions through the shared handler", () => {
    const { session, renderer } = createSession();
    expect(handleInputAction(session, "look")).toBe(true);
    expect(session.lookCursor).toBeDefined();
    expect(handleInputAction(session, "down")).toBe(true);
    expect(renderer.render).toHaveBeenCalled();

    session.lookCursor = undefined;
    session.gameOver = true;
    expect(handleInputAction(session, "restart")).toBe(true);
    expect(session.gameOver).toBe(false);
    expect(session.gameStarted).toBe(true);
  });
});

describe("developer terminal input", () => {
  function keyDown(key: string): KeyboardEvent {
    return {
      key,
      preventDefault: vi.fn(),
    } as unknown as KeyboardEvent;
  }

  it("does not open when developer mode is disabled", () => {
    const { session } = createSession();

    handleKeyDown(session, keyDown("`"), false);

    expect(session.devTerminal).toBeUndefined();
    expect(getInputContext(session)).toBe("gameplay");
  });

  it("opens, accepts commands, blocks turns, and toggles closed", () => {
    const { session, renderer } = createSession();

    handleKeyDown(session, keyDown("`"), true);
    expect(session.devTerminal).toEqual({ input: "", history: [] });
    expect(getInputContext(session)).toBe("terminal");
    expect(renderer.showDevTerminal).toHaveBeenCalled();

    for (const key of "state.player.health = 50") {
      handleKeyDown(session, keyDown(key), true);
    }
    handleKeyDown(session, keyDown("Enter"), true);

    expect(session.game!.maps[session.game!.currentMapId].player.health).toBe(
      50,
    );
    expect(session.devTerminal?.history).toEqual([
      "> state.player.health = 50",
      "50",
    ]);
    expect(handleInputAction(session, "wait")).toBe(false);
    expect(session.game!.turn).toBe(1);

    handleKeyDown(session, keyDown("`"), true);
    expect(session.devTerminal).toBeUndefined();
    expect(renderer.render).toHaveBeenCalled();
  });

  it("closes on Escape and restores gameplay input", () => {
    const { session } = createSession();
    handleKeyDown(session, keyDown("`"), true);

    handleKeyDown(session, keyDown("Escape"), true);

    expect(session.devTerminal).toBeUndefined();
    expect(getInputContext(session)).toBe("gameplay");
  });

  it("only opens during active gameplay", () => {
    const { session } = createSession();
    session.helpOpen = true;
    handleKeyDown(session, keyDown("`"), true);
    expect(session.devTerminal).toBeUndefined();

    session.helpOpen = false;
    session.gameStarted = false;
    handleKeyDown(session, keyDown("`"), true);
    expect(session.devTerminal).toBeUndefined();

    session.helpOpen = false;
    session.gameStarted = true;
    handleKeyDown(session, keyDown("~"), true);
    expect(session.devTerminal).toBeUndefined();
  });
});
