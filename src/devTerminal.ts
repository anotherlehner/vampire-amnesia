import {
  LOG_LINE_COUNT,
  VIEWPORT_HEIGHT,
  VIEWPORT_WIDTH,
} from "./constants";
import type { GameMapState } from "./model";
import type { GameDisplay } from "./renderer";
import type { GamePalette } from "./palette";

const DISPLAY_HEIGHT = VIEWPORT_HEIGHT + LOG_LINE_COUNT + 2;
export const DEV_TERMINAL_FONT_FAMILY =
  '"Liberation Mono", "Courier New", Consolas, monospace';
export const DEV_TERMINAL_FONT_SIZE = 14;
const FORBIDDEN_PATH_PARTS = new Set([
  "__proto__",
  "constructor",
  "prototype",
]);

export interface DevTerminalState {
  input: string;
  history: string[];
}

export type DevTerminalKeyResult = "render" | "close" | false;

export function createDevTerminal(): DevTerminalState {
  return {
    input: "",
    history: [],
  };
}

export function handleDevTerminalKey(
  terminal: DevTerminalState,
  key: string,
  state: GameMapState,
): DevTerminalKeyResult {
  if (key === "Escape") {
    return "close";
  }
  if (key === "Enter") {
    executeDevTerminalInput(terminal, state);
    return "render";
  }
  if (key === "Backspace") {
    terminal.input = terminal.input.slice(0, -1);
    return "render";
  }
  if (key.length === 1 && !["\n", "\r"].includes(key)) {
    terminal.input += key;
    return "render";
  }
  return false;
}

export function executeDevTerminalInput(
  terminal: DevTerminalState,
  state: GameMapState,
): void {
  const command = terminal.input.trim();
  if (!command) {
    terminal.input = "";
    return;
  }

  terminal.history.push(`> ${command}`);
  terminal.history.push(executeDevTerminalCommand(command, state));
  terminal.input = "";
}

export function executeDevTerminalCommand(
  command: string,
  state: GameMapState,
): string {
  try {
    const assignment = /^(\s*state(?:\.[A-Za-z_$][\w$]*)*)\s*=\s*(.*)$/.exec(
      command,
    );
    if (assignment) {
      const [, path, source] = assignment;
      const target = resolveDevTerminalPath(state, path.trim());
      if (!target.parent || !target.key) {
        throw new Error("state itself cannot be assigned");
      }
      const value = parseAssignmentValue(source);
      target.parent[target.key] = value;
      return formatTerminalValue(value);
    }

    const path = /^\s*state(?:\.[A-Za-z_$][\w$]*)*\s*$/.test(command)
      ? command.trim()
      : null;
    if (!path) {
      throw new Error("expected a state path or state.path = value");
    }
    return formatTerminalValue(resolveDevTerminalPath(state, path).value);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return `Error: ${message}`;
  }
}

export function formatTerminalValue(value: unknown): string {
  if (isCollection(value)) {
    if (Array.isArray(value)) {
      if (value.length === 0) {
        return "[]";
      }
      const entries = value.map(
        (entry, index) => `  ${index}: ${summarizeTerminalValue(entry)}`,
      );
      return `[\n${entries.join(",\n")}\n]`;
    }
    if (value instanceof Set) {
      return `Set(${value.size})`;
    }
    if (value instanceof Map) {
      return `Map(${value.size})`;
    }
    const entries = Object.keys(value).map(
      (key) =>
        `  ${formatTerminalKey(key)}: ${summarizeTerminalValue(
          value[key as keyof typeof value],
        )}`,
    );
    return entries.length === 0 ? "{}" : `{\n${entries.join(",\n")}\n}`;
  }
  return summarizeTerminalValue(value);
}

