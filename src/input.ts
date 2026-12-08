import {
  DEVELOPER_MODE,
  GAMEPAD_AXIS_DEADZONE,
  GAMEPAD_CONTROLS,
  GAMEPAD_REPEAT_DELAY_MS,
  GAMEPAD_REPEAT_INTERVAL_MS,
  KEYBOARD_CONTROLS,
  VIEWPORT_HEIGHT,
  VIEWPORT_WIDTH,
} from "./constants";
import type { InputAction, InputContext } from "./constants";
import {
  createDevTerminal,
  handleDevTerminalKey,
} from "./devTerminal";
import {
  advanceInventoryUse,
  advancePlayerTurn,
  createGameState,
  getInventoryEntries,
  getViewportOffset,
} from "./game";
import { MessageLog, logGameEvent } from "./messageLog";
import { getTileName } from "./map";
import type { GameSession, TurnAction } from "./model";
import { LOG_LINE_COUNT } from "./renderer";

interface HeldGamepadAction {
  firstPressedAt: number;
  lastEmittedAt: number;
}

export interface GamepadInputState {
  context: InputContext | null;
  gamepadIndex: number | null;
  heldActions: Map<InputAction, HeldGamepadAction>;
}

export interface GamepadSnapshot {
  connected: boolean;
  index: number;
  mapping: string;
  axes: readonly number[];
  buttons: readonly { pressed: boolean; value: number }[];
}

const REPEATED_ACTIONS = new Set<InputAction>([
  "up",
  "down",
  "left",
  "right",
  "inventory-previous",
  "inventory-next",
]);

export function createGamepadInputState(): GamepadInputState {
  return {
    context: null,
    gamepadIndex: null,
    heldActions: new Map(),
  };
}

export function installGameEventHandlers(session: GameSession): void {
  session.eventBus.subscribe((event) => logGameEvent(session.log, event));
  session.eventBus.subscribe((event) => {
    if (event.type === "turn-advanced" || event.type === "item-used") {
      renderGame(session);
    }
  });
  session.eventBus.subscribe((event) => {
    if (event.type === "player-died") {
      showDeathScreen(session);
    }
  });
}

export function installGamepadInput(session: GameSession): () => void {
  if (
    typeof navigator === "undefined" ||
    typeof navigator.getGamepads !== "function" ||
    typeof requestAnimationFrame !== "function"
  ) {
    return () => {};
  }

  let animationFrame: number;
  const state = createGamepadInputState();
  const poll = (now: number): void => {
    const actions = readGamepadActions(
      getInputContext(session),
      navigator.getGamepads(),
      state,
      now,
    );
    actions.forEach((action) => handleInputAction(session, action));
    animationFrame = requestAnimationFrame(poll);
  };
  animationFrame = requestAnimationFrame(poll);
  return () => cancelAnimationFrame(animationFrame);
}

export function readGamepadActions(
  context: InputContext,
  gamepads: readonly (GamepadSnapshot | null)[],
  state: GamepadInputState,
  now: number,
): InputAction[] {
  const gamepad = selectGamepad(gamepads);
  if (!gamepad) {
    resetGamepadState(state);
    return [];
  }

  if (state.context !== context || state.gamepadIndex !== gamepad.index) {
    resetGamepadState(state);
    state.context = context;
    state.gamepadIndex = gamepad.index;
  }

  const activeActions = getActiveGamepadActions(context, gamepad);
  const nextHeldActions = new Map<InputAction, HeldGamepadAction>();
  const actions: InputAction[] = [];

  activeActions.forEach((action) => {
    const held = state.heldActions.get(action);
    if (!held) {
      nextHeldActions.set(action, {
        firstPressedAt: now,
        lastEmittedAt: now,
      });
      actions.push(action);
      return;
    }

    nextHeldActions.set(action, held);
    const repeatDelay =
      held.lastEmittedAt === held.firstPressedAt
        ? GAMEPAD_REPEAT_DELAY_MS
        : GAMEPAD_REPEAT_INTERVAL_MS;
    if (REPEATED_ACTIONS.has(action) && now - held.lastEmittedAt >= repeatDelay) {
      held.lastEmittedAt = now;
      actions.push(action);
    }
  });

  state.heldActions = nextHeldActions;
  return actions;
}

