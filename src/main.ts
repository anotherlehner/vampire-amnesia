import {
  CAVE_ENTRANCE,
  STAIRS_DOWN,
  STAIRS_UP,
  BaseItem,
  createHealthPotion,
  createPlayer,
  createCreatures,
  CELLULAR_CREATURES_PER_TYPE,
  Creature,
  Direction,
  GameMap,
  movePlayer,
  pickUpItemsAtPosition,
  Player,
  getViewportOffset,
  takeCreatureTurns,
  useInventoryItem,
  VIEWPORT_HEIGHT,
  VIEWPORT_WIDTH,
} from "./game";
import { createRenderer, LOG_LINE_COUNT } from "./renderer";
import { MessageLog } from "./messageLog";
import { createCaveLevel, createCellularMap } from "./map";

interface VampireAmnesia {
  start: (target: HTMLElement | string) => void;
}

export interface GameState {
  currentMapId: string;
  mapStack: string[];
  maps: Record<string, GameMapState>;
  inventory: BaseItem[];
  turn: number;
}

export interface GameMapState {
  id: string;
  map: GameMap;
  player: Player;
  creatures: Creature[];
  groundItems: BaseItem[];
  exploredCells: Set<number>;
  caveEntranceId?: string;
  depth?: number;
  parentMapId?: string;
  returnPosition?: { x: number; y: number };
}

export type TurnAction = Direction | "wait" | "enter" | "ascend";

declare global {
  interface Window {
    VampireAmnesia: VampireAmnesia;
  }
}

function start(target: HTMLElement | string): void {
  const renderer = createRenderer(target);
  let log = new MessageLog();
  let game: GameState | undefined;
  let lookCursor: { x: number; y: number } | undefined;
  let gameOver = false;
  let helpOpen = false;

  const renderGame = (): void => {
    if (!game) {
      return;
    }
    const location = game.maps[game.currentMapId];
    renderer.render({
      map: location.map,
      player: location.player,
      creatures: location.creatures,
      groundItems: location.groundItems,
      exploredCells: location.exploredCells,
      logMessages: log.getVisibleMessages(game.turn, LOG_LINE_COUNT),
      lookCursor,
      turn: game.turn,
    });
  };

  renderer.showWelcomeScreen();
  let gameStarted = false;
  let inventoryOpen = false;
  renderer.canvas.addEventListener("keydown", (event: KeyboardEvent) => {
    if (!gameStarted) {
      event.preventDefault();
      game = createGameState();
      gameStarted = true;
      log.add("Welcome to Vampire Amnesia", game.turn, "welcome");
      renderGame();
      return;
    }

    if (gameOver) {
      return;
    }

    if (!game) {
      return;
    }

    if (helpOpen) {
      event.preventDefault();
      if (event.key === "Escape") {
        helpOpen = false;
        renderGame();
      }
      return;
    }

    if (event.key.toLowerCase() === "h") {
      event.preventDefault();
      helpOpen = true;
      inventoryOpen = false;
      lookCursor = undefined;
      renderer.showHelpScreen(game.turn);
      return;
    }

    if (event.key === "Escape") {
      if (lookCursor) {
        event.preventDefault();
        lookCursor = undefined;
        renderGame();
      } else if (inventoryOpen) {
        event.preventDefault();
        inventoryOpen = false;
        renderGame();
      }
      return;
    }

    if (lookCursor) {
      const direction = getDirection(event.key);
      if (direction) {
        event.preventDefault();
        const location = game.maps[game.currentMapId];
        const viewport = getViewportOffset(location.map, location.player);
        const nextPosition = {
          up: { x: lookCursor.x, y: lookCursor.y - 1 },
          down: { x: lookCursor.x, y: lookCursor.y + 1 },
          left: { x: lookCursor.x - 1, y: lookCursor.y },
          right: { x: lookCursor.x + 1, y: lookCursor.y },
        }[direction];
        lookCursor = {
          x: Math.max(
            viewport.x,
            Math.min(viewport.x + VIEWPORT_WIDTH - 1, nextPosition.x),
          ),
          y: Math.max(
            viewport.y,
            Math.min(viewport.y + VIEWPORT_HEIGHT - 1, nextPosition.y),
          ),
        };
        renderGame();
      }
      return;
    }

    if (inventoryOpen) {
      const key = event.key.toLowerCase();
      if (key.length === 1 && /^[a-z]$/.test(key)) {
        const player = game.maps[game.currentMapId].player;
        const healthBeforeUse = player.health;
        const usedItem = useInventoryItem(player, game.inventory, key);
        if (usedItem) {
          event.preventDefault();
          const healthRestored = player.health - healthBeforeUse;
          log.add(
            `You use a ${usedItem.name} and recover ${healthRestored} HP`,
            game.turn,
          );
          inventoryOpen = false;
          renderGame();
        }
      }
      return;
    }

    if (event.key.toLowerCase() === "l") {
      event.preventDefault();
      const player = game.maps[game.currentMapId].player;
      lookCursor = { x: player.x, y: player.y };
      renderGame();
      return;
    }

    if (event.key.toLowerCase() === "i") {
      event.preventDefault();
      inventoryOpen = true;
      renderer.showInventoryScreen(
        game.maps[game.currentMapId].player,
        game.turn,
        game.inventory,
      );
      return;
    }

    const action = getTurnAction(event.key);

    if (!action) {
      return;
    }

    event.preventDefault();
    game = advancePlayerTurn(game, action, log);
    renderGame();
    if (game.maps[game.currentMapId].player.health === 0) {
      gameOver = true;
      const response = renderer.showWindow(
        `You died after ${game.turn} turns. Press r to restart.`,
        ["r"],
        game.turn,
      );
      void response.then((key) => {
        if (key.toLowerCase() !== "r") {
          return;
        }
        game = createGameState();
        log = new MessageLog();
        log.add("Welcome to Vampire Amnesia", game.turn, "welcome");
        lookCursor = undefined;
        inventoryOpen = false;
        helpOpen = false;
        gameOver = false;
        renderGame();
      });
    }
  });
  renderer.canvas.focus();
}

