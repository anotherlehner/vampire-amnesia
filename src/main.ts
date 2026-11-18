import {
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
import { createCellularMap } from "./map";

interface VampireAmnesia {
  start: (target: HTMLElement | string) => void;
}

export interface GameState {
  map: GameMap;
  player: Player;
  creatures: Creature[];
  groundItems: BaseItem[];
  inventory: BaseItem[];
  turn: number;
}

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
    renderer.render({
      ...game,
      logMessages: log.getVisibleMessages(game.turn, LOG_LINE_COUNT),
      lookCursor,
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
        const viewport = getViewportOffset(game.map, game.player);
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
        const healthBeforeUse = game.player.health;
        const usedItem = useInventoryItem(game.player, game.inventory, key);
        if (usedItem) {
          event.preventDefault();
          const healthRestored = game.player.health - healthBeforeUse;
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
      lookCursor = { x: game.player.x, y: game.player.y };
      renderGame();
      return;
    }

    if (event.key.toLowerCase() === "i") {
      event.preventDefault();
      inventoryOpen = true;
      renderer.showInventoryScreen(game.player, game.turn, game.inventory);
      return;
    }

    const action = getTurnAction(event.key);

    if (!action) {
      return;
    }

    event.preventDefault();
    game = advancePlayerTurn(
      game,
      action === "wait" ? null : action,
      log,
    );
    renderGame();
    if (game.player.health === 0) {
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
  return {
    map,
    player,
    creatures: createCreatures(map, player, CELLULAR_CREATURES_PER_TYPE),
    groundItems: [createHealthPotion(player.x + 1, player.y)],
    inventory: [],
    turn: 1,
  };
}

export function advancePlayerTurn(
  game: GameState,
  direction: Direction | null,
  log: MessageLog,
): GameState {
  const result = direction
    ? movePlayer(game.player, game.map, direction, game.creatures)
    : { player: game.player, creatures: game.creatures };
  const pickup = pickUpItemsAtPosition(result.player, game.groundItems);
  const turn = game.turn + 1;
  const creatureTurn = takeCreatureTurns(
    game.map,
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
    ...game,
    player: creatureTurn.player,
    creatures: creatureTurn.creatures,
    groundItems: pickup.remainingItems,
    inventory: [...game.inventory, ...pickup.pickedUp],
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

export function getTurnAction(key: string): Direction | "wait" | null {
  return key === "." ? "wait" : getDirection(key);
}

if (typeof window !== "undefined") {
  window.VampireAmnesia = { start };
}

export {};
