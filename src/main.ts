import {
  createPlayer,
  createRoomMap,
  createDummy,
  Creature,
  Direction,
  GameMap,
  movePlayer,
  Player,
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
  turn: number;
}

declare global {
  interface Window {
    VampireAmnesia: VampireAmnesia;
  }
}

function start(target: HTMLElement | string): void {
  const renderer = createRenderer(target);
  const log = new MessageLog();
  let game: GameState | undefined;

  const renderGame = (): void => {
    if (!game) {
      return;
    }
    renderer.render({
      ...game,
      logMessages: log.getVisibleMessages(game.turn, LOG_LINE_COUNT),
    });
  };

  renderer.showWelcomeScreen();
  let gameStarted = false;
  renderer.canvas.addEventListener("keydown", (event: KeyboardEvent) => {
    if (!gameStarted) {
      const map = getSelectedMap(event.key);
      if (!map) {
        return;
      }

      event.preventDefault();
      const player = createPlayer(map);
      game = {
        map,
        player,
        creatures: [createDummy(map, player)],
        turn: 1,
      };
      gameStarted = true;
      log.add("Welcome to Vampire Amnesia", game.turn);
      renderGame();
      return;
    }

    const direction = getDirection(event.key);

    if (!direction || !game) {
      return;
    }

    event.preventDefault();
    const result = movePlayer(game.player, game.map, direction, game.creatures);
    game.player = result.player;
    game.creatures = result.creatures;
    game.turn += 1;
    log.advanceToTurn(game.turn);
    if (result.combatDamage) {
      const {
        creatureName,
        damageToCreature,
        damageToPlayer,
        creatureDied,
      } = result.combatDamage;
      log.add(
        `You take ${damageToPlayer} damage, ${creatureName} takes ${damageToCreature} damage.`,
        game.turn,
      );
      if (creatureDied) {
        log.add(`The ${creatureName} dies.`, game.turn);
      }
    }
    renderGame();
  });
  renderer.canvas.focus();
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
