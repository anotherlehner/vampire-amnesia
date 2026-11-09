export interface LogMessage {
  text: string;
  turn: number;
}

export const MESSAGE_EXPIRATION_TURNS = 10;

export const LOG_MESSAGE_COLORS = {
  bright: "#ffffff",
  dim: "#a0a0a0",
  dimmest: "#606060",
} as const;

function isActiveMessage(message: LogMessage, currentTurn: number): boolean {
  const age = currentTurn - message.turn + 1;
  return age > 0 && age < MESSAGE_EXPIRATION_TURNS;
}

export class MessageLog {
  private messages: LogMessage[] = [];

  add(text: string, turn: number): void {
    console.log(`GAME_LOG: ${new Date().toISOString()} [TICK ${turn}] ${text}`);
    this.messages.push({ text, turn });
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
): string {
  const age = currentTurn - message.turn + 1;
  if (age <= 3) {
    return LOG_MESSAGE_COLORS.bright;
  }
  if (age <= 6) {
    return LOG_MESSAGE_COLORS.dim;
  }
  return LOG_MESSAGE_COLORS.dimmest;
}