function createGameState(): GameState {
  const map = createCellularMap();
  const player = createPlayer(map);
  const forest: GameMapState = {
    id: "forest",
    map,
    player,
    creatures: createCreatures(map, player, CELLULAR_CREATURES_PER_TYPE),
    groundItems: [createHealthPotion(player.x + 1, player.y)],
    exploredCells: new Set<number>(),
  };
  return {
    currentMapId: forest.id,
    mapStack: [forest.id],
    maps: { [forest.id]: forest },
    inventory: [],
    turn: 1,
  };
}

export function advancePlayerTurn(
  game: GameState,
  action: TurnAction | null,
  log: MessageLog,
): GameState {
  let turnState = game;
  if (action === "enter") {
    const current = game.maps[game.currentMapId];
    const entered =
      current.map.environment === "cave"
        ? descendCave(game)
        : enterCave(game);
    if (!entered) {
      return game;
    }
    turnState = entered;
  } else if (action === "ascend") {
    const ascended = ascendMap(game);
    if (!ascended) {
      return game;
    }
    turnState = ascended;
  }

  const location = turnState.maps[turnState.currentMapId];
  const direction =
    action === "up" ||
    action === "down" ||
    action === "left" ||
    action === "right"
      ? action
      : null;
  const result = direction
    ? movePlayer(location.player, location.map, direction, location.creatures)
    : { player: location.player, creatures: location.creatures };
  const pickup = pickUpItemsAtPosition(result.player, location.groundItems);
  const turn = turnState.turn + 1;
  const creatureTurn = takeCreatureTurns(
    location.map,
    result.player,
    result.creatures,
    Math.random,
    result.attackedCreatureAI,
  );

  log.advanceToTurn(turn);
  for (const item of pickup.pickedUp) {
    log.add(`Picked up ${item.name}`, turn);
  }
  if (result.combatDamage) {
    const {
      creatureName,
      damageToCreature,
      damageToPlayer,
      creatureDied,
    } = result.combatDamage;
    log.add(
      `You take ${damageToPlayer} damage, ${creatureName} takes ${damageToCreature} damage`,
      turn,
      "combat",
    );
    if (creatureDied) {
      log.add(`The ${creatureName} dies`, turn, "combat");
    }
  }
  for (const attack of creatureTurn.attacks) {
    log.add(
      `The ${attack.creatureName} attacks you for ${attack.damage} damage`,
      turn,
      "combat",
    );
  }

  return {
    ...turnState,
    maps: {
      ...turnState.maps,
      [location.id]: {
        ...location,
        player: creatureTurn.player,
        creatures: creatureTurn.creatures,
        groundItems: pickup.remainingItems,
      },
    },
    inventory: [...turnState.inventory, ...pickup.pickedUp],
    turn,
  };
}

