import {
  handleKeyDown,
  installGameEventHandlers,
  installGamepadInput,
} from "./input";
import { GameEventBus } from "./gameEvents";
import { MessageLog } from "./messageLog";
import type { GameSession, VampireAmnesia } from "./model";
import { createRenderer } from "./renderer";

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
    eventBus: new GameEventBus(),
    gameOver: false,
    helpOpen: false,
    gameStarted: false,
    inventoryOpen: false,
    inventorySelection: 0,
  };
  installGameEventHandlers(session);
  installGamepadInput(session);
  renderer.showWelcomeScreen();
  renderer.canvas.addEventListener("keydown", (event: KeyboardEvent) =>
    handleKeyDown(session, event),
  );
  renderer.canvas.focus();
}

if (typeof window !== "undefined") {
  window.VampireAmnesia = { start };
}

export {};
