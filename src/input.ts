import { VIEWPORT_HEIGHT, VIEWPORT_WIDTH } from "./constants";
import {
  advanceInventoryUse,
  advancePlayerTurn,
  createGameState,
  getDirection,
  getTurnAction,
  getViewportOffset,
} from "./game";
import { MessageLog, logGameEvent } from "./messageLog";
import type { GameSession } from "./model";
import { LOG_LINE_COUNT } from "./renderer";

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

export function handleKeyDown(
  session: GameSession,
  event: KeyboardEvent,
): void {
  if (!session.gameStarted) {
    event.preventDefault();
    startGame(session);
    return;
  }
  if (session.gameOver || !session.game) {
    return;
  }
  if (handleHelpInput(session, event)) {
    return;
  }
  if (event.key.toLowerCase() === "h") {
    event.preventDefault();
    session.helpOpen = true;
    session.inventoryOpen = false;
    session.lookCursor = undefined;
    session.renderer.showHelpScreen(session.game.gameTimeSeconds);
    return;
  }
  if (handleEscape(session, event)) {
    return;
  }
  if (session.lookCursor) {
    handleLookInput(session, event);
    return;
  }
  if (session.inventoryOpen) {
    handleInventoryInput(session, event);
    return;
  }
  if (event.key.toLowerCase() === "l") {
    event.preventDefault();
    const player = session.game.maps[session.game.currentMapId].player;
    session.lookCursor = { x: player.x, y: player.y };
    renderGame(session);
    return;
  }
  if (event.key.toLowerCase() === "i") {
    event.preventDefault();
    session.inventoryOpen = true;
    session.renderer.showInventoryScreen(
      session.game.maps[session.game.currentMapId].player,
      session.game.gameTimeSeconds,
      session.game.inventory,
    );
    return;
  }
  handleTurnInput(session, event);
}

export function handleHelpInput(
  session: GameSession,
  event: KeyboardEvent,
): boolean {
  if (!session.helpOpen) {
    return false;
  }
  event.preventDefault();
  if (event.key === "Escape") {
    session.helpOpen = false;
    renderGame(session);
  }
  return true;
}

export function handleEscape(
  session: GameSession,
  event: KeyboardEvent,
): boolean {
  if (event.key !== "Escape") {
    return false;
  }
  if (session.lookCursor) {
    event.preventDefault();
    session.lookCursor = undefined;
    renderGame(session);
  } else if (session.inventoryOpen) {
    event.preventDefault();
    session.inventoryOpen = false;
    renderGame(session);
  }
  return true;
}

export function handleLookInput(
  session: GameSession,
  event: KeyboardEvent,
): void {
  const direction = getDirection(event.key);
  if (!direction || !session.game || !session.lookCursor) {
    return;
  }
  event.preventDefault();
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

export function handleInventoryInput(
  session: GameSession,
  event: KeyboardEvent,
): void {
  if (!session.game) {
    return;
  }
  const key = event.key.toLowerCase();
  if (key.length !== 1 || !/^[a-z]$/.test(key)) {
    return;
  }
  const transition = advanceInventoryUse(session.game, key);
  if (transition.events.length === 0) {
    return;
  }
  event.preventDefault();
  session.game = transition.game;
  session.inventoryOpen = false;
  session.eventBus.dispatch(transition.events);
}

export function handleTurnInput(
  session: GameSession,
  event: KeyboardEvent,
): void {
  if (!session.game) {
    return;
  }
  const action = getTurnAction(event.key);
  if (!action) {
    return;
  }
  event.preventDefault();
  const transition = advancePlayerTurn(session.game, action);
  session.game = transition.game;
  session.eventBus.dispatch(transition.events);
}

export function showDeathScreen(session: GameSession): void {
  if (!session.game) {
    return;
  }
  session.gameOver = true;
  const response = session.renderer.showWindow(
    `You died after ${session.game.turn} turns. Press r to restart.`,
    ["r"],
    session.game.gameTimeSeconds,
  );
  void response.then((key) => {
    if (key.toLowerCase() === "r") {
      startGame(session);
    }
  });
}

export function startGame(session: GameSession): void {
  session.log = new MessageLog();
  session.game = createGameState();
  session.gameStarted = true;
  session.log.add("Welcome to Vampire Amnesia", session.game.turn, "welcome");
  session.lookCursor = undefined;
  session.inventoryOpen = false;
  session.helpOpen = false;
  session.gameOver = false;
  renderGame(session);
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
