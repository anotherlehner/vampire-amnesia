export interface LogMessage {
  text: string;
  turn: number;
  kind?: LogMessageKind;
}

export type LogMessageKind = "welcome" | "combat";

export const MESSAGE_EXPIRATION_TURNS = 10;

export const LOG_MESSAGE_COLORS = {
  bright: "#ffffff",
  dim: "#a0a0a0",
  dimmest: "#606060",
  welcome: "#0000ff",
  combat: "#ffa500",
  damage: "#ff0000",
} as const;

function isActiveMessage(message: LogMessage, currentTurn: number): boolean {
  const age = currentTurn - message.turn + 1;
  return age > 0 && age < MESSAGE_EXPIRATION_TURNS;
}

export class MessageLog {
  private messages: LogMessage[] = [];

  add(text: string, turn: number, kind?: LogMessageKind): void {
    console.log(`GAME_LOG: ${new Date().toISOString()} [TICK ${turn}] ${text}`);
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

export function getLogMessageColor(
  message: LogMessage,
  currentTurn: number,
  characterIndex?: number,
): string {
  if (message.kind === "welcome") {
    return LOG_MESSAGE_COLORS.welcome;
  }
  if (message.kind === "combat") {
    return characterIndex !== undefined &&
      /\d/.test(message.text[characterIndex] ?? "")
      ? LOG_MESSAGE_COLORS.damage
      : LOG_MESSAGE_COLORS.combat;
  }

  const age = currentTurn - message.turn + 1;
  if (age <= 3) {
    return LOG_MESSAGE_COLORS.bright;
  }
  if (age <= 6) {
    return LOG_MESSAGE_COLORS.dim;
  }
  return LOG_MESSAGE_COLORS.dimmest;
}