export function drawDevTerminal(
  display: GameDisplay,
  terminal: DevTerminalState,
  palette: GamePalette,
  width: number = VIEWPORT_WIDTH,
  height: number = DISPLAY_HEIGHT,
): void {
  const historyEndRow = height - 2;
  const inputRow = height - 1;
  for (let y = 0; y < height; y += 1) {
    drawTerminalRow(
      display,
      y,
      "",
      palette.screen.foreground,
      palette.screen.background,
      width,
    );
  }

  drawTerminalRow(
    display,
    0,
    "Developer Terminal (` or Escape to close)",
    palette.panel.foreground,
    palette.panel.background,
    width,
  );

  const historyLines = terminal.history.flatMap((entry) =>
    wrapTerminalText(entry, width),
  );
  const visibleLines = historyLines.slice(-(height - 2));
  visibleLines.forEach((line, index) => {
    drawTerminalRow(
      display,
      historyEndRow + 1 - visibleLines.length + index,
      line,
      palette.screen.foreground,
      palette.screen.background,
      width,
    );
  });

  const prompt = `> ${terminal.input}`;
  const availablePromptWidth = Math.max(0, width - 1);
  const visiblePrompt =
    prompt.length > availablePromptWidth
      ? prompt.slice(prompt.length - availablePromptWidth)
      : prompt;
  drawTerminalRow(
    display,
    inputRow,
    `${visiblePrompt}|`,
    palette.cursor.foreground,
    palette.cursor.background,
    width,
  );
}

interface ResolvedTerminalPath {
  value: unknown;
  parent?: Record<string, unknown>;
  key?: string;
}

function resolveDevTerminalPath(
  state: GameMapState,
  path: string,
): ResolvedTerminalPath {
  const parts = path.split(".");
  if (parts[0] !== "state") {
    throw new Error("paths must start with state");
  }

  let current: unknown = state;
  let parent: Record<string, unknown> | undefined;
  let key: string | undefined;
  for (const part of parts.slice(1)) {
    if (FORBIDDEN_PATH_PARTS.has(part)) {
      throw new Error(`path component "${part}" is not allowed`);
    }
    if (
      current === null ||
      (typeof current !== "object" && typeof current !== "function") ||
      !Object.prototype.hasOwnProperty.call(current, part)
    ) {
      throw new Error(`unknown state member "${part}"`);
    }
    parent = current as Record<string, unknown>;
    key = part;
    current = parent[key];
  }

  return { value: current, parent, key };
}

function parseAssignmentValue(source: string): unknown {
  if (!source.trim()) {
    throw new Error("assignment requires a JSON primitive value");
  }

  let value: unknown;
  try {
    value = JSON.parse(source);
  } catch {
    throw new Error("assignment value must be valid JSON");
  }
  if (Array.isArray(value) || (value !== null && typeof value === "object")) {
    throw new Error("assignment value must be a primitive");
  }
  return value;
}

function isCollection(
  value: unknown,
): value is Record<string, unknown> | unknown[] | Set<unknown> | Map<unknown, unknown> {
  return value !== null && typeof value === "object";
}

function summarizeTerminalValue(value: unknown): string {
  if (value === null) {
    return "null";
  }
  if (typeof value === "string") {
    return JSON.stringify(value);
  }
  if (typeof value === "bigint") {
    return `${value}n`;
  }
  if (
    typeof value === "number" ||
    typeof value === "boolean" ||
    typeof value === "undefined"
  ) {
    return String(value);
  }
  if (typeof value === "symbol") {
    return value.toString();
  }
  if (typeof value === "function") {
    return `[Function${value.name ? `: ${value.name}` : ""}]`;
  }
  if (Array.isArray(value)) {
    return `Array(${value.length})`;
  }
  if (value instanceof Set) {
    return `Set(${value.size})`;
  }
  if (value instanceof Map) {
    return `Map(${value.size})`;
  }
  return Object.keys(value).length === 0 ? "{}" : "{...}";
}

function formatTerminalKey(key: string): string {
  return /^[A-Za-z_$][\w$]*$/.test(key) ? key : JSON.stringify(key);
}

function wrapTerminalText(text: string, width: number): string[] {
  const wrapped: string[] = [];
  for (const line of text.split("\n")) {
    if (line.length === 0) {
      wrapped.push("");
      continue;
    }
    for (let offset = 0; offset < line.length; offset += width) {
      wrapped.push(line.slice(offset, offset + width));
    }
  }
  return wrapped;
}

function drawTerminalRow(
  display: GameDisplay,
  y: number,
  text: string,
  foreground: string,
  background: string,
  width: number,
): void {
  for (let x = 0; x < width; x += 1) {
    display.draw(x, y, text[x] ?? " ", foreground, background);
  }
}
