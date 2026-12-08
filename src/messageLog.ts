import type { GamePalette } from "./palette";
import type { GameEvent } from "./model";
import { getTileName } from "./map";

export interface LogMessage {
  text: string;
  turn: number;
  kind?: LogMessageKind;
}

export type LogMessageKind = "welcome" | "combat";

export const MESSAGE_EXPIRATION_TURNS = 10;

function isActiveMessage(message: LogMessage, currentTurn: number): boolean {
  const age = currentTurn - message.turn + 1;
  return age > 0 && age < MESSAGE_EXPIRATION_TURNS;
}

export class MessageLog {
  private messages: LogMessage[] = [];

  add(text: string, turn: number, kind?: LogMessageKind): void {
    this.messages.push({ text, turn, ...(kind ? { kind } : {}) });
  }

  advanceToTurn(currentTurn: number): void {
    this.messages = this.messages.filter((message) =>
      isActiveMessage(message, currentTurn),
    );
  }

  getVisibleMessages(currentTurn: number, limit: number): LogMessage[] {
    this.advanceToTurn(currentTurn);
    return this.messages.slice(-limit).reverse();
  }
}

export function logGameEvent(log: MessageLog, event: GameEvent): void {
  switch (event.type) {
    case "turn-advanced":
      log.advanceToTurn(event.turn);
      break;
    case "item-picked-up":
      log.add(`Picked up ${event.itemName}`, event.turn);
      break;
    case "player-attacked-creature":
      {
        const playerOutcome = event.playerAttack.success
          ? `${event.playerAttack.skillName} deals ${event.damageToCreature} damage to ${event.creatureName}`
          : `${event.playerAttack.skillName} misses ${event.creatureName}`;
        const creatureOutcome = event.creatureCounterattack.success
          ? `${event.creatureCounterattack.skillName} deals ${event.damageToPlayer} damage`
          : `${event.creatureCounterattack.skillName} misses`;
        const experience = event.experienceGained > 0
          ? `; +${event.experienceGained} XP`
          : "";
        log.add(
          `Your ${playerOutcome}; its ${creatureOutcome}${experience}`,
          event.turn,
          "combat",
        );
      }
      break;
    case "creature-died":
      log.add(`The ${event.creatureName} dies`, event.turn, "combat");
      break;
    case "creature-attacked-player":
      log.add(
        event.skill.success
          ? `The ${event.creatureName}'s ${event.skill.skillName} deals ${event.damage} damage`
          : `The ${event.creatureName}'s ${event.skill.skillName} misses`,
        event.turn,
        "combat",
      );
      break;
    case "player-leveled-up":
      log.add(
        `Level up! You are level ${event.level} with ${event.maxHealth} maximum HP`,
        event.turn,
      );
      break;
    case "item-used":
      log.add(
        `You use a ${event.itemName} and recover ${event.healthRestored} HP`,
        event.turn,
      );
      break;
    case "player-blocked":
      log.add(`Blocked by ${getTileName(event.tile)}`, event.turn);
      break;
    case "sunrise-warning":
      log.add("You feel the sun is rising", event.turn);
      break;
    case "sunset-warning":
      log.add("You sense the sun is setting", event.turn);
      break;
    case "map-changed":
    case "player-moved":
    case "creature-moved":
    case "player-died":
      break;
    default: {
      const unhandledEvent: never = event;
      throw new Error(`Unhandled game event: ${unhandledEvent}`);
    }
  }
}

export function getLogMessageColor(
  message: LogMessage,
  currentTurn: number,
  palette: GamePalette["messages"],
  characterIndex?: number,
): string {
  if (message.kind === "welcome") {
    return palette.welcome;
  }
  if (message.kind === "combat") {
    return characterIndex !== undefined &&
      /\d/.test(message.text[characterIndex] ?? "")
      ? palette.damage
      : palette.combat;
  }

  const age = currentTurn - message.turn + 1;
  if (age <= 3) {
    return palette.bright;
  }
  if (age <= 6) {
    return palette.dim;
  }
  return palette.dimmest;
}
