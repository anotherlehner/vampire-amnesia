import { VIEWPORT_HEIGHT, VIEWPORT_WIDTH } from "./constants";
import {
  advancePlayerTurn,
  createGameState,
  getDirection,
  getViewportOffset,
  getTurnAction,
  useInventoryItem,
} from "./game";
import type { GameState } from "./model";
import { MessageLog } from "./messageLog";
import { createRenderer, LOG_LINE_COUNT } from "./renderer";

interface VampireAmnesia {
  start: (target: HTMLElement | string) => void;
}

interface Position {
  x: number;
  y: number;
}

interface GameSession {
  renderer: ReturnType<typeof createRenderer>;
  log: MessageLog;
  game?: GameState;
  lookCursor?: Position;
  gameOver: boolean;
  helpOpen: boolean;
  gameStarted: boolean;
  inventoryOpen: boolean;
}

declare global {
  interface Window {
    VampireAmnesia: VampireAmnesia;
  }
}

function start(target: HTMLElement | string): void {
  const renderer = createRenderer(target);
  const session: GameSession = {
    renderer,
    log: new MessageLog(),
    gameOver: false,
    helpOpen: false,
    gameStarted: false,
    inventoryOpen: false,
  };
  renderer.showWelcomeScreen();
  renderer.canvas.addEventListener("keydown", (event: KeyboardEvent) =>
    handleKeyDown(session, event),
  );
  renderer.canvas.focus();
}

function handleKeyDown(session: GameSession, event: KeyboardEvent): void {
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
    session.renderer.showHelpScreen(session.game.turn);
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
      session.game.turn,
      session.game.inventory,
    );
    return;
  }
  handleTurnInput(session, event);
}

function handleHelpInput(session: GameSession, event: KeyboardEvent): boolean {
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

function handleEscape(session: GameSession, event: KeyboardEvent): boolean {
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

function handleLookInput(session: GameSession, event: KeyboardEvent): void {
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

function handleInventoryInput(session: GameSession, event: KeyboardEvent): void {
  if (!session.game) {
    return;
  }
  const key = event.key.toLowerCase();
  if (key.length !== 1 || !/^[a-z]$/.test(key)) {
    return;
  }
  const player = session.game.maps[session.game.currentMapId].player;
  const healthBeforeUse = player.health;
  const usedItem = useInventoryItem(player, session.game.inventory, key);
  if (!usedItem) {
    return;
  }
  event.preventDefault();
  const healthRestored = player.health - healthBeforeUse;
  session.log.add(
    `You use a ${usedItem.name} and recover ${healthRestored} HP`,
    session.game.turn,
  );
  session.inventoryOpen = false;
  renderGame(session);
}

function handleTurnInput(session: GameSession, event: KeyboardEvent): void {
  if (!session.game) {
    return;
  }
  const action = getTurnAction(event.key);
  if (!action) {
    return;
  }
  event.preventDefault();
  session.game = advancePlayerTurn(session.game, action, session.log);
  renderGame(session);
  if (session.game.maps[session.game.currentMapId].player.health === 0) {
    showDeathScreen(session);
  }
}

function showDeathScreen(session: GameSession): void {
  if (!session.game) {
    return;
  }
  session.gameOver = true;
  const response = session.renderer.showWindow(
    `You died after ${session.game.turn} turns. Press r to restart.`,
    ["r"],
    session.game.turn,
  );
  void response.then((key) => {
    if (key.toLowerCase() === "r") {
      startGame(session);
    }
  });
}

function startGame(session: GameSession): void {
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

function renderGame(session: GameSession): void {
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
    turn: session.game.turn,
  });
}

if (typeof window !== "undefined") {
  window.VampireAmnesia = { start };
}

export {};