function selectGamepad(
  gamepads: readonly (GamepadSnapshot | null)[],
): GamepadSnapshot | null {
  const connected = gamepads.filter(
    (gamepad): gamepad is GamepadSnapshot => gamepad?.connected === true,
  );
  return (
    connected.find((gamepad) => gamepad.mapping === "standard") ??
    connected[0] ??
    null
  );
}

function getActiveGamepadActions(
  context: InputContext,
  gamepad: GamepadSnapshot,
): InputAction[] {
  const controls = GAMEPAD_CONTROLS.get(context);
  if (!controls) {
    return [];
  }

  const actions = new Set<InputAction>();
  if (controls.has("any-button") && gamepad.buttons.some(isButtonActive)) {
    actions.add("start");
  }

  controls.forEach((action, control) => {
    if (isGamepadControlActive(control, gamepad)) {
      actions.add(action);
    }
  });

  return collapseDirectionalActions([...actions]);
}

function isGamepadControlActive(
  control: string,
  gamepad: GamepadSnapshot,
): boolean {
  const button = /^button:(\d+)$/.exec(control);
  if (button) {
    return isButtonActive(gamepad.buttons[Number(button[1])]);
  }

  const axis = /^axis:(\d+):(-?1)$/.exec(control);
  if (!axis) {
    return false;
  }
  const value = gamepad.axes[Number(axis[1])] ?? 0;
  return Number(axis[2]) < 0
    ? value <= -GAMEPAD_AXIS_DEADZONE
    : value >= GAMEPAD_AXIS_DEADZONE;
}

function isButtonActive(
  button: { pressed: boolean; value: number } | undefined,
): boolean {
  return button?.pressed === true || (button?.value ?? 0) >= 0.5;
}

function collapseDirectionalActions(actions: InputAction[]): InputAction[] {
  let directionFound = false;
  let inventoryDirectionFound = false;
  return actions.filter((action) => {
    if (isDirectionAction(action)) {
      if (directionFound) {
        return false;
      }
      directionFound = true;
    }
    if (
      action === "inventory-previous" ||
      action === "inventory-next"
    ) {
      if (inventoryDirectionFound) {
        return false;
      }
      inventoryDirectionFound = true;
    }
    return true;
  });
}

function resetGamepadState(state: GamepadInputState): void {
  state.context = null;
  state.gamepadIndex = null;
  state.heldActions.clear();
}

export function getInputContext(session: GameSession): InputContext {
  if (!session.gameStarted) {
    return "welcome";
  }
  if (session.devTerminal) {
    return "terminal";
  }
  if (session.gameOver) {
    return "game-over";
  }
  if (session.helpOpen) {
    return "help";
  }
  if (session.lookCursor) {
    return "look";
  }
  if (session.inventoryOpen) {
    return "inventory";
  }
  return "gameplay";
}

export function getKeyboardAction(
  context: InputContext,
  key: string,
): InputAction | null {
  const controls = KEYBOARD_CONTROLS.get(context);
  if (!controls) {
    return null;
  }
  if (context === "welcome") {
    return controls.get("any") ?? null;
  }
  const normalizedKey = key.length === 1 ? key.toLowerCase() : key;
  return controls.get(normalizedKey) ?? null;
}

export function handleKeyDown(
  session: GameSession,
  event: KeyboardEvent,
  developerMode: boolean = DEVELOPER_MODE,
): void {
  if (developerMode && event.key === "`") {
    if (session.devTerminal) {
      closeDevTerminal(session);
    } else if (getInputContext(session) === "gameplay") {
      openDevTerminal(session);
    }
    event.preventDefault();
    return;
  }
  if (session.devTerminal) {
    if (session.game) {
      const location = session.game.maps[session.game.currentMapId];
      const result = handleDevTerminalKey(
        session.devTerminal,
        event.key,
        location,
      );
      if (result === "close") {
        closeDevTerminal(session);
      } else if (result === "render") {
        renderDevTerminal(session);
      }
    } else {
      closeDevTerminal(session);
    }
    event.preventDefault();
    return;
  }
  const action = getKeyboardAction(getInputContext(session), event.key);
  if (action && handleInputAction(session, action)) {
    event.preventDefault();
  }
}

