import * as ROT from "rot-js";

interface VampireAmnesia {
  start: (target: HTMLElement | string) => void;
}

declare global {
  interface Window {
    VampireAmnesia: VampireAmnesia;
  }
}

function start(target: HTMLElement | string): void {
  const container =
    typeof target === "string"
      ? document.querySelector<HTMLElement>(target)
      : target;

  if (!container) {
    throw new Error(`Could not find game container: ${String(target)}`);
  }

  const display = new ROT.Display({
    width: 40,
    height: 20,
    fontSize: 18,
    forceSquareRatio: true,
  });
  const canvas = display.getContainer();

  if (!canvas) {
    throw new Error("rot.js could not create its display canvas.");
  }

  canvas.setAttribute("aria-label", "Vampire Amnesia game display");
  container.appendChild(canvas);
  display.drawText(1, 1, "Hello, night...");
  display.draw(20, 10, "@", "#eeeeee", "#171717");
}

window.VampireAmnesia = { start };

export {};
