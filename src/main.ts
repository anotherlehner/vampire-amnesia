import {
  createPlayer,
  createRoomMap,
  createDummy,
  Direction,
  movePlayer,
} from "./game";
import { createRenderer, LOG_LINE_COUNT } from "./renderer";
import { MessageLog } from "./messageLog";

interface VampireAmnesia {
  start: (target: HTMLElement | string) => void;
}

declare global {
  interface Window {
    VampireAmnesia: VampireAmnesia;
  }
}

function start(target: HTMLElement | string): void {
  const renderer = createRenderer(target);
  const map = createRoomMap();
  let player = createPlayer(map);
  let creatures = [createDummy(map, player)];
  let turn = 1;
  const log = new MessageLog();
  log.add("Welcome to Vampire Amnesia", turn);
  const render = (): void =>
    renderer.render({
      map,
      player,
      creatures,
      turn,
      logMessages: log.getVisibleMessages(turn, LOG_LINE_COUNT),
    });
  render();

  renderer.canvas.addEventListener("keydown", (event: KeyboardEvent) => {
    const direction = getDirection(event.key);

    if (!direction) {
      return;
    }

    event.preventDefault();
    const result = movePlayer(player, map, direction, creatures);
    ({ player, creatures } = result);
    turn += 1;
    log.advanceToTurn(turn);
    if (result.combatDamage) {
      const {
        creatureName,
        damageToCreature,
        damageToPlayer,
        creatureDied,
      } = result.combatDamage;
      log.add(
        `You take ${damageToPlayer} damage, ${creatureName} takes ${damageToCreature} damage.`,
        turn,
      );
      if (creatureDied) {
        log.add(`The ${creatureName} dies.`, turn);
      }
    }
    render();
  });
  renderer.canvas.focus();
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