export function handleInputAction(
  session: GameSession,
  action: InputAction,
): boolean {
  const context = getInputContext(session);
  if (
    !hasAction(KEYBOARD_CONTROLS.get(context), action) &&
    !hasAction(GAMEPAD_CONTROLS.get(context), action)
  ) {
    return false;
  }

  if (action === "start") {
    startGame(session);
    return true;
  }
  if (action === "restart") {
    startGame(session);
    return true;
  }
  if (action === "close") {
    if (session.helpOpen) {
      session.helpOpen = false;
    } else if (session.lookCursor) {
      session.lookCursor = undefined;
    } else if (session.inventoryOpen) {
      session.inventoryOpen = false;
    }
    renderGame(session);
    return true;
  }
  if (context === "help") {
    return false;
  }
  if (context === "look" && isDirectionAction(action)) {
    moveLookCursor(session, action);
    return true;
  }
  if (context === "inventory") {
    if (action === "inventory-previous" || action === "inventory-next") {
      moveInventorySelection(session, action);
      return true;
    }
    if (action === "confirm") {
      useSelectedInventoryItem(session);
      return true;
    }
    return false;
  }
  if (action === "help") {
    session.helpOpen = true;
    session.inventoryOpen = false;
    session.lookCursor = undefined;
    session.renderer.showHelpScreen(session.game?.gameTimeSeconds ?? 0);
    return true;
  }
  if (action === "look") {
    openLookMode(session);
    return true;
  }
  if (action === "inventory") {
    openInventory(session);
    return true;
  }
  if (isTurnAction(action)) {
    advanceTurn(session, action);
    return true;
  }
  return false;
}

function hasAction(
  controls: ReadonlyMap<string, InputAction> | undefined,
  action: InputAction,
): boolean {
  if (!controls) {
    return false;
  }
  return [...controls.values()].includes(action);
}

export function handleHelpInput(
  session: GameSession,
  event: KeyboardEvent,
): boolean {
  if (!session.helpOpen) {
    return false;
  }
  const action = getKeyboardAction("help", event.key);
  if (!action || !handleInputAction(session, action)) {
    return false;
  }
  event.preventDefault();
  return true;
}

export function handleEscape(
  session: GameSession,
  event: KeyboardEvent,
): boolean {
  if (event.key !== "Escape") {
    return false;
  }
  const action = getKeyboardAction(getInputContext(session), event.key);
  if (action && handleInputAction(session, action)) {
    event.preventDefault();
  }
  return true;
}

export function handleLookInput(
  session: GameSession,
  event: KeyboardEvent,
): void {
  const action = getKeyboardAction("look", event.key);
  if (action && handleInputAction(session, action)) {
    event.preventDefault();
  }
}

export function handleInventoryInput(
  session: GameSession,
  event: KeyboardEvent,
): void {
  const action = getKeyboardAction("inventory", event.key);
  if (action && handleInputAction(session, action)) {
    event.preventDefault();
  }
}

export function handleTurnInput(
  session: GameSession,
  event: KeyboardEvent,
): void {
  const action = getKeyboardAction("gameplay", event.key);
  if (action && handleInputAction(session, action)) {
    event.preventDefault();
  }
}

function openLookMode(session: GameSession): void {
  if (!session.game) {
    return;
  }
  const player = session.game.maps[session.game.currentMapId].player;
  session.lookCursor = { x: player.x, y: player.y };
  renderGame(session);
}

function moveLookCursor(
  session: GameSession,
  direction: "up" | "down" | "left" | "right",
): void {
  if (!session.game || !session.lookCursor) {
    return;
  }
  const location = session.game.maps[session.game.currentMapId];
  const viewport = getViewportOffset(location.map, location.player);
  const nextPosition = {
    up: { x: session.lookCursor.x, y: session.lookCursor.y - 1 },
    down: { x: session.lookCursor.x, y: session.lookCursor.y + 1 },
    left: { x: session.lookCursor.x - 1, y: session.lookCursor.y },
    right: { x: session.lookCursor.x + 1, y: session.lookCursor.y },
  }[direction];
  session.lookCursor = {
    x: Math.max(
      viewport.x,
      Math.min(viewport.x + VIEWPORT_WIDTH - 1, nextPosition.x),
    ),
    y: Math.max(
      viewport.y,
      Math.min(viewport.y + VIEWPORT_HEIGHT - 1, nextPosition.y),
    ),
  };
  renderGame(session);
}

