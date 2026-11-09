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

export function addLogMessage(
  messages: LogMessage[],
  text: string,
  turn: number,
): LogMessage[] {
  console.log(text);
  return [...messages, { text, turn }];
}

export function getActiveLogMessages(
  messages: LogMessage[],
  currentTurn: number,
): LogMessage[] {
  return messages.filter(
    (message) =>
      currentTurn >= message.turn &&
      currentTurn - message.turn + 1 < MESSAGE_EXPIRATION_TURNS,
  );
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

export function getVisibleLogMessages(
  messages: LogMessage[],
  currentTurn: number,
  limit: number,
): LogMessage[] {
  return getActiveLogMessages(messages, currentTurn).slice(-limit).reverse();
}
