import { handleKeyDown } from "./input";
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

if (typeof window !== "undefined") {
  window.VampireAmnesia = { start };
}

export {};