function openInventory(session: GameSession): void {
  if (!session.game) {
    return;
  }
  session.inventoryOpen = true;
  session.inventorySelection = 0;
  renderInventory(session);
}

function moveInventorySelection(
  session: GameSession,
  action: "inventory-previous" | "inventory-next",
): void {
  if (!session.game) {
    return;
  }
  const itemCount = getInventoryEntries(session.game.inventory).length;
  if (itemCount === 0) {
    session.inventorySelection = 0;
    renderInventory(session);
    return;
  }
  const offset = action === "inventory-previous" ? -1 : 1;
  session.inventorySelection =
    (session.inventorySelection + offset + itemCount) % itemCount;
  renderInventory(session);
}

function useSelectedInventoryItem(session: GameSession): void {
  if (!session.game) {
    return;
  }
  const entry = getInventoryEntries(session.game.inventory)[
    session.inventorySelection
  ];
  if (!entry) {
    return;
  }
  const transition = advanceInventoryUse(session.game, entry.key);
  if (transition.events.length === 0) {
    return;
  }
  session.game = transition.game;
  session.inventoryOpen = false;
  session.inventorySelection = 0;
  session.eventBus.dispatch(transition.events);
}

function advanceTurn(session: GameSession, action: TurnAction): void {
  if (!session.game) {
    return;
  }
  const transition = advancePlayerTurn(session.game, action);
  if (transition.events.length === 0) {
    return;
  }
  session.game = transition.game;
  session.eventBus.dispatch(transition.events);
}

function renderInventory(session: GameSession): void {
  if (!session.game) {
    return;
  }
  const location = session.game.maps[session.game.currentMapId];
  session.renderer.showInventoryScreen(
    location.player,
    session.game.gameTimeSeconds,
    session.game.inventory,
    session.inventorySelection,
    getTileName(location.map.cells[location.player.x]?.[location.player.y]),
  );
}

function isDirectionAction(
  action: InputAction,
): action is "up" | "down" | "left" | "right" {
  return (
    action === "up" ||
    action === "down" ||
    action === "left" ||
    action === "right"
  );
}

function isTurnAction(action: InputAction): action is TurnAction {
  return (
    isDirectionAction(action) ||
    action === "wait" ||
    action === "enter" ||
    action === "ascend" ||
    action === "contextual"
  );
}

export function showDeathScreen(session: GameSession): void {
  if (!session.game) {
    return;
  }
  session.gameOver = true;
  session.renderer.showWindow(
    `You died after ${session.game.turn} turns. Press Enter or Cross/A to restart.`,
    session.game.gameTimeSeconds,
  );
}

export function startGame(session: GameSession): void {
  session.log = new MessageLog();
  session.game = createGameState();
  session.gameStarted = true;
  session.log.add("Welcome to Vampire Amnesia", session.game.turn, "welcome");
  session.lookCursor = undefined;
  session.inventoryOpen = false;
  session.inventorySelection = 0;
  session.helpOpen = false;
  session.gameOver = false;
  session.devTerminal = undefined;
  renderGame(session);
}

function openDevTerminal(session: GameSession): void {
  if (!session.game) {
    return;
  }
  session.devTerminal = createDevTerminal();
  renderDevTerminal(session);
}

function closeDevTerminal(session: GameSession): void {
  session.devTerminal = undefined;
  renderGame(session);
}

function renderDevTerminal(session: GameSession): void {
  if (!session.devTerminal || !session.game) {
    return;
  }
  session.renderer.showDevTerminal(
    session.devTerminal,
    session.game.gameTimeSeconds,
  );
}

export function renderGame(session: GameSession): void {
  if (!session.game) {
    return;
  }
  const location = session.game.maps[session.game.currentMapId];
  session.renderer.render({
    map: location.map,
    player: location.player,
    creatures: location.creatures,
    groundItems: location.groundItems,
    exploredCells: location.exploredCells,
    logMessages: session.log.getVisibleMessages(
      session.game.turn,
      LOG_LINE_COUNT,
    ),
    lookCursor: session.lookCursor,
    gameTimeSeconds: session.game.gameTimeSeconds,
    turn: session.game.turn,
  });
}