function getDirection(key: string): Direction | null {
  switch (key) {
    case "ArrowUp":
      return "up";
    case "ArrowDown":
      return "down";
    case "ArrowLeft":
      return "left";
    case "ArrowRight":
      return "right";
    default:
      return null;
  }
}

export function getTurnAction(key: string): TurnAction | null {
  if (key === ".") {
    return "wait";
  }
  if (key === ">") {
    return "enter";
  }
  if (key === "<") {
    return "ascend";
  }
  return getDirection(key);
}

function enterCave(game: GameState): GameState | null {
  const forest = game.maps[game.currentMapId];
  if (forest.map.cells[forest.player.x]?.[forest.player.y] !== CAVE_ENTRANCE) {
    return null;
  }
  const entrance = forest.map.caveEntrances?.find(
    ({ x, y }) => x === forest.player.x && y === forest.player.y,
  );
  if (!entrance) {
    throw new Error("The cave entrance is missing its map metadata.");
  }

  const caveId = getCaveMapId(entrance.id, 0);
  const maps = { ...game.maps };
  if (!maps[caveId]) {
    maps[caveId] = createCaveMapState(
      caveId,
      entrance.id,
      0,
      forest.id,
      { x: forest.player.x, y: forest.player.y },
    );
  }
  return {
    ...game,
    currentMapId: caveId,
    mapStack: [...game.mapStack, caveId],
    maps,
  };
}

function descendCave(game: GameState): GameState | null {
  const current = game.maps[game.currentMapId];
  if (current.map.cells[current.player.x]?.[current.player.y] !== STAIRS_DOWN) {
    return null;
  }
  if (current.caveEntranceId === undefined || current.depth === undefined) {
    throw new Error("The cave level is missing its entrance or depth.");
  }

  const nextDepth = current.depth + 1;
  const nextId = getCaveMapId(current.caveEntranceId, nextDepth);
  const maps = { ...game.maps };
  if (!maps[nextId]) {
    maps[nextId] = createCaveMapState(
      nextId,
      current.caveEntranceId,
      nextDepth,
      current.id,
      { x: current.player.x, y: current.player.y },
    );
  }
  return {
    ...game,
    currentMapId: nextId,
    mapStack: [...game.mapStack, nextId],
    maps,
  };
}

function ascendMap(game: GameState): GameState | null {
  const current = game.maps[game.currentMapId];
  if (current.map.cells[current.player.x]?.[current.player.y] !== STAIRS_UP) {
    return null;
  }
  if (!current.parentMapId || !current.returnPosition) {
    throw new Error("The cave level is missing its return destination.");
  }
  const parent = game.maps[current.parentMapId];
  if (!parent || game.mapStack[game.mapStack.length - 2] !== parent.id) {
    throw new Error("The cave map stack does not match its return destination.");
  }
  return {
    ...game,
    currentMapId: parent.id,
    mapStack: game.mapStack.slice(0, -1),
    maps: {
      ...game.maps,
      [parent.id]: {
        ...parent,
        player: {
          ...parent.player,
          ...current.returnPosition,
        },
      },
    },
  };
}

function createCaveMapState(
  id: string,
  caveEntranceId: string,
  depth: number,
  parentMapId: string,
  returnPosition: { x: number; y: number },
): GameMapState {
  const caveLevel = createCaveLevel();
  return {
    id,
    map: caveLevel.map,
    player: {
      ...createPlayer(caveLevel.map),
      ...caveLevel.start,
    },
    creatures: [],
    groundItems: caveLevel.mushrooms,
    exploredCells: new Set<number>(),
    caveEntranceId,
    depth,
    parentMapId,
    returnPosition,
  };
}

function getCaveMapId(caveEntranceId: string, depth: number): string {
  return `cave:${caveEntranceId}:${depth}`;
}

if (typeof window !== "undefined") {
  window.VampireAmnesia = { start };
}

export {};
