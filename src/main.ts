import {
  BaseItem,
  createHealthPotion,
  createPlayer,
  createRoomMap,
  createDummy,
  createCreatures,
  CELLULAR_CREATURES_PER_TYPE,
  Creature,
  Direction,
  GameMap,
  movePlayer,
  pickUpItemsAtPosition,
  Player,
  getViewportOffset,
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

interface GameState {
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
  let selectedMapKey: "1" | "2" | undefined;
  let gameOver = false;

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
      const mapKey = event.key === "1" || event.key === "2"
        ? event.key
        : undefined;
      if (!mapKey) {
        return;
      }

      event.preventDefault();
      const map = getSelectedMap(mapKey);
      if (!map) {
        throw new Error(`Unknown map selection: ${mapKey}`);
      }
      selectedMapKey = mapKey;
      game = createGameState(map, mapKey);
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

    const direction = getDirection(event.key);

    if (!direction) {
      return;
    }

    event.preventDefault();
    const result = movePlayer(game.player, game.map, direction, game.creatures);
    game.player = result.player;
    game.creatures = result.creatures;
    const pickup = pickUpItemsAtPosition(game.player, game.groundItems);
    game.groundItems = pickup.remainingItems;
    game.inventory.push(...pickup.pickedUp);
    game.turn += 1;
    log.advanceToTurn(game.turn);
    for (const item of pickup.pickedUp) {
      log.add(`Picked up ${item.name}`, game.turn);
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
        game.turn,
        "combat",
      );
      if (creatureDied) {
        log.add(`The ${creatureName} dies`, game.turn, "combat");
      }
    }
    renderGame();
    if (game.player.health === 0 && selectedMapKey) {
      gameOver = true;
      const response = renderer.showWindow(
        `You died after ${game.turn} turns. Press r to restart.`,
        ["r"],
      );
      void response.then((key) => {
        if (key.toLowerCase() !== "r" || !selectedMapKey) {
          return;
        }
        const map = getSelectedMap(selectedMapKey);
        if (!map) {
          throw new Error(`Unknown map selection: ${selectedMapKey}`);
        }
        game = createGameState(map, selectedMapKey);
        log = new MessageLog();
        log.add("Welcome to Vampire Amnesia", game.turn, "welcome");
        lookCursor = undefined;
        inventoryOpen = false;
        gameOver = false;
        renderGame();
      });
    }
  });
  renderer.canvas.focus();
}

function createGameState(map: GameMap, mapKey: "1" | "2"): GameState {
  const player = createPlayer(map);
  const dummy = mapKey === "1" ? createDummy(map, player) : undefined;
  return {
    map,
    player,
    creatures: [
      ...(dummy ? [dummy] : []),
      ...createCreatures(
        map,
        player,
        mapKey === "1" ? 1 : CELLULAR_CREATURES_PER_TYPE,
        Math.random,
        dummy ? [dummy] : [],
      ),
    ],
    groundItems: [createHealthPotion(player.x + 1, player.y)],
    inventory: [],
    turn: 1,
  };
}

function getSelectedMap(key: string): GameMap | null {
  switch (key) {
    case "1":
      return createRoomMap();
    case "2":
      return createCellularMap();
    default:
      return null;
  }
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

window.VampireAmnesia = { start };

export {};
