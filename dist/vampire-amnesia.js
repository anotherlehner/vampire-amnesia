"use strict";
(() => {
  // src/constants.ts
  var MAP_WIDTH = 100;
  var MAP_HEIGHT = 100;
  var VIEWPORT_WIDTH = 60;
  var VIEWPORT_HEIGHT = 35;
  var DEVELOPER_MODE = true;
  var FLOOR = 0;
  var WALL = 1;
  var LOW_GRASS = 2;
  var TALL_GRASS = 3;
  var SHRUB = 4;
  var TREE = 5;
  var CAVE_ENTRANCE = 6;
  var STAIRS_UP = 7;
  var STAIRS_DOWN = 8;
  var ROCK = 9;
  var CELLULAR_CREATURES_PER_TYPE = 10;
  var PLAYER_ATTACK_DAMAGE = 5;
  var DEFAULT_CAVE_ENTRANCE_COUNT = 20;
  var PLAYER_START_LEVEL = 1;
  var PLAYER_START_HEALTH = 20;
  var PLAYER_HEALTH_PER_LEVEL = 5;
  var BASE_EXPERIENCE_THRESHOLD = 10;
  var EXPERIENCE_PER_SUCCESSFUL_SKILL = 5;
  var SKILL_SUCCESS_THRESHOLD = 5;
  var PLAYER_SKILL_NAME = "player-skill";
  var GAME_START_TIME_SECONDS = 20 * 60 * 60;
  var SECONDS_PER_DAY = 24 * 60 * 60;
  var DAY_START_HOUR = 6;
  var NIGHT_START_HOUR = 18;
  var PALETTE_TRANSITION_SECONDS = 30 * 60;
  var SUN_WARNING_SECONDS_BEFORE_TRANSITION = 10 * 60;
  var ACTION_TIME_SECONDS = {
    move: 5 * 60,
    combat: 10,
    pickup: 10,
    wait: 5 * 60,
    mapTransition: 5 * 60,
    useInventoryItem: 10
  };
  function createControlMap(entries) {
    return new Map(entries);
  }
  function createContextControlMap(entries) {
    return new Map(entries);
  }
  var KEYBOARD_CONTROLS = createContextControlMap([
    ["welcome", createControlMap([["any", "start"]])],
    [
      "gameplay",
      createControlMap([
        ["ArrowUp", "up"],
        ["ArrowDown", "down"],
        ["ArrowLeft", "left"],
        ["ArrowRight", "right"],
        [".", "wait"],
        [">", "enter"],
        ["<", "ascend"],
        ["h", "help"],
        ["l", "look"],
        ["i", "inventory"]
      ])
    ],
    ["help", createControlMap([["Escape", "close"]])],
    [
      "look",
      createControlMap([
        ["ArrowUp", "up"],
        ["ArrowDown", "down"],
        ["ArrowLeft", "left"],
        ["ArrowRight", "right"],
        ["Escape", "close"]
      ])
    ],
    [
      "inventory",
      createControlMap([
        ["ArrowUp", "inventory-previous"],
        ["ArrowDown", "inventory-next"],
        ["Enter", "confirm"],
        ["Escape", "close"]
      ])
    ],
    ["terminal", createControlMap([])],
    [
      "game-over",
      createControlMap([
        ["Enter", "restart"],
        ["r", "restart"]
      ])
    ]
  ]);
  var GAMEPAD_CONTROLS = createContextControlMap([
    ["welcome", createControlMap([["any-button", "start"]])],
    [
      "gameplay",
      createControlMap([
        ["button:12", "up"],
        ["button:13", "down"],
        ["button:14", "left"],
        ["button:15", "right"],
        ["axis:0:-1", "left"],
        ["axis:0:1", "right"],
        ["axis:1:-1", "up"],
        ["axis:1:1", "down"],
        ["button:5", "wait"],
        ["button:7", "contextual"],
        ["button:9", "help"],
        ["button:2", "look"],
        ["button:3", "inventory"]
      ])
    ],
    ["help", createControlMap([["button:1", "close"]])],
    [
      "look",
      createControlMap([
        ["button:12", "up"],
        ["button:13", "down"],
        ["button:14", "left"],
        ["button:15", "right"],
        ["axis:0:-1", "left"],
        ["axis:0:1", "right"],
        ["axis:1:-1", "up"],
        ["axis:1:1", "down"],
        ["button:1", "close"]
      ])
    ],
    [
      "inventory",
      createControlMap([
        ["button:12", "inventory-previous"],
        ["button:13", "inventory-next"],
        ["axis:1:-1", "inventory-previous"],
        ["axis:1:1", "inventory-next"],
        ["button:0", "confirm"],
        ["button:1", "close"]
      ])
    ],
    ["terminal", createControlMap([])],
    ["game-over", createControlMap([["button:0", "restart"]])]
  ]);
  var GAMEPAD_AXIS_DEADZONE = 0.45;
  var GAMEPAD_REPEAT_DELAY_MS = 350;
  var GAMEPAD_REPEAT_INTERVAL_MS = 140;
  var CREATURE_TYPES = [
    {
      glyph: "m",
      name: "Monkey",
      baseHealth: 15,
      damage: 4,
      aiType: "monkey",
      skillName: "monkey-skill"
    },
    {
      glyph: "A",
      name: "Ape",
      baseHealth: 30,
      damage: 6,
      aiType: "ape",
      skillName: "ape-skill"
    },
    {
      glyph: "G",
      name: "Gargoyle",
      baseHealth: 10,
      damage: 6,
      aiType: "gargoyle",
      skillName: "gargoyle-skill"
    },
    {
      glyph: "t",
      name: "Tortoise",
      baseHealth: 30,
      damage: 1,
      aiType: "tortoise",
      skillName: "tortoise-skill"
    }
  ];

  // src/devTerminal.ts
  var DISPLAY_HEIGHT = VIEWPORT_HEIGHT + 6;
  var DEV_TERMINAL_FONT_FAMILY = '"Liberation Mono", "Courier New", Consolas, monospace';
  var DEV_TERMINAL_FONT_SIZE = 14;
  var FORBIDDEN_PATH_PARTS = /* @__PURE__ */ new Set([
    "__proto__",
    "constructor",
    "prototype"
  ]);
  function createDevTerminal() {
    return {
      input: "",
      history: []
    };
  }
  function handleDevTerminalKey(terminal, key, state) {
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
  function executeDevTerminalInput(terminal, state) {
    const command = terminal.input.trim();
    if (!command) {
      terminal.input = "";
      return;
    }
    terminal.history.push(`> ${command}`);
    terminal.history.push(executeDevTerminalCommand(command, state));
    terminal.input = "";
  }
  function executeDevTerminalCommand(command, state) {
    try {
      const assignment = /^(\s*state(?:\.[A-Za-z_$][\w$]*)*)\s*=\s*(.*)$/.exec(
        command
      );
      if (assignment) {
        const [, path2, source] = assignment;
        const target = resolveDevTerminalPath(state, path2.trim());
        if (!target.parent || !target.key) {
          throw new Error("state itself cannot be assigned");
        }
        const value = parseAssignmentValue(source);
        target.parent[target.key] = value;
        return formatTerminalValue(value);
      }
      const path = /^\s*state(?:\.[A-Za-z_$][\w$]*)*\s*$/.test(command) ? command.trim() : null;
      if (!path) {
        throw new Error("expected a state path or state.path = value");
      }
      return formatTerminalValue(resolveDevTerminalPath(state, path).value);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      return `Error: ${message}`;
    }
  }
  function formatTerminalValue(value) {
    if (isCollection(value)) {
      if (Array.isArray(value)) {
        if (value.length === 0) {
          return "[]";
        }
        const entries2 = value.map(
          (entry, index) => `  ${index}: ${summarizeTerminalValue(entry)}`
        );
        return `[
${entries2.join(",\n")}
]`;
      }
      if (value instanceof Set) {
        return `Set(${value.size})`;
      }
      if (value instanceof Map) {
        return `Map(${value.size})`;
      }
      const entries = Object.keys(value).map(
        (key) => `  ${formatTerminalKey(key)}: ${summarizeTerminalValue(
          value[key]
        )}`
      );
      return entries.length === 0 ? "{}" : `{
${entries.join(",\n")}
}`;
    }
    return summarizeTerminalValue(value);
  }
  function drawDevTerminal(display, terminal, palette, width = VIEWPORT_WIDTH, height = DISPLAY_HEIGHT) {
    const historyEndRow = height - 2;
    const inputRow = height - 1;
    for (let y = 0; y < height; y += 1) {
      drawTerminalRow(
        display,
        y,
        "",
        palette.screen.foreground,
        palette.screen.background,
        width
      );
    }
    drawTerminalRow(
      display,
      0,
      "Developer Terminal (` or Escape to close)",
      palette.panel.foreground,
      palette.panel.background,
      width
    );
    const historyLines = terminal.history.flatMap(
      (entry) => wrapTerminalText(entry, width)
    );
    const visibleLines = historyLines.slice(-(height - 2));
    visibleLines.forEach((line, index) => {
      drawTerminalRow(
        display,
        historyEndRow + 1 - visibleLines.length + index,
        line,
        palette.screen.foreground,
        palette.screen.background,
        width
      );
    });
    const prompt = `> ${terminal.input}`;
    const availablePromptWidth = Math.max(0, width - 1);
    const visiblePrompt = prompt.length > availablePromptWidth ? prompt.slice(prompt.length - availablePromptWidth) : prompt;
    drawTerminalRow(
      display,
      inputRow,
      `${visiblePrompt}|`,
      palette.cursor.foreground,
      palette.cursor.background,
      width
    );
  }
  function resolveDevTerminalPath(state, path) {
    const parts = path.split(".");
    if (parts[0] !== "state") {
      throw new Error("paths must start with state");
    }
    let current = state;
    let parent;
    let key;
    for (const part of parts.slice(1)) {
      if (FORBIDDEN_PATH_PARTS.has(part)) {
        throw new Error(`path component "${part}" is not allowed`);
      }
      if (current === null || typeof current !== "object" && typeof current !== "function" || !Object.prototype.hasOwnProperty.call(current, part)) {
        throw new Error(`unknown state member "${part}"`);
      }
      parent = current;
      key = part;
      current = parent[key];
    }
    return { value: current, parent, key };
  }
  function parseAssignmentValue(source) {
    if (!source.trim()) {
      throw new Error("assignment requires a JSON primitive value");
    }
    let value;
    try {
      value = JSON.parse(source);
    } catch {
      throw new Error("assignment value must be valid JSON");
    }
    if (Array.isArray(value) || value !== null && typeof value === "object") {
      throw new Error("assignment value must be a primitive");
    }
    return value;
  }
  function isCollection(value) {
    return value !== null && typeof value === "object";
  }
  function summarizeTerminalValue(value) {
    if (value === null) {
      return "null";
    }
    if (typeof value === "string") {
      return JSON.stringify(value);
    }
    if (typeof value === "bigint") {
      return `${value}n`;
    }
    if (typeof value === "number" || typeof value === "boolean" || typeof value === "undefined") {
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
  function formatTerminalKey(key) {
    return /^[A-Za-z_$][\w$]*$/.test(key) ? key : JSON.stringify(key);
  }
  function wrapTerminalText(text, width) {
    const wrapped = [];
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
  function drawTerminalRow(display, y, text, foreground, background, width) {
    for (let x = 0; x < width; x += 1) {
      display.draw(x, y, text[x] ?? " ", foreground, background);
    }
  }

  // src/creatureAi.ts
  var STRATEGIES = {
    ape: chooseApeIntent,
    monkey: chooseMonkeyIntent,
    gargoyle: chooseGargoyleIntent,
    tortoise: chooseTortoiseIntent
  };
  var DIRECTIONS = [
    { x: 0, y: -1 },
    { x: 0, y: 1 },
    { x: -1, y: 0 },
    { x: 1, y: 0 }
  ];
  var APE_HOME_RADIUS = 5;
  var MONKEY_HOME_RADIUS = 10;
  var GARGOYLE_ALERT_RADIUS = 10;
  var APE_WAIT_CHANCE = 0.75;
  var TORTOISE_WAIT_CHANCE = 0.9;
  var MONKEY_TREE_PREFERENCE = 0.8;
  var AGGRESSIVE_MOVEMENT = {
    ape: "ground",
    monkey: "tree",
    gargoyle: "flying",
    tortoise: "ground"
  };
  function chooseCreatureIntent(context) {
    if (context.creature.ai.provoked) {
      return chooseAggressiveIntent(context);
    }
    return STRATEGIES[context.creature.ai.type](context);
  }
  function chooseAggressiveIntent(context) {
    if (context.creature.ai.type === "monkey") {
      return moveTowardCandidates(context, getMonkeyTreeMoves(context));
    }
    return moveTowardPlayer(
      context,
      AGGRESSIVE_MOVEMENT[context.creature.ai.type]
    );
  }
  function chooseApeIntent(context) {
    if (context.random() < APE_WAIT_CHANCE) {
      return { type: "wait" };
    }
    const { creature, player } = context;
    const playerInTerritory = chebyshevDistance(
      player.x,
      player.y,
      creature.ai.originX,
      creature.ai.originY
    ) <= APE_HOME_RADIUS;
    if (creature.ai.hostile && playerInTerritory) {
      return moveTowardPlayer(context, "ground", APE_HOME_RADIUS);
    }
    return chooseRandomMove(context, "ground", APE_HOME_RADIUS);
  }
  function chooseMonkeyIntent(context) {
    const { player } = context;
    const allowGround = context.nearbyPlayer;
    let candidates = getMonkeyTreeMoves(context, MONKEY_HOME_RADIUS);
    if (allowGround && context.random() >= MONKEY_TREE_PREFERENCE) {
      candidates = getMoves(context, "ground", MONKEY_HOME_RADIUS);
    } else {
      if (candidates.length === 0 && allowGround) {
        candidates = getMoves(context, "ground", MONKEY_HOME_RADIUS);
      }
    }
    return chooseCandidate(context, candidates);
  }
  function chooseTortoiseIntent(context) {
    if (context.random() < TORTOISE_WAIT_CHANCE) {
      return { type: "wait" };
    }
    return chooseRandomMove(context, "ground");
  }
  function chooseGargoyleIntent(context) {
    const distanceToPlayer = chebyshevDistance(
      context.creature.x,
      context.creature.y,
      context.player.x,
      context.player.y
    );
    if (distanceToPlayer <= GARGOYLE_ALERT_RADIUS) {
      return moveTowardPlayer(context, "flying");
    }
    return chooseRandomMove(context, "flying");
  }
  function moveTowardPlayer(context, movement, homeRadius) {
    const { creature, player } = context;
    if (chebyshevDistance(creature.x, creature.y, player.x, player.y) <= 1) {
      return { type: "attack" };
    }
    const currentDistance = manhattanDistance(
      creature.x,
      creature.y,
      player.x,
      player.y
    );
    const candidates = getMoves(context, movement, homeRadius).filter(
      ({ x, y }) => manhattanDistance(x, y, player.x, player.y) < currentDistance
    );
    return moveTowardCandidates(context, candidates);
  }
  function moveTowardCandidates(context, candidates) {
    const { creature, player } = context;
    if (chebyshevDistance(creature.x, creature.y, player.x, player.y) <= 1) {
      return { type: "attack" };
    }
    const currentDistance = manhattanDistance(
      creature.x,
      creature.y,
      player.x,
      player.y
    );
    return chooseCandidate(
      context,
      candidates.filter(
        ({ x, y }) => manhattanDistance(x, y, player.x, player.y) < currentDistance
      )
    );
  }
  function getMonkeyTreeMoves(context, homeRadius) {
    const { creature } = context;
    if (context.isTree(creature.x, creature.y) && !isAdjacentToGround(context, creature.x, creature.y)) {
      return [];
    }
    return getMoves(context, "tree", homeRadius).filter(
      ({ x, y }) => context.isTree(x, y) && isAdjacentToGround(context, x, y)
    );
  }
  function isAdjacentToGround(context, x, y) {
    return DIRECTIONS.some(
      ({ x: dx, y: dy }) => context.isGround(x + dx, y + dy)
    );
  }
  function chooseRandomMove(context, movement, homeRadius) {
    return chooseCandidate(context, getMoves(context, movement, homeRadius));
  }
  function getMoves(context, movement, homeRadius) {
    const { creature } = context;
    return DIRECTIONS.map(({ x, y }) => ({ x: creature.x + x, y: creature.y + y })).filter(({ x, y }) => {
      if (!context.canMoveTo(x, y, movement)) {
        return false;
      }
      return homeRadius === void 0 || chebyshevDistance(x, y, creature.ai.originX, creature.ai.originY) <= homeRadius;
    });
  }
  function chooseCandidate(context, candidates) {
    if (candidates.length === 0) {
      return { type: "wait" };
    }
    const destination = candidates[Math.floor(context.random() * candidates.length)];
    return { type: "move", ...destination };
  }
  function chebyshevDistance(firstX, firstY, secondX, secondY) {
    return Math.max(Math.abs(firstX - secondX), Math.abs(firstY - secondY));
  }
  function manhattanDistance(firstX, firstY, secondX, secondY) {
    return Math.abs(firstX - secondX) + Math.abs(firstY - secondY);
  }

  // src/dice.ts
  function rollDie(sides, random = Math.random) {
    if (!Number.isInteger(sides) || sides <= 0) {
      throw new RangeError("Die sides must be a positive integer.");
    }
    const value = random();
    if (!Number.isFinite(value) || value < 0 || value >= 1) {
      throw new RangeError("Random source must return a number from 0 up to 1.");
    }
    return Math.floor(value * sides) + 1;
  }
  var rollD20 = (random = Math.random) => rollDie(20, random);

  // src/factory.ts
  function createPlayer(map) {
    return {
      x: Math.floor(map.width / 2),
      y: Math.floor(map.height / 2),
      glyph: "@",
      health: PLAYER_START_HEALTH,
      maxHealth: PLAYER_START_HEALTH,
      level: PLAYER_START_LEVEL,
      experience: 0,
      skills: [{ name: PLAYER_SKILL_NAME }]
    };
  }
  function createMushroom(x, y) {
    return {
      type: "mushroom",
      name: "mushroom",
      glyph: "%",
      x,
      y
    };
  }
  function createHealthPotion(x, y) {
    return {
      type: "health-potion",
      name: "health potion",
      glyph: "!",
      x,
      y
    };
  }
  function createCreatures(map, player, creaturesPerType, random = Math.random) {
    if (!Number.isInteger(creaturesPerType) || creaturesPerType < 0) {
      throw new RangeError("Creature count must be a non-negative integer.");
    }
    if (creaturesPerType === 0) {
      return [];
    }
    const occupiedCells = /* @__PURE__ */ new Set([positionKey(player.x, player.y)]);
    const openCells = [];
    for (let x = 1; x < map.width - 1; x += 1) {
      for (let y = 1; y < map.height - 1; y += 1) {
        const cell = map.cells[x][y];
        if (cell !== WALL && cell !== TREE && cell !== ROCK && cell !== CAVE_ENTRANCE && cell !== STAIRS_UP && cell !== STAIRS_DOWN && !occupiedCells.has(positionKey(x, y))) {
          openCells.push({ x, y });
        }
      }
    }
    const requiredCells = CREATURE_TYPES.length * creaturesPerType;
    if (openCells.length < requiredCells) {
      throw new RangeError("Not enough open map cells to place all creatures.");
    }
    shuffleCells(openCells, random);
    const creatures = [];
    let cellIndex = 0;
    for (const type of CREATURE_TYPES) {
      for (let count = 0; count < creaturesPerType; count += 1) {
        let position = openCells[cellIndex];
        while (position !== void 0 && occupiedCells.has(positionKey(position.x, position.y))) {
          cellIndex += 1;
          position = openCells[cellIndex];
        }
        if (position === void 0) {
          throw new RangeError("Not enough open map cells to place all creatures.");
        }
        cellIndex += 1;
        const { x, y } = position;
        occupiedCells.add(positionKey(x, y));
        const { aiType, baseHealth, skillName, ...creature } = type;
        const level = Math.max(
          1,
          player.level + Math.floor(random() * 3) - 1
        );
        const maxHealth = baseHealth * level;
        creatures.push({
          ...creature,
          x,
          y,
          level,
          health: maxHealth,
          maxHealth,
          skills: [{ name: skillName }],
          ai: {
            type: aiType,
            originX: x,
            originY: y,
            hostile: aiType === "ape" && random() < 0.5,
            provoked: false
          }
        });
      }
    }
    return creatures;
  }
  function positionKey(x, y) {
    return `${x},${y}`;
  }
  function shuffleCells(cells, random) {
    for (let index = cells.length - 1; index > 0; index -= 1) {
      const swapIndex = Math.floor(random() * (index + 1));
      [cells[index], cells[swapIndex]] = [cells[swapIndex], cells[index]];
    }
  }

  // node_modules/rot-js/lib/rng.js
  var FRAC = 23283064365386963e-26;
  var RNG = class _RNG {
    constructor() {
      this._seed = 0;
      this._s0 = 0;
      this._s1 = 0;
      this._s2 = 0;
      this._c = 0;
    }
    getSeed() {
      return this._seed;
    }
    /**
     * Seed the number generator
     */
    setSeed(seed) {
      seed = seed < 1 ? 1 / seed : seed;
      this._seed = seed;
      this._s0 = (seed >>> 0) * FRAC;
      seed = seed * 69069 + 1 >>> 0;
      this._s1 = seed * FRAC;
      seed = seed * 69069 + 1 >>> 0;
      this._s2 = seed * FRAC;
      this._c = 1;
      return this;
    }
    /**
     * @returns Pseudorandom value [0,1), uniformly distributed
     */
    getUniform() {
      let t = 2091639 * this._s0 + this._c * FRAC;
      this._s0 = this._s1;
      this._s1 = this._s2;
      this._c = t | 0;
      this._s2 = t - this._c;
      return this._s2;
    }
    /**
     * @param lowerBound The lower end of the range to return a value from, inclusive
     * @param upperBound The upper end of the range to return a value from, inclusive
     * @returns Pseudorandom value [lowerBound, upperBound], using ROT.RNG.getUniform() to distribute the value
     */
    getUniformInt(lowerBound, upperBound) {
      let max = Math.max(lowerBound, upperBound);
      let min = Math.min(lowerBound, upperBound);
      return Math.floor(this.getUniform() * (max - min + 1)) + min;
    }
    /**
     * @param mean Mean value
     * @param stddev Standard deviation. ~95% of the absolute values will be lower than 2*stddev.
     * @returns A normally distributed pseudorandom value
     */
    getNormal(mean = 0, stddev = 1) {
      let u, v, r;
      do {
        u = 2 * this.getUniform() - 1;
        v = 2 * this.getUniform() - 1;
        r = u * u + v * v;
      } while (r > 1 || r == 0);
      let gauss = u * Math.sqrt(-2 * Math.log(r) / r);
      return mean + gauss * stddev;
    }
    /**
     * @returns Pseudorandom value [1,100] inclusive, uniformly distributed
     */
    getPercentage() {
      return 1 + Math.floor(this.getUniform() * 100);
    }
    /**
     * @returns Randomly picked item, null when length=0
     */
    getItem(array) {
      if (!array.length) {
        return null;
      }
      return array[Math.floor(this.getUniform() * array.length)];
    }
    /**
     * @returns New array with randomized items
     */
    shuffle(array) {
      let result = [];
      let clone = array.slice();
      while (clone.length) {
        let index = clone.indexOf(this.getItem(clone));
        result.push(clone.splice(index, 1)[0]);
      }
      return result;
    }
    /**
     * @param data key=whatever, value=weight (relative probability)
     * @returns whatever
     */
    getWeightedValue(data) {
      let total = 0;
      for (let id2 in data) {
        total += data[id2];
      }
      let random = this.getUniform() * total;
      let id, part = 0;
      for (id in data) {
        part += data[id];
        if (random < part) {
          return id;
        }
      }
      return id;
    }
    /**
     * Get RNG state. Useful for storing the state and re-setting it via setState.
     * @returns Internal state
     */
    getState() {
      return [this._s0, this._s1, this._s2, this._c];
    }
    /**
     * Set a previously retrieved state.
     */
    setState(state) {
      this._s0 = state[0];
      this._s1 = state[1];
      this._s2 = state[2];
      this._c = state[3];
      return this;
    }
    /**
     * Returns a cloned RNG
     */
    clone() {
      let clone = new _RNG();
      return clone.setState(this.getState());
    }
  };
  var rng_default = new RNG().setSeed(Date.now());

  // node_modules/rot-js/lib/display/backend.js
  var Backend = class {
    getContainer() {
      return null;
    }
    setOptions(options) {
      this._options = options;
    }
  };

  // node_modules/rot-js/lib/display/canvas.js
  var Canvas = class extends Backend {
    constructor() {
      super();
      this._ctx = document.createElement("canvas").getContext("2d");
    }
    schedule(cb) {
      requestAnimationFrame(cb);
    }
    getContainer() {
      return this._ctx.canvas;
    }
    setOptions(opts) {
      super.setOptions(opts);
      const style = opts.fontStyle ? `${opts.fontStyle} ` : ``;
      const font = `${style} ${opts.fontSize}px ${opts.fontFamily}`;
      this._ctx.font = font;
      this._updateSize();
      this._ctx.font = font;
      this._ctx.textAlign = "center";
      this._ctx.textBaseline = "middle";
    }
    clear() {
      const oldComposite = this._ctx.globalCompositeOperation;
      this._ctx.globalCompositeOperation = "copy";
      this._ctx.fillStyle = this._options.bg;
      this._ctx.fillRect(0, 0, this._ctx.canvas.width, this._ctx.canvas.height);
      this._ctx.globalCompositeOperation = oldComposite;
    }
    eventToPosition(x, y) {
      let canvas = this._ctx.canvas;
      let rect = canvas.getBoundingClientRect();
      x -= rect.left;
      y -= rect.top;
      x *= canvas.width / rect.width;
      y *= canvas.height / rect.height;
      if (x < 0 || y < 0 || x >= canvas.width || y >= canvas.height) {
        return [-1, -1];
      }
      return this._normalizedEventToPosition(x, y);
    }
  };

  // node_modules/rot-js/lib/util.js
  function mod(x, n) {
    return (x % n + n) % n;
  }
  function capitalize(string) {
    return string.charAt(0).toUpperCase() + string.substring(1);
  }
  function format(template, ...args) {
    let map = format.map;
    let replacer = function(match, group1, group2, index) {
      if (template.charAt(index - 1) == "%") {
        return match.substring(1);
      }
      if (!args.length) {
        return match;
      }
      let obj = args[0];
      let group = group1 || group2;
      let parts = group.split(",");
      let name = parts.shift() || "";
      let method = map[name.toLowerCase()];
      if (!method) {
        return match;
      }
      obj = args.shift();
      let replaced = obj[method].apply(obj, parts);
      let first = name.charAt(0);
      if (first != first.toLowerCase()) {
        replaced = capitalize(replaced);
      }
      return replaced;
    };
    return template.replace(/%(?:([a-z]+)|(?:{([^}]+)}))/gi, replacer);
  }
  format.map = {
    "s": "toString"
  };

  // node_modules/rot-js/lib/display/hex.js
  var Hex = class extends Canvas {
    constructor() {
      super();
      this._spacingX = 0;
      this._spacingY = 0;
      this._hexSize = 0;
    }
    draw(data, clearBefore) {
      let [x, y, ch, fg, bg] = data;
      let px = [
        (x + 1) * this._spacingX,
        y * this._spacingY + this._hexSize
      ];
      if (this._options.transpose) {
        px.reverse();
      }
      if (clearBefore) {
        this._ctx.fillStyle = bg;
        this._fill(px[0], px[1]);
      }
      if (!ch) {
        return;
      }
      this._ctx.fillStyle = fg;
      let chars = [].concat(ch);
      for (let i = 0; i < chars.length; i++) {
        this._ctx.fillText(chars[i], px[0], Math.ceil(px[1]));
      }
    }
    computeSize(availWidth, availHeight) {
      if (this._options.transpose) {
        availWidth += availHeight;
        availHeight = availWidth - availHeight;
        availWidth -= availHeight;
      }
      let width = Math.floor(availWidth / this._spacingX) - 1;
      let height = Math.floor((availHeight - 2 * this._hexSize) / this._spacingY + 1);
      return [width, height];
    }
    computeFontSize(availWidth, availHeight) {
      if (this._options.transpose) {
        availWidth += availHeight;
        availHeight = availWidth - availHeight;
        availWidth -= availHeight;
      }
      let hexSizeWidth = 2 * availWidth / ((this._options.width + 1) * Math.sqrt(3)) - 1;
      let hexSizeHeight = availHeight / (2 + 1.5 * (this._options.height - 1));
      let hexSize = Math.min(hexSizeWidth, hexSizeHeight);
      let oldFont = this._ctx.font;
      this._ctx.font = "100px " + this._options.fontFamily;
      let width = Math.ceil(this._ctx.measureText("W").width);
      this._ctx.font = oldFont;
      let ratio = width / 100;
      hexSize = Math.floor(hexSize) + 1;
      let fontSize = 2 * hexSize / (this._options.spacing * (1 + ratio / Math.sqrt(3)));
      return Math.ceil(fontSize) - 1;
    }
    _normalizedEventToPosition(x, y) {
      let nodeSize;
      if (this._options.transpose) {
        x += y;
        y = x - y;
        x -= y;
        nodeSize = this._ctx.canvas.width;
      } else {
        nodeSize = this._ctx.canvas.height;
      }
      let size = nodeSize / this._options.height;
      y = Math.floor(y / size);
      if (mod(y, 2)) {
        x -= this._spacingX;
        x = 1 + 2 * Math.floor(x / (2 * this._spacingX));
      } else {
        x = 2 * Math.floor(x / (2 * this._spacingX));
      }
      return [x, y];
    }
    /**
     * Arguments are pixel values. If "transposed" mode is enabled, then these two are already swapped.
     */
    _fill(cx, cy) {
      let a = this._hexSize;
      let b = this._options.border;
      const ctx = this._ctx;
      ctx.beginPath();
      if (this._options.transpose) {
        ctx.moveTo(cx - a + b, cy);
        ctx.lineTo(cx - a / 2 + b, cy + this._spacingX - b);
        ctx.lineTo(cx + a / 2 - b, cy + this._spacingX - b);
        ctx.lineTo(cx + a - b, cy);
        ctx.lineTo(cx + a / 2 - b, cy - this._spacingX + b);
        ctx.lineTo(cx - a / 2 + b, cy - this._spacingX + b);
        ctx.lineTo(cx - a + b, cy);
      } else {
        ctx.moveTo(cx, cy - a + b);
        ctx.lineTo(cx + this._spacingX - b, cy - a / 2 + b);
        ctx.lineTo(cx + this._spacingX - b, cy + a / 2 - b);
        ctx.lineTo(cx, cy + a - b);
        ctx.lineTo(cx - this._spacingX + b, cy + a / 2 - b);
        ctx.lineTo(cx - this._spacingX + b, cy - a / 2 + b);
        ctx.lineTo(cx, cy - a + b);
      }
      ctx.fill();
    }
    _updateSize() {
      const opts = this._options;
      const charWidth = Math.ceil(this._ctx.measureText("W").width);
      this._hexSize = Math.floor(opts.spacing * (opts.fontSize + charWidth / Math.sqrt(3)) / 2);
      this._spacingX = this._hexSize * Math.sqrt(3) / 2;
      this._spacingY = this._hexSize * 1.5;
      let xprop;
      let yprop;
      if (opts.transpose) {
        xprop = "height";
        yprop = "width";
      } else {
        xprop = "width";
        yprop = "height";
      }
      this._ctx.canvas[xprop] = Math.ceil((opts.width + 1) * this._spacingX);
      this._ctx.canvas[yprop] = Math.ceil((opts.height - 1) * this._spacingY + 2 * this._hexSize);
    }
  };

  // node_modules/rot-js/lib/display/rect.js
  var Rect = class _Rect extends Canvas {
    constructor() {
      super();
      this._spacingX = 0;
      this._spacingY = 0;
      this._canvasCache = {};
    }
    setOptions(options) {
      super.setOptions(options);
      this._canvasCache = {};
    }
    draw(data, clearBefore) {
      if (_Rect.cache) {
        this._drawWithCache(data);
      } else {
        this._drawNoCache(data, clearBefore);
      }
    }
    _drawWithCache(data) {
      let [x, y, ch, fg, bg] = data;
      let hash = "" + ch + fg + bg;
      let canvas;
      if (hash in this._canvasCache) {
        canvas = this._canvasCache[hash];
      } else {
        let b = this._options.border;
        canvas = document.createElement("canvas");
        let ctx = canvas.getContext("2d");
        canvas.width = this._spacingX;
        canvas.height = this._spacingY;
        ctx.fillStyle = bg;
        ctx.fillRect(b, b, canvas.width - b, canvas.height - b);
        if (ch) {
          ctx.fillStyle = fg;
          ctx.font = this._ctx.font;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          let chars = [].concat(ch);
          for (let i = 0; i < chars.length; i++) {
            ctx.fillText(chars[i], this._spacingX / 2, Math.ceil(this._spacingY / 2));
          }
        }
        this._canvasCache[hash] = canvas;
      }
      this._ctx.drawImage(canvas, x * this._spacingX, y * this._spacingY);
    }
    _drawNoCache(data, clearBefore) {
      let [x, y, ch, fg, bg] = data;
      if (clearBefore) {
        let b = this._options.border;
        this._ctx.fillStyle = bg;
        this._ctx.fillRect(x * this._spacingX + b, y * this._spacingY + b, this._spacingX - b, this._spacingY - b);
      }
      if (!ch) {
        return;
      }
      this._ctx.fillStyle = fg;
      let chars = [].concat(ch);
      for (let i = 0; i < chars.length; i++) {
        this._ctx.fillText(chars[i], (x + 0.5) * this._spacingX, Math.ceil((y + 0.5) * this._spacingY));
      }
    }
    computeSize(availWidth, availHeight) {
      let width = Math.floor(availWidth / this._spacingX);
      let height = Math.floor(availHeight / this._spacingY);
      return [width, height];
    }
    computeFontSize(availWidth, availHeight) {
      let boxWidth = Math.floor(availWidth / this._options.width);
      let boxHeight = Math.floor(availHeight / this._options.height);
      let oldFont = this._ctx.font;
      this._ctx.font = "100px " + this._options.fontFamily;
      let width = Math.ceil(this._ctx.measureText("W").width);
      this._ctx.font = oldFont;
      let ratio = width / 100;
      let widthFraction = ratio * boxHeight / boxWidth;
      if (widthFraction > 1) {
        boxHeight = Math.floor(boxHeight / widthFraction);
      }
      return Math.floor(boxHeight / this._options.spacing);
    }
    _normalizedEventToPosition(x, y) {
      return [Math.floor(x / this._spacingX), Math.floor(y / this._spacingY)];
    }
    _updateSize() {
      const opts = this._options;
      const charWidth = Math.ceil(this._ctx.measureText("W").width);
      this._spacingX = Math.ceil(opts.spacing * charWidth);
      this._spacingY = Math.ceil(opts.spacing * opts.fontSize);
      if (opts.forceSquareRatio) {
        this._spacingX = this._spacingY = Math.max(this._spacingX, this._spacingY);
      }
      this._ctx.canvas.width = opts.width * this._spacingX;
      this._ctx.canvas.height = opts.height * this._spacingY;
    }
  };
  Rect.cache = false;

  // node_modules/rot-js/lib/display/tile.js
  var Tile = class extends Canvas {
    constructor() {
      super();
      this._colorCanvas = document.createElement("canvas");
    }
    draw(data, clearBefore) {
      let [x, y, ch, fg, bg] = data;
      let tileWidth = this._options.tileWidth;
      let tileHeight = this._options.tileHeight;
      if (clearBefore) {
        if (this._options.tileColorize) {
          this._ctx.clearRect(x * tileWidth, y * tileHeight, tileWidth, tileHeight);
        } else {
          this._ctx.fillStyle = bg;
          this._ctx.fillRect(x * tileWidth, y * tileHeight, tileWidth, tileHeight);
        }
      }
      if (!ch) {
        return;
      }
      let chars = [].concat(ch);
      let fgs = [].concat(fg);
      let bgs = [].concat(bg);
      for (let i = 0; i < chars.length; i++) {
        let tile = this._options.tileMap[chars[i]];
        if (!tile) {
          throw new Error(`Char "${chars[i]}" not found in tileMap`);
        }
        if (this._options.tileColorize) {
          let canvas = this._colorCanvas;
          let context = canvas.getContext("2d");
          context.globalCompositeOperation = "source-over";
          context.clearRect(0, 0, tileWidth, tileHeight);
          let fg2 = fgs[i];
          let bg2 = bgs[i];
          context.drawImage(this._options.tileSet, tile[0], tile[1], tileWidth, tileHeight, 0, 0, tileWidth, tileHeight);
          if (fg2 != "transparent") {
            context.fillStyle = fg2;
            context.globalCompositeOperation = "source-atop";
            context.fillRect(0, 0, tileWidth, tileHeight);
          }
          if (bg2 != "transparent") {
            context.fillStyle = bg2;
            context.globalCompositeOperation = "destination-over";
            context.fillRect(0, 0, tileWidth, tileHeight);
          }
          this._ctx.drawImage(canvas, x * tileWidth, y * tileHeight, tileWidth, tileHeight);
        } else {
          this._ctx.drawImage(this._options.tileSet, tile[0], tile[1], tileWidth, tileHeight, x * tileWidth, y * tileHeight, tileWidth, tileHeight);
        }
      }
    }
    computeSize(availWidth, availHeight) {
      let width = Math.floor(availWidth / this._options.tileWidth);
      let height = Math.floor(availHeight / this._options.tileHeight);
      return [width, height];
    }
    computeFontSize() {
      throw new Error("Tile backend does not understand font size");
    }
    _normalizedEventToPosition(x, y) {
      return [Math.floor(x / this._options.tileWidth), Math.floor(y / this._options.tileHeight)];
    }
    _updateSize() {
      const opts = this._options;
      this._ctx.canvas.width = opts.width * opts.tileWidth;
      this._ctx.canvas.height = opts.height * opts.tileHeight;
      this._colorCanvas.width = opts.tileWidth;
      this._colorCanvas.height = opts.tileHeight;
    }
  };

  // node_modules/rot-js/lib/color.js
  function fromString(str) {
    let cached, r;
    if (str in CACHE) {
      cached = CACHE[str];
    } else {
      if (str.charAt(0) == "#") {
        let matched = str.match(/[0-9a-f]/gi) || [];
        let values = matched.map((x) => parseInt(x, 16));
        if (values.length == 3) {
          cached = values.map((x) => x * 17);
        } else {
          for (let i = 0; i < 3; i++) {
            values[i + 1] += 16 * values[i];
            values.splice(i, 1);
          }
          cached = values;
        }
      } else if (r = str.match(/rgb\(([0-9, ]+)\)/i)) {
        cached = r[1].split(/\s*,\s*/).map((x) => parseInt(x));
      } else {
        cached = [0, 0, 0];
      }
      CACHE[str] = cached;
    }
    return cached.slice();
  }
  var CACHE = {
    "black": [0, 0, 0],
    "navy": [0, 0, 128],
    "darkblue": [0, 0, 139],
    "mediumblue": [0, 0, 205],
    "blue": [0, 0, 255],
    "darkgreen": [0, 100, 0],
    "green": [0, 128, 0],
    "teal": [0, 128, 128],
    "darkcyan": [0, 139, 139],
    "deepskyblue": [0, 191, 255],
    "darkturquoise": [0, 206, 209],
    "mediumspringgreen": [0, 250, 154],
    "lime": [0, 255, 0],
    "springgreen": [0, 255, 127],
    "aqua": [0, 255, 255],
    "cyan": [0, 255, 255],
    "midnightblue": [25, 25, 112],
    "dodgerblue": [30, 144, 255],
    "forestgreen": [34, 139, 34],
    "seagreen": [46, 139, 87],
    "darkslategray": [47, 79, 79],
    "darkslategrey": [47, 79, 79],
    "limegreen": [50, 205, 50],
    "mediumseagreen": [60, 179, 113],
    "turquoise": [64, 224, 208],
    "royalblue": [65, 105, 225],
    "steelblue": [70, 130, 180],
    "darkslateblue": [72, 61, 139],
    "mediumturquoise": [72, 209, 204],
    "indigo": [75, 0, 130],
    "darkolivegreen": [85, 107, 47],
    "cadetblue": [95, 158, 160],
    "cornflowerblue": [100, 149, 237],
    "mediumaquamarine": [102, 205, 170],
    "dimgray": [105, 105, 105],
    "dimgrey": [105, 105, 105],
    "slateblue": [106, 90, 205],
    "olivedrab": [107, 142, 35],
    "slategray": [112, 128, 144],
    "slategrey": [112, 128, 144],
    "lightslategray": [119, 136, 153],
    "lightslategrey": [119, 136, 153],
    "mediumslateblue": [123, 104, 238],
    "lawngreen": [124, 252, 0],
    "chartreuse": [127, 255, 0],
    "aquamarine": [127, 255, 212],
    "maroon": [128, 0, 0],
    "purple": [128, 0, 128],
    "olive": [128, 128, 0],
    "gray": [128, 128, 128],
    "grey": [128, 128, 128],
    "skyblue": [135, 206, 235],
    "lightskyblue": [135, 206, 250],
    "blueviolet": [138, 43, 226],
    "darkred": [139, 0, 0],
    "darkmagenta": [139, 0, 139],
    "saddlebrown": [139, 69, 19],
    "darkseagreen": [143, 188, 143],
    "lightgreen": [144, 238, 144],
    "mediumpurple": [147, 112, 216],
    "darkviolet": [148, 0, 211],
    "palegreen": [152, 251, 152],
    "darkorchid": [153, 50, 204],
    "yellowgreen": [154, 205, 50],
    "sienna": [160, 82, 45],
    "brown": [165, 42, 42],
    "darkgray": [169, 169, 169],
    "darkgrey": [169, 169, 169],
    "lightblue": [173, 216, 230],
    "greenyellow": [173, 255, 47],
    "paleturquoise": [175, 238, 238],
    "lightsteelblue": [176, 196, 222],
    "powderblue": [176, 224, 230],
    "firebrick": [178, 34, 34],
    "darkgoldenrod": [184, 134, 11],
    "mediumorchid": [186, 85, 211],
    "rosybrown": [188, 143, 143],
    "darkkhaki": [189, 183, 107],
    "silver": [192, 192, 192],
    "mediumvioletred": [199, 21, 133],
    "indianred": [205, 92, 92],
    "peru": [205, 133, 63],
    "chocolate": [210, 105, 30],
    "tan": [210, 180, 140],
    "lightgray": [211, 211, 211],
    "lightgrey": [211, 211, 211],
    "palevioletred": [216, 112, 147],
    "thistle": [216, 191, 216],
    "orchid": [218, 112, 214],
    "goldenrod": [218, 165, 32],
    "crimson": [220, 20, 60],
    "gainsboro": [220, 220, 220],
    "plum": [221, 160, 221],
    "burlywood": [222, 184, 135],
    "lightcyan": [224, 255, 255],
    "lavender": [230, 230, 250],
    "darksalmon": [233, 150, 122],
    "violet": [238, 130, 238],
    "palegoldenrod": [238, 232, 170],
    "lightcoral": [240, 128, 128],
    "khaki": [240, 230, 140],
    "aliceblue": [240, 248, 255],
    "honeydew": [240, 255, 240],
    "azure": [240, 255, 255],
    "sandybrown": [244, 164, 96],
    "wheat": [245, 222, 179],
    "beige": [245, 245, 220],
    "whitesmoke": [245, 245, 245],
    "mintcream": [245, 255, 250],
    "ghostwhite": [248, 248, 255],
    "salmon": [250, 128, 114],
    "antiquewhite": [250, 235, 215],
    "linen": [250, 240, 230],
    "lightgoldenrodyellow": [250, 250, 210],
    "oldlace": [253, 245, 230],
    "red": [255, 0, 0],
    "fuchsia": [255, 0, 255],
    "magenta": [255, 0, 255],
    "deeppink": [255, 20, 147],
    "orangered": [255, 69, 0],
    "tomato": [255, 99, 71],
    "hotpink": [255, 105, 180],
    "coral": [255, 127, 80],
    "darkorange": [255, 140, 0],
    "lightsalmon": [255, 160, 122],
    "orange": [255, 165, 0],
    "lightpink": [255, 182, 193],
    "pink": [255, 192, 203],
    "gold": [255, 215, 0],
    "peachpuff": [255, 218, 185],
    "navajowhite": [255, 222, 173],
    "moccasin": [255, 228, 181],
    "bisque": [255, 228, 196],
    "mistyrose": [255, 228, 225],
    "blanchedalmond": [255, 235, 205],
    "papayawhip": [255, 239, 213],
    "lavenderblush": [255, 240, 245],
    "seashell": [255, 245, 238],
    "cornsilk": [255, 248, 220],
    "lemonchiffon": [255, 250, 205],
    "floralwhite": [255, 250, 240],
    "snow": [255, 250, 250],
    "yellow": [255, 255, 0],
    "lightyellow": [255, 255, 224],
    "ivory": [255, 255, 240],
    "white": [255, 255, 255]
  };

  // node_modules/rot-js/lib/display/tile-gl.js
  var TileGL = class extends Backend {
    constructor() {
      super();
      this._uniforms = {};
      try {
        this._gl = this._initWebGL();
      } catch (e) {
        if (typeof e === "string") {
          alert(e);
        } else if (e instanceof Error) {
          alert(e.message);
        }
      }
    }
    static isSupported() {
      return !!document.createElement("canvas").getContext("webgl2", { preserveDrawingBuffer: true });
    }
    schedule(cb) {
      requestAnimationFrame(cb);
    }
    getContainer() {
      return this._gl.canvas;
    }
    setOptions(opts) {
      super.setOptions(opts);
      this._updateSize();
      let tileSet = this._options.tileSet;
      if (tileSet && "complete" in tileSet && !tileSet.complete) {
        tileSet.addEventListener("load", () => this._updateTexture(tileSet));
      } else {
        this._updateTexture(tileSet);
      }
    }
    draw(data, clearBefore) {
      const gl = this._gl;
      const opts = this._options;
      let [x, y, ch, fg, bg] = data;
      let scissorY = gl.canvas.height - (y + 1) * opts.tileHeight;
      gl.scissor(x * opts.tileWidth, scissorY, opts.tileWidth, opts.tileHeight);
      if (clearBefore) {
        if (opts.tileColorize) {
          gl.clearColor(0, 0, 0, 0);
        } else {
          gl.clearColor(...parseColor(bg));
        }
        gl.clear(gl.COLOR_BUFFER_BIT);
      }
      if (!ch) {
        return;
      }
      let chars = [].concat(ch);
      let bgs = [].concat(bg);
      let fgs = [].concat(fg);
      gl.uniform2fv(this._uniforms["targetPosRel"], [x, y]);
      for (let i = 0; i < chars.length; i++) {
        let tile = this._options.tileMap[chars[i]];
        if (!tile) {
          throw new Error(`Char "${chars[i]}" not found in tileMap`);
        }
        gl.uniform1f(this._uniforms["colorize"], opts.tileColorize ? 1 : 0);
        gl.uniform2fv(this._uniforms["tilesetPosAbs"], tile);
        if (opts.tileColorize) {
          gl.uniform4fv(this._uniforms["tint"], parseColor(fgs[i]));
          gl.uniform4fv(this._uniforms["bg"], parseColor(bgs[i]));
        }
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
    }
    clear() {
      const gl = this._gl;
      gl.clearColor(...parseColor(this._options.bg));
      gl.scissor(0, 0, gl.canvas.width, gl.canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT);
    }
    computeSize(availWidth, availHeight) {
      let width = Math.floor(availWidth / this._options.tileWidth);
      let height = Math.floor(availHeight / this._options.tileHeight);
      return [width, height];
    }
    computeFontSize() {
      throw new Error("Tile backend does not understand font size");
    }
    eventToPosition(x, y) {
      let canvas = this._gl.canvas;
      let rect = canvas.getBoundingClientRect();
      x -= rect.left;
      y -= rect.top;
      x *= canvas.width / rect.width;
      y *= canvas.height / rect.height;
      if (x < 0 || y < 0 || x >= canvas.width || y >= canvas.height) {
        return [-1, -1];
      }
      return this._normalizedEventToPosition(x, y);
    }
    _initWebGL() {
      let gl = document.createElement("canvas").getContext("webgl2", { preserveDrawingBuffer: true });
      window.gl = gl;
      let program = createProgram(gl, VS, FS);
      gl.useProgram(program);
      createQuad(gl);
      UNIFORMS.forEach((name) => this._uniforms[name] = gl.getUniformLocation(program, name));
      this._program = program;
      gl.enable(gl.BLEND);
      gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.enable(gl.SCISSOR_TEST);
      return gl;
    }
    _normalizedEventToPosition(x, y) {
      return [Math.floor(x / this._options.tileWidth), Math.floor(y / this._options.tileHeight)];
    }
    _updateSize() {
      const gl = this._gl;
      const opts = this._options;
      const canvasSize = [opts.width * opts.tileWidth, opts.height * opts.tileHeight];
      gl.canvas.width = canvasSize[0];
      gl.canvas.height = canvasSize[1];
      gl.viewport(0, 0, canvasSize[0], canvasSize[1]);
      gl.uniform2fv(this._uniforms["tileSize"], [opts.tileWidth, opts.tileHeight]);
      gl.uniform2fv(this._uniforms["targetSize"], canvasSize);
    }
    _updateTexture(tileSet) {
      createTexture(this._gl, tileSet);
    }
  };
  var UNIFORMS = ["targetPosRel", "tilesetPosAbs", "tileSize", "targetSize", "colorize", "bg", "tint"];
  var VS = `
#version 300 es

in vec2 tilePosRel;
out vec2 tilesetPosPx;

uniform vec2 tilesetPosAbs;
uniform vec2 tileSize;
uniform vec2 targetSize;
uniform vec2 targetPosRel;

void main() {
	vec2 targetPosPx = (targetPosRel + tilePosRel) * tileSize;
	vec2 targetPosNdc = ((targetPosPx / targetSize)-0.5)*2.0;
	targetPosNdc.y *= -1.0;

	gl_Position = vec4(targetPosNdc, 0.0, 1.0);
	tilesetPosPx = tilesetPosAbs + tilePosRel * tileSize;
}`.trim();
  var FS = `
#version 300 es
precision highp float;

in vec2 tilesetPosPx;
out vec4 fragColor;
uniform sampler2D image;
uniform bool colorize;
uniform vec4 bg;
uniform vec4 tint;

void main() {
	fragColor = vec4(0, 0, 0, 1);

	vec4 texel = texelFetch(image, ivec2(tilesetPosPx), 0);

	if (colorize) {
		texel.rgb = tint.a * tint.rgb + (1.0-tint.a) * texel.rgb;
		fragColor.rgb = texel.a*texel.rgb + (1.0-texel.a)*bg.rgb;
		fragColor.a = texel.a + (1.0-texel.a)*bg.a;
	} else {
		fragColor = texel;
	}
}`.trim();
  function createProgram(gl, vss, fss) {
    const vs = gl.createShader(gl.VERTEX_SHADER);
    gl.shaderSource(vs, vss);
    gl.compileShader(vs);
    if (!gl.getShaderParameter(vs, gl.COMPILE_STATUS)) {
      throw new Error(gl.getShaderInfoLog(vs) || "");
    }
    const fs = gl.createShader(gl.FRAGMENT_SHADER);
    gl.shaderSource(fs, fss);
    gl.compileShader(fs);
    if (!gl.getShaderParameter(fs, gl.COMPILE_STATUS)) {
      throw new Error(gl.getShaderInfoLog(fs) || "");
    }
    const p = gl.createProgram();
    gl.attachShader(p, vs);
    gl.attachShader(p, fs);
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      throw new Error(gl.getProgramInfoLog(p) || "");
    }
    return p;
  }
  function createQuad(gl) {
    const pos = new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, pos, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  }
  function createTexture(gl, data) {
    let t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 0);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, data);
    return t;
  }
  var colorCache = {};
  function parseColor(color) {
    if (!(color in colorCache)) {
      let parsed;
      if (color == "transparent") {
        parsed = [0, 0, 0, 0];
      } else if (color.indexOf("rgba") > -1) {
        parsed = (color.match(/[\d.]+/g) || []).map(Number);
        for (let i = 0; i < 3; i++) {
          parsed[i] = parsed[i] / 255;
        }
      } else {
        parsed = fromString(color).map(($) => $ / 255);
        parsed.push(1);
      }
      colorCache[color] = parsed;
    }
    return colorCache[color];
  }

  // node_modules/rot-js/lib/display/term.js
  function clearToAnsi(bg) {
    return `\x1B[0;48;5;${termcolor(bg)}m\x1B[2J`;
  }
  function colorToAnsi(fg, bg) {
    return `\x1B[0;38;5;${termcolor(fg)};48;5;${termcolor(bg)}m`;
  }
  function positionToAnsi(x, y) {
    return `\x1B[${y + 1};${x + 1}H`;
  }
  function termcolor(color) {
    const SRC_COLORS = 256;
    const DST_COLORS = 6;
    const COLOR_RATIO = DST_COLORS / SRC_COLORS;
    let rgb = fromString(color);
    let r = Math.floor(rgb[0] * COLOR_RATIO);
    let g = Math.floor(rgb[1] * COLOR_RATIO);
    let b = Math.floor(rgb[2] * COLOR_RATIO);
    return r * 36 + g * 6 + b * 1 + 16;
  }
  var Term = class extends Backend {
    constructor() {
      super();
      this._offset = [0, 0];
      this._cursor = [-1, -1];
      this._lastColor = "";
    }
    schedule(cb) {
      setTimeout(cb, 1e3 / 60);
    }
    setOptions(options) {
      super.setOptions(options);
      let size = [options.width, options.height];
      let avail = this.computeSize();
      this._offset = avail.map((val, index) => Math.floor((val - size[index]) / 2));
    }
    clear() {
      process.stdout.write(clearToAnsi(this._options.bg));
    }
    draw(data, clearBefore) {
      let [x, y, ch, fg, bg] = data;
      let dx = this._offset[0] + x;
      let dy = this._offset[1] + y;
      let size = this.computeSize();
      if (dx < 0 || dx >= size[0]) {
        return;
      }
      if (dy < 0 || dy >= size[1]) {
        return;
      }
      if (dx !== this._cursor[0] || dy !== this._cursor[1]) {
        process.stdout.write(positionToAnsi(dx, dy));
        this._cursor[0] = dx;
        this._cursor[1] = dy;
      }
      if (clearBefore) {
        if (!ch) {
          ch = " ";
        }
      }
      if (!ch) {
        return;
      }
      let newColor = colorToAnsi(fg, bg);
      if (newColor !== this._lastColor) {
        process.stdout.write(newColor);
        this._lastColor = newColor;
      }
      if (ch != "	") {
        let chars = [].concat(ch);
        process.stdout.write(chars[0]);
      }
      this._cursor[0]++;
      if (this._cursor[0] >= size[0]) {
        this._cursor[0] = 0;
        this._cursor[1]++;
      }
    }
    computeFontSize() {
      throw new Error("Terminal backend has no notion of font size");
    }
    eventToPosition(x, y) {
      return [x, y];
    }
    computeSize() {
      return [process.stdout.columns, process.stdout.rows];
    }
  };

  // node_modules/rot-js/lib/text.js
  var RE_COLORS = /%([bc]){([^}]*)}/g;
  var TYPE_TEXT = 0;
  var TYPE_NEWLINE = 1;
  var TYPE_FG = 2;
  var TYPE_BG = 3;
  function tokenize(str, maxWidth) {
    let result = [];
    let offset = 0;
    str.replace(RE_COLORS, function(match, type, name, index) {
      let part2 = str.substring(offset, index);
      if (part2.length) {
        result.push({
          type: TYPE_TEXT,
          value: part2
        });
      }
      result.push({
        type: type == "c" ? TYPE_FG : TYPE_BG,
        value: name.trim()
      });
      offset = index + match.length;
      return "";
    });
    let part = str.substring(offset);
    if (part.length) {
      result.push({
        type: TYPE_TEXT,
        value: part
      });
    }
    return breakLines(result, maxWidth);
  }
  function breakLines(tokens, maxWidth) {
    if (!maxWidth) {
      maxWidth = Infinity;
    }
    let i = 0;
    let lineLength = 0;
    let lastTokenWithSpace = -1;
    while (i < tokens.length) {
      let token = tokens[i];
      if (token.type == TYPE_NEWLINE) {
        lineLength = 0;
        lastTokenWithSpace = -1;
      }
      if (token.type != TYPE_TEXT) {
        i++;
        continue;
      }
      while (lineLength == 0 && token.value.charAt(0) == " ") {
        token.value = token.value.substring(1);
      }
      let index = token.value.indexOf("\n");
      if (index != -1) {
        token.value = breakInsideToken(tokens, i, index, true);
        let arr = token.value.split("");
        while (arr.length && arr[arr.length - 1] == " ") {
          arr.pop();
        }
        token.value = arr.join("");
      }
      if (!token.value.length) {
        tokens.splice(i, 1);
        continue;
      }
      if (lineLength + token.value.length > maxWidth) {
        let index2 = -1;
        while (1) {
          let nextIndex = token.value.indexOf(" ", index2 + 1);
          if (nextIndex == -1) {
            break;
          }
          if (lineLength + nextIndex > maxWidth) {
            break;
          }
          index2 = nextIndex;
        }
        if (index2 != -1) {
          token.value = breakInsideToken(tokens, i, index2, true);
        } else if (lastTokenWithSpace != -1) {
          let token2 = tokens[lastTokenWithSpace];
          let breakIndex = token2.value.lastIndexOf(" ");
          token2.value = breakInsideToken(tokens, lastTokenWithSpace, breakIndex, true);
          i = lastTokenWithSpace;
        } else {
          token.value = breakInsideToken(tokens, i, maxWidth - lineLength, false);
        }
      } else {
        lineLength += token.value.length;
        if (token.value.indexOf(" ") != -1) {
          lastTokenWithSpace = i;
        }
      }
      i++;
    }
    tokens.push({ type: TYPE_NEWLINE });
    let lastTextToken = null;
    for (let i2 = 0; i2 < tokens.length; i2++) {
      let token = tokens[i2];
      switch (token.type) {
        case TYPE_TEXT:
          lastTextToken = token;
          break;
        case TYPE_NEWLINE:
          if (lastTextToken) {
            let arr = lastTextToken.value.split("");
            while (arr.length && arr[arr.length - 1] == " ") {
              arr.pop();
            }
            lastTextToken.value = arr.join("");
          }
          lastTextToken = null;
          break;
      }
    }
    tokens.pop();
    return tokens;
  }
  function breakInsideToken(tokens, tokenIndex, breakIndex, removeBreakChar) {
    let newBreakToken = {
      type: TYPE_NEWLINE
    };
    let newTextToken = {
      type: TYPE_TEXT,
      value: tokens[tokenIndex].value.substring(breakIndex + (removeBreakChar ? 1 : 0))
    };
    tokens.splice(tokenIndex + 1, 0, newBreakToken, newTextToken);
    return tokens[tokenIndex].value.substring(0, breakIndex);
  }

  // node_modules/rot-js/lib/constants.js
  var DEFAULT_WIDTH = 80;
  var DEFAULT_HEIGHT = 25;
  var DIRS = {
    4: [[0, -1], [1, 0], [0, 1], [-1, 0]],
    8: [[0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1]],
    6: [[-1, -1], [1, -1], [2, 0], [1, 1], [-1, 1], [-2, 0]]
  };

  // node_modules/rot-js/lib/display/display.js
  var BACKENDS = {
    "hex": Hex,
    "rect": Rect,
    "tile": Tile,
    "tile-gl": TileGL,
    "term": Term
  };
  var DEFAULT_OPTIONS = {
    width: DEFAULT_WIDTH,
    height: DEFAULT_HEIGHT,
    transpose: false,
    layout: "rect",
    fontSize: 15,
    spacing: 1,
    border: 0,
    forceSquareRatio: false,
    fontFamily: "monospace",
    fontStyle: "",
    fg: "#ccc",
    bg: "#000",
    tileWidth: 32,
    tileHeight: 32,
    tileMap: {},
    tileSet: null,
    tileColorize: false
  };
  var Display = class {
    constructor(options = {}) {
      this._data = {};
      this._dirty = false;
      this._options = {};
      options = Object.assign({}, DEFAULT_OPTIONS, options);
      this.setOptions(options);
      this.DEBUG = this.DEBUG.bind(this);
      this._tick = this._tick.bind(this);
      this._backend.schedule(this._tick);
    }
    /**
     * Debug helper, ideal as a map generator callback. Always bound to this.
     * @param {int} x
     * @param {int} y
     * @param {int} what
     */
    DEBUG(x, y, what) {
      let colors = [this._options.bg, this._options.fg];
      this.draw(x, y, null, null, colors[what % colors.length]);
    }
    /**
     * Clear the whole display (cover it with background color)
     */
    clear() {
      this._data = {};
      this._dirty = true;
    }
    /**
     * @see ROT.Display
     */
    setOptions(options) {
      Object.assign(this._options, options);
      if (options.width || options.height || options.fontSize || options.fontFamily || options.spacing || options.layout) {
        if (options.layout) {
          let ctor = BACKENDS[options.layout];
          this._backend = new ctor();
        }
        this._backend.setOptions(this._options);
        this._dirty = true;
      }
      return this;
    }
    /**
     * Returns currently set options
     */
    getOptions() {
      return this._options;
    }
    /**
     * Returns the DOM node of this display
     */
    getContainer() {
      return this._backend.getContainer();
    }
    /**
     * Compute the maximum width/height to fit into a set of given constraints
     * @param {int} availWidth Maximum allowed pixel width
     * @param {int} availHeight Maximum allowed pixel height
     * @returns {int[2]} cellWidth,cellHeight
     */
    computeSize(availWidth, availHeight) {
      return this._backend.computeSize(availWidth, availHeight);
    }
    /**
     * Compute the maximum font size to fit into a set of given constraints
     * @param {int} availWidth Maximum allowed pixel width
     * @param {int} availHeight Maximum allowed pixel height
     * @returns {int} fontSize
     */
    computeFontSize(availWidth, availHeight) {
      return this._backend.computeFontSize(availWidth, availHeight);
    }
    computeTileSize(availWidth, availHeight) {
      let width = Math.floor(availWidth / this._options.width);
      let height = Math.floor(availHeight / this._options.height);
      return [width, height];
    }
    /**
     * Convert a DOM event (mouse or touch) to map coordinates. Uses first touch for multi-touch.
     * @param {Event} e event
     * @returns {int[2]} -1 for values outside of the canvas
     */
    eventToPosition(e) {
      let x, y;
      if ("touches" in e) {
        x = e.touches[0].clientX;
        y = e.touches[0].clientY;
      } else {
        x = e.clientX;
        y = e.clientY;
      }
      return this._backend.eventToPosition(x, y);
    }
    /**
     * @param {int} x
     * @param {int} y
     * @param {string || string[]} ch One or more chars (will be overlapping themselves)
     * @param {string} [fg] foreground color
     * @param {string} [bg] background color
     */
    draw(x, y, ch, fg, bg) {
      if (!fg) {
        fg = this._options.fg;
      }
      if (!bg) {
        bg = this._options.bg;
      }
      let key = `${x},${y}`;
      this._data[key] = [x, y, ch, fg, bg];
      if (this._dirty === true) {
        return;
      }
      if (!this._dirty) {
        this._dirty = {};
      }
      this._dirty[key] = true;
    }
    /**
     * @param {int} x
     * @param {int} y
     * @param {string || string[]} ch One or more chars (will be overlapping themselves)
     * @param {string || null} [fg] foreground color
     * @param {string || null} [bg] background color
     */
    drawOver(x, y, ch, fg, bg) {
      const key = `${x},${y}`;
      const existing = this._data[key];
      if (existing) {
        existing[2] = ch || existing[2];
        existing[3] = fg || existing[3];
        existing[4] = bg || existing[4];
      } else {
        this.draw(x, y, ch, fg, bg);
      }
    }
    /**
     * Draws a text at given position. Optionally wraps at a maximum length. Currently does not work with hex layout.
     * @param {int} x
     * @param {int} y
     * @param {string} text May contain color/background format specifiers, %c{name}/%b{name}, both optional. %c{}/%b{} resets to default.
     * @param {int} [maxWidth] wrap at what width?
     * @returns {int} lines drawn
     */
    drawText(x, y, text, maxWidth) {
      let fg = null;
      let bg = null;
      let cx = x;
      let cy = y;
      let lines = 1;
      if (!maxWidth) {
        maxWidth = this._options.width - x;
      }
      let tokens = tokenize(text, maxWidth);
      while (tokens.length) {
        let token = tokens.shift();
        switch (token.type) {
          case TYPE_TEXT:
            let isSpace = false, isPrevSpace = false, isFullWidth = false, isPrevFullWidth = false;
            for (let i = 0; i < token.value.length; i++) {
              let cc = token.value.charCodeAt(i);
              let c = token.value.charAt(i);
              if (this._options.layout === "term") {
                let cch = cc >> 8;
                let isCJK = cch === 17 || cch >= 46 && cch <= 159 || cch >= 172 && cch <= 215 || cc >= 43360 && cc <= 43391;
                if (isCJK) {
                  this.draw(cx + 0, cy, c, fg, bg);
                  this.draw(cx + 1, cy, "	", fg, bg);
                  cx += 2;
                  continue;
                }
              }
              isFullWidth = cc > 65280 && cc < 65377 || cc > 65500 && cc < 65512 || cc > 65518;
              isSpace = c.charCodeAt(0) == 32 || c.charCodeAt(0) == 12288;
              if (isPrevFullWidth && !isFullWidth && !isSpace) {
                cx++;
              }
              if (isFullWidth && !isPrevSpace) {
                cx++;
              }
              this.draw(cx++, cy, c, fg, bg);
              isPrevSpace = isSpace;
              isPrevFullWidth = isFullWidth;
            }
            break;
          case TYPE_FG:
            fg = token.value || null;
            break;
          case TYPE_BG:
            bg = token.value || null;
            break;
          case TYPE_NEWLINE:
            cx = x;
            cy++;
            lines++;
            break;
        }
      }
      return lines;
    }
    /**
     * Timer tick: update dirty parts
     */
    _tick() {
      this._backend.schedule(this._tick);
      if (!this._dirty) {
        return;
      }
      if (this._dirty === true) {
        this._backend.clear();
        for (let id in this._data) {
          this._draw(id, false);
        }
      } else {
        for (let key in this._dirty) {
          this._draw(key, true);
        }
      }
      this._dirty = false;
    }
    /**
     * @param {string} key What to draw
     * @param {bool} clearBefore Is it necessary to clean before?
     */
    _draw(key, clearBefore) {
      let data = this._data[key];
      if (data[4] != this._options.bg) {
        clearBefore = true;
      }
      this._backend.draw(data, clearBefore);
    }
  };
  Display.Rect = Rect;
  Display.Hex = Hex;
  Display.Tile = Tile;
  Display.TileGL = TileGL;
  Display.Term = Term;

  // node_modules/rot-js/lib/fov/fov.js
  var FOV = class {
    /**
     * @class Abstract FOV algorithm
     * @param {function} lightPassesCallback Does the light pass through x,y?
     * @param {object} [options]
     * @param {int} [options.topology=8] 4/6/8
     */
    constructor(lightPassesCallback, options = {}) {
      this._lightPasses = lightPassesCallback;
      this._options = Object.assign({ topology: 8 }, options);
    }
    /**
     * Return all neighbors in a concentric ring
     * @param {int} cx center-x
     * @param {int} cy center-y
     * @param {int} r range
     */
    _getCircle(cx, cy, r) {
      let result = [];
      let dirs, countFactor, startOffset;
      switch (this._options.topology) {
        case 4:
          countFactor = 1;
          startOffset = [0, 1];
          dirs = [
            DIRS[8][7],
            DIRS[8][1],
            DIRS[8][3],
            DIRS[8][5]
          ];
          break;
        case 6:
          dirs = DIRS[6];
          countFactor = 1;
          startOffset = [-1, 1];
          break;
        case 8:
          dirs = DIRS[4];
          countFactor = 2;
          startOffset = [-1, 1];
          break;
        default:
          throw new Error("Incorrect topology for FOV computation");
          break;
      }
      let x = cx + startOffset[0] * r;
      let y = cy + startOffset[1] * r;
      for (let i = 0; i < dirs.length; i++) {
        for (let j = 0; j < r * countFactor; j++) {
          result.push([x, y]);
          x += dirs[i][0];
          y += dirs[i][1];
        }
      }
      return result;
    }
  };

  // node_modules/rot-js/lib/fov/discrete-shadowcasting.js
  var DiscreteShadowcasting = class extends FOV {
    compute(x, y, R, callback) {
      callback(x, y, 0, 1);
      if (!this._lightPasses(x, y)) {
        return;
      }
      let DATA = [];
      let A, B, cx, cy, blocks;
      for (let r = 1; r <= R; r++) {
        let neighbors = this._getCircle(x, y, r);
        let angle = 360 / neighbors.length;
        for (let i = 0; i < neighbors.length; i++) {
          cx = neighbors[i][0];
          cy = neighbors[i][1];
          A = angle * (i - 0.5);
          B = A + angle;
          blocks = !this._lightPasses(cx, cy);
          if (this._visibleCoords(Math.floor(A), Math.ceil(B), blocks, DATA)) {
            callback(cx, cy, r, 1);
          }
          if (DATA.length == 2 && DATA[0] == 0 && DATA[1] == 360) {
            return;
          }
        }
      }
    }
    /**
     * @param {int} A start angle
     * @param {int} B end angle
     * @param {bool} blocks Does current cell block visibility?
     * @param {int[][]} DATA shadowed angle pairs
     */
    _visibleCoords(A, B, blocks, DATA) {
      if (A < 0) {
        let v1 = this._visibleCoords(0, B, blocks, DATA);
        let v2 = this._visibleCoords(360 + A, 360, blocks, DATA);
        return v1 || v2;
      }
      let index = 0;
      while (index < DATA.length && DATA[index] < A) {
        index++;
      }
      if (index == DATA.length) {
        if (blocks) {
          DATA.push(A, B);
        }
        return true;
      }
      let count = 0;
      if (index % 2) {
        while (index < DATA.length && DATA[index] < B) {
          index++;
          count++;
        }
        if (count == 0) {
          return false;
        }
        if (blocks) {
          if (count % 2) {
            DATA.splice(index - count, count, B);
          } else {
            DATA.splice(index - count, count);
          }
        }
        return true;
      } else {
        while (index < DATA.length && DATA[index] < B) {
          index++;
          count++;
        }
        if (A == DATA[index - count] && count == 1) {
          return false;
        }
        if (blocks) {
          if (count % 2) {
            DATA.splice(index - count, count, A);
          } else {
            DATA.splice(index - count, count, A, B);
          }
        }
        return true;
      }
    }
  };

  // node_modules/rot-js/lib/fov/precise-shadowcasting.js
  var PreciseShadowcasting = class extends FOV {
    compute(x, y, R, callback) {
      callback(x, y, 0, 1);
      if (!this._lightPasses(x, y)) {
        return;
      }
      let SHADOWS = [];
      let cx, cy, blocks, A1, A2, visibility;
      for (let r = 1; r <= R; r++) {
        let neighbors = this._getCircle(x, y, r);
        let neighborCount = neighbors.length;
        for (let i = 0; i < neighborCount; i++) {
          cx = neighbors[i][0];
          cy = neighbors[i][1];
          A1 = [i ? 2 * i - 1 : 2 * neighborCount - 1, 2 * neighborCount];
          A2 = [2 * i + 1, 2 * neighborCount];
          blocks = !this._lightPasses(cx, cy);
          visibility = this._checkVisibility(A1, A2, blocks, SHADOWS);
          if (visibility) {
            callback(cx, cy, r, visibility);
          }
          if (SHADOWS.length == 2 && SHADOWS[0][0] == 0 && SHADOWS[1][0] == SHADOWS[1][1]) {
            return;
          }
        }
      }
    }
    /**
     * @param {int[2]} A1 arc start
     * @param {int[2]} A2 arc end
     * @param {bool} blocks Does current arc block visibility?
     * @param {int[][]} SHADOWS list of active shadows
     */
    _checkVisibility(A1, A2, blocks, SHADOWS) {
      if (A1[0] > A2[0]) {
        let v1 = this._checkVisibility(A1, [A1[1], A1[1]], blocks, SHADOWS);
        let v2 = this._checkVisibility([0, 1], A2, blocks, SHADOWS);
        return (v1 + v2) / 2;
      }
      let index1 = 0, edge1 = false;
      while (index1 < SHADOWS.length) {
        let old = SHADOWS[index1];
        let diff = old[0] * A1[1] - A1[0] * old[1];
        if (diff >= 0) {
          if (diff == 0 && !(index1 % 2)) {
            edge1 = true;
          }
          break;
        }
        index1++;
      }
      let index2 = SHADOWS.length, edge2 = false;
      while (index2--) {
        let old = SHADOWS[index2];
        let diff = A2[0] * old[1] - old[0] * A2[1];
        if (diff >= 0) {
          if (diff == 0 && index2 % 2) {
            edge2 = true;
          }
          break;
        }
      }
      let visible = true;
      if (index1 == index2 && (edge1 || edge2)) {
        visible = false;
      } else if (edge1 && edge2 && index1 + 1 == index2 && index2 % 2) {
        visible = false;
      } else if (index1 > index2 && index1 % 2) {
        visible = false;
      }
      if (!visible) {
        return 0;
      }
      let visibleLength;
      let remove = index2 - index1 + 1;
      if (remove % 2) {
        if (index1 % 2) {
          let P = SHADOWS[index1];
          visibleLength = (A2[0] * P[1] - P[0] * A2[1]) / (P[1] * A2[1]);
          if (blocks) {
            SHADOWS.splice(index1, remove, A2);
          }
        } else {
          let P = SHADOWS[index2];
          visibleLength = (P[0] * A1[1] - A1[0] * P[1]) / (A1[1] * P[1]);
          if (blocks) {
            SHADOWS.splice(index1, remove, A1);
          }
        }
      } else {
        if (index1 % 2) {
          let P1 = SHADOWS[index1];
          let P2 = SHADOWS[index2];
          visibleLength = (P2[0] * P1[1] - P1[0] * P2[1]) / (P1[1] * P2[1]);
          if (blocks) {
            SHADOWS.splice(index1, remove);
          }
        } else {
          if (blocks) {
            SHADOWS.splice(index1, remove, A1, A2);
          }
          return 1;
        }
      }
      let arcLength = (A2[0] * A1[1] - A1[0] * A2[1]) / (A1[1] * A2[1]);
      return visibleLength / arcLength;
    }
  };

  // node_modules/rot-js/lib/fov/recursive-shadowcasting.js
  var OCTANTS = [
    [-1, 0, 0, 1],
    [0, -1, 1, 0],
    [0, -1, -1, 0],
    [-1, 0, 0, -1],
    [1, 0, 0, -1],
    [0, 1, -1, 0],
    [0, 1, 1, 0],
    [1, 0, 0, 1]
  ];
  var RecursiveShadowcasting = class extends FOV {
    /**
     * Compute visibility for a 360-degree circle
     * @param {int} x
     * @param {int} y
     * @param {int} R Maximum visibility radius
     * @param {function} callback
     */
    compute(x, y, R, callback) {
      callback(x, y, 0, 1);
      for (let i = 0; i < OCTANTS.length; i++) {
        this._renderOctant(x, y, OCTANTS[i], R, callback);
      }
    }
    /**
     * Compute visibility for a 180-degree arc
     * @param {int} x
     * @param {int} y
     * @param {int} R Maximum visibility radius
     * @param {int} dir Direction to look in (expressed in a ROT.DIRS value);
     * @param {function} callback
     */
    compute180(x, y, R, dir, callback) {
      callback(x, y, 0, 1);
      let previousOctant = (dir - 1 + 8) % 8;
      let nextPreviousOctant = (dir - 2 + 8) % 8;
      let nextOctant = (dir + 1 + 8) % 8;
      this._renderOctant(x, y, OCTANTS[nextPreviousOctant], R, callback);
      this._renderOctant(x, y, OCTANTS[previousOctant], R, callback);
      this._renderOctant(x, y, OCTANTS[dir], R, callback);
      this._renderOctant(x, y, OCTANTS[nextOctant], R, callback);
    }
    /**
     * Compute visibility for a 90-degree arc
     * @param {int} x
     * @param {int} y
     * @param {int} R Maximum visibility radius
     * @param {int} dir Direction to look in (expressed in a ROT.DIRS value);
     * @param {function} callback
     */
    compute90(x, y, R, dir, callback) {
      callback(x, y, 0, 1);
      let previousOctant = (dir - 1 + 8) % 8;
      this._renderOctant(x, y, OCTANTS[dir], R, callback);
      this._renderOctant(x, y, OCTANTS[previousOctant], R, callback);
    }
    /**
     * Render one octant (45-degree arc) of the viewshed
     * @param {int} x
     * @param {int} y
     * @param {int} octant Octant to be rendered
     * @param {int} R Maximum visibility radius
     * @param {function} callback
     */
    _renderOctant(x, y, octant, R, callback) {
      this._castVisibility(x, y, 1, 1, 0, R + 1, octant[0], octant[1], octant[2], octant[3], callback);
    }
    /**
     * Actually calculates the visibility
     * @param {int} startX The starting X coordinate
     * @param {int} startY The starting Y coordinate
     * @param {int} row The row to render
     * @param {float} visSlopeStart The slope to start at
     * @param {float} visSlopeEnd The slope to end at
     * @param {int} radius The radius to reach out to
     * @param {int} xx
     * @param {int} xy
     * @param {int} yx
     * @param {int} yy
     * @param {function} callback The callback to use when we hit a block that is visible
     */
    _castVisibility(startX, startY, row, visSlopeStart, visSlopeEnd, radius, xx, xy, yx, yy, callback) {
      if (visSlopeStart < visSlopeEnd) {
        return;
      }
      for (let i = row; i <= radius; i++) {
        let dx = -i - 1;
        let dy = -i;
        let blocked = false;
        let newStart = 0;
        while (dx <= 0) {
          dx += 1;
          let mapX = startX + dx * xx + dy * xy;
          let mapY = startY + dx * yx + dy * yy;
          let slopeStart = (dx - 0.5) / (dy + 0.5);
          let slopeEnd = (dx + 0.5) / (dy - 0.5);
          if (slopeEnd > visSlopeStart) {
            continue;
          }
          if (slopeStart < visSlopeEnd) {
            break;
          }
          if (dx * dx + dy * dy < radius * radius) {
            callback(mapX, mapY, i, 1);
          }
          if (!blocked) {
            if (!this._lightPasses(mapX, mapY) && i < radius) {
              blocked = true;
              this._castVisibility(startX, startY, i + 1, visSlopeStart, slopeStart, radius, xx, xy, yx, yy, callback);
              newStart = slopeEnd;
            }
          } else {
            if (!this._lightPasses(mapX, mapY)) {
              newStart = slopeEnd;
              continue;
            }
            blocked = false;
            visSlopeStart = newStart;
          }
        }
        if (blocked) {
          break;
        }
      }
    }
  };

  // node_modules/rot-js/lib/fov/index.js
  var fov_default = { DiscreteShadowcasting, PreciseShadowcasting, RecursiveShadowcasting };

  // node_modules/rot-js/lib/map/map.js
  var Map2 = class {
    /**
     * @class Base map generator
     * @param {int} [width=ROT.DEFAULT_WIDTH]
     * @param {int} [height=ROT.DEFAULT_HEIGHT]
     */
    constructor(width = DEFAULT_WIDTH, height = DEFAULT_HEIGHT) {
      this._width = width;
      this._height = height;
    }
    _fillMap(value) {
      let map = [];
      for (let i = 0; i < this._width; i++) {
        map.push([]);
        for (let j = 0; j < this._height; j++) {
          map[i].push(value);
        }
      }
      return map;
    }
  };

  // node_modules/rot-js/lib/map/arena.js
  var Arena = class extends Map2 {
    create(callback) {
      let w = this._width - 1;
      let h = this._height - 1;
      for (let i = 0; i <= w; i++) {
        for (let j = 0; j <= h; j++) {
          let empty = i && j && i < w && j < h;
          callback(i, j, empty ? 0 : 1);
        }
      }
      return this;
    }
  };

  // node_modules/rot-js/lib/map/dungeon.js
  var Dungeon = class extends Map2 {
    constructor(width, height) {
      super(width, height);
      this._rooms = [];
      this._corridors = [];
    }
    /**
     * Get all generated rooms
     * @returns {ROT.Map.Feature.Room[]}
     */
    getRooms() {
      return this._rooms;
    }
    /**
     * Get all generated corridors
     * @returns {ROT.Map.Feature.Corridor[]}
     */
    getCorridors() {
      return this._corridors;
    }
  };

  // node_modules/rot-js/lib/map/features.js
  var Feature = class {
  };
  var Room = class extends Feature {
    constructor(x1, y1, x2, y2, doorX, doorY) {
      super();
      this._x1 = x1;
      this._y1 = y1;
      this._x2 = x2;
      this._y2 = y2;
      this._doors = {};
      if (doorX !== void 0 && doorY !== void 0) {
        this.addDoor(doorX, doorY);
      }
    }
    /**
     * Room of random size, with a given doors and direction
     */
    static createRandomAt(x, y, dx, dy, options) {
      let min = options.roomWidth[0];
      let max = options.roomWidth[1];
      let width = rng_default.getUniformInt(min, max);
      min = options.roomHeight[0];
      max = options.roomHeight[1];
      let height = rng_default.getUniformInt(min, max);
      if (dx == 1) {
        let y2 = y - Math.floor(rng_default.getUniform() * height);
        return new this(x + 1, y2, x + width, y2 + height - 1, x, y);
      }
      if (dx == -1) {
        let y2 = y - Math.floor(rng_default.getUniform() * height);
        return new this(x - width, y2, x - 1, y2 + height - 1, x, y);
      }
      if (dy == 1) {
        let x2 = x - Math.floor(rng_default.getUniform() * width);
        return new this(x2, y + 1, x2 + width - 1, y + height, x, y);
      }
      if (dy == -1) {
        let x2 = x - Math.floor(rng_default.getUniform() * width);
        return new this(x2, y - height, x2 + width - 1, y - 1, x, y);
      }
      throw new Error("dx or dy must be 1 or -1");
    }
    /**
     * Room of random size, positioned around center coords
     */
    static createRandomCenter(cx, cy, options) {
      let min = options.roomWidth[0];
      let max = options.roomWidth[1];
      let width = rng_default.getUniformInt(min, max);
      min = options.roomHeight[0];
      max = options.roomHeight[1];
      let height = rng_default.getUniformInt(min, max);
      let x1 = cx - Math.floor(rng_default.getUniform() * width);
      let y1 = cy - Math.floor(rng_default.getUniform() * height);
      let x2 = x1 + width - 1;
      let y2 = y1 + height - 1;
      return new this(x1, y1, x2, y2);
    }
    /**
     * Room of random size within a given dimensions
     */
    static createRandom(availWidth, availHeight, options) {
      let min = options.roomWidth[0];
      let max = options.roomWidth[1];
      let width = rng_default.getUniformInt(min, max);
      min = options.roomHeight[0];
      max = options.roomHeight[1];
      let height = rng_default.getUniformInt(min, max);
      let left = availWidth - width - 1;
      let top = availHeight - height - 1;
      let x1 = 1 + Math.floor(rng_default.getUniform() * left);
      let y1 = 1 + Math.floor(rng_default.getUniform() * top);
      let x2 = x1 + width - 1;
      let y2 = y1 + height - 1;
      return new this(x1, y1, x2, y2);
    }
    addDoor(x, y) {
      this._doors[x + "," + y] = 1;
      return this;
    }
    /**
     * @param {function}
     */
    getDoors(cb) {
      for (let key in this._doors) {
        let parts = key.split(",");
        cb(parseInt(parts[0]), parseInt(parts[1]));
      }
      return this;
    }
    clearDoors() {
      this._doors = {};
      return this;
    }
    addDoors(isWallCallback) {
      let left = this._x1 - 1;
      let right = this._x2 + 1;
      let top = this._y1 - 1;
      let bottom = this._y2 + 1;
      for (let x = left; x <= right; x++) {
        for (let y = top; y <= bottom; y++) {
          if (x != left && x != right && y != top && y != bottom) {
            continue;
          }
          if (isWallCallback(x, y)) {
            continue;
          }
          this.addDoor(x, y);
        }
      }
      return this;
    }
    debug() {
      console.log("room", this._x1, this._y1, this._x2, this._y2);
    }
    isValid(isWallCallback, canBeDugCallback) {
      let left = this._x1 - 1;
      let right = this._x2 + 1;
      let top = this._y1 - 1;
      let bottom = this._y2 + 1;
      for (let x = left; x <= right; x++) {
        for (let y = top; y <= bottom; y++) {
          if (x == left || x == right || y == top || y == bottom) {
            if (!isWallCallback(x, y)) {
              return false;
            }
          } else {
            if (!canBeDugCallback(x, y)) {
              return false;
            }
          }
        }
      }
      return true;
    }
    /**
     * @param {function} digCallback Dig callback with a signature (x, y, value). Values: 0 = empty, 1 = wall, 2 = door. Multiple doors are allowed.
     */
    create(digCallback) {
      let left = this._x1 - 1;
      let right = this._x2 + 1;
      let top = this._y1 - 1;
      let bottom = this._y2 + 1;
      let value = 0;
      for (let x = left; x <= right; x++) {
        for (let y = top; y <= bottom; y++) {
          if (x + "," + y in this._doors) {
            value = 2;
          } else if (x == left || x == right || y == top || y == bottom) {
            value = 1;
          } else {
            value = 0;
          }
          digCallback(x, y, value);
        }
      }
    }
    getCenter() {
      return [Math.round((this._x1 + this._x2) / 2), Math.round((this._y1 + this._y2) / 2)];
    }
    getLeft() {
      return this._x1;
    }
    getRight() {
      return this._x2;
    }
    getTop() {
      return this._y1;
    }
    getBottom() {
      return this._y2;
    }
  };
  var Corridor = class extends Feature {
    constructor(startX, startY, endX, endY) {
      super();
      this._startX = startX;
      this._startY = startY;
      this._endX = endX;
      this._endY = endY;
      this._endsWithAWall = true;
    }
    static createRandomAt(x, y, dx, dy, options) {
      let min = options.corridorLength[0];
      let max = options.corridorLength[1];
      let length = rng_default.getUniformInt(min, max);
      return new this(x, y, x + dx * length, y + dy * length);
    }
    debug() {
      console.log("corridor", this._startX, this._startY, this._endX, this._endY);
    }
    isValid(isWallCallback, canBeDugCallback) {
      let sx = this._startX;
      let sy = this._startY;
      let dx = this._endX - sx;
      let dy = this._endY - sy;
      let length = 1 + Math.max(Math.abs(dx), Math.abs(dy));
      if (dx) {
        dx = dx / Math.abs(dx);
      }
      if (dy) {
        dy = dy / Math.abs(dy);
      }
      let nx = dy;
      let ny = -dx;
      let ok = true;
      for (let i = 0; i < length; i++) {
        let x = sx + i * dx;
        let y = sy + i * dy;
        if (!canBeDugCallback(x, y)) {
          ok = false;
        }
        if (!isWallCallback(x + nx, y + ny)) {
          ok = false;
        }
        if (!isWallCallback(x - nx, y - ny)) {
          ok = false;
        }
        if (!ok) {
          length = i;
          this._endX = x - dx;
          this._endY = y - dy;
          break;
        }
      }
      if (length == 0) {
        return false;
      }
      if (length == 1 && isWallCallback(this._endX + dx, this._endY + dy)) {
        return false;
      }
      let firstCornerBad = !isWallCallback(this._endX + dx + nx, this._endY + dy + ny);
      let secondCornerBad = !isWallCallback(this._endX + dx - nx, this._endY + dy - ny);
      this._endsWithAWall = isWallCallback(this._endX + dx, this._endY + dy);
      if ((firstCornerBad || secondCornerBad) && this._endsWithAWall) {
        return false;
      }
      return true;
    }
    /**
     * @param {function} digCallback Dig callback with a signature (x, y, value). Values: 0 = empty.
     */
    create(digCallback) {
      let sx = this._startX;
      let sy = this._startY;
      let dx = this._endX - sx;
      let dy = this._endY - sy;
      let length = 1 + Math.max(Math.abs(dx), Math.abs(dy));
      if (dx) {
        dx = dx / Math.abs(dx);
      }
      if (dy) {
        dy = dy / Math.abs(dy);
      }
      for (let i = 0; i < length; i++) {
        let x = sx + i * dx;
        let y = sy + i * dy;
        digCallback(x, y, 0);
      }
      return true;
    }
    createPriorityWalls(priorityWallCallback) {
      if (!this._endsWithAWall) {
        return;
      }
      let sx = this._startX;
      let sy = this._startY;
      let dx = this._endX - sx;
      let dy = this._endY - sy;
      if (dx) {
        dx = dx / Math.abs(dx);
      }
      if (dy) {
        dy = dy / Math.abs(dy);
      }
      let nx = dy;
      let ny = -dx;
      priorityWallCallback(this._endX + dx, this._endY + dy);
      priorityWallCallback(this._endX + nx, this._endY + ny);
      priorityWallCallback(this._endX - nx, this._endY - ny);
    }
  };

  // node_modules/rot-js/lib/map/uniform.js
  var Uniform = class extends Dungeon {
    constructor(width, height, options) {
      super(width, height);
      this._options = {
        roomWidth: [3, 9],
        roomHeight: [3, 5],
        roomDugPercentage: 0.1,
        timeLimit: 1e3
        /* we stop after this much time has passed (msec) */
      };
      Object.assign(this._options, options);
      this._map = [];
      this._dug = 0;
      this._roomAttempts = 20;
      this._corridorAttempts = 20;
      this._connected = [];
      this._unconnected = [];
      this._digCallback = this._digCallback.bind(this);
      this._canBeDugCallback = this._canBeDugCallback.bind(this);
      this._isWallCallback = this._isWallCallback.bind(this);
    }
    /**
     * Create a map. If the time limit has been hit, returns null.
     * @see ROT.Map#create
     */
    create(callback) {
      let t1 = Date.now();
      while (1) {
        let t2 = Date.now();
        if (t2 - t1 > this._options.timeLimit) {
          return null;
        }
        this._map = this._fillMap(1);
        this._dug = 0;
        this._rooms = [];
        this._unconnected = [];
        this._generateRooms();
        if (this._rooms.length < 2) {
          continue;
        }
        if (this._generateCorridors()) {
          break;
        }
      }
      if (callback) {
        for (let i = 0; i < this._width; i++) {
          for (let j = 0; j < this._height; j++) {
            callback(i, j, this._map[i][j]);
          }
        }
      }
      return this;
    }
    /**
     * Generates a suitable amount of rooms
     */
    _generateRooms() {
      let w = this._width - 2;
      let h = this._height - 2;
      let room;
      do {
        room = this._generateRoom();
        if (this._dug / (w * h) > this._options.roomDugPercentage) {
          break;
        }
      } while (room);
    }
    /**
     * Try to generate one room
     */
    _generateRoom() {
      let count = 0;
      while (count < this._roomAttempts) {
        count++;
        let room = Room.createRandom(this._width, this._height, this._options);
        if (!room.isValid(this._isWallCallback, this._canBeDugCallback)) {
          continue;
        }
        room.create(this._digCallback);
        this._rooms.push(room);
        return room;
      }
      return null;
    }
    /**
     * Generates connectors beween rooms
     * @returns {bool} success Was this attempt successfull?
     */
    _generateCorridors() {
      let cnt = 0;
      while (cnt < this._corridorAttempts) {
        cnt++;
        this._corridors = [];
        this._map = this._fillMap(1);
        for (let i = 0; i < this._rooms.length; i++) {
          let room = this._rooms[i];
          room.clearDoors();
          room.create(this._digCallback);
        }
        this._unconnected = rng_default.shuffle(this._rooms.slice());
        this._connected = [];
        if (this._unconnected.length) {
          this._connected.push(this._unconnected.pop());
        }
        while (1) {
          let connected = rng_default.getItem(this._connected);
          if (!connected) {
            break;
          }
          let room1 = this._closestRoom(this._unconnected, connected);
          if (!room1) {
            break;
          }
          let room2 = this._closestRoom(this._connected, room1);
          if (!room2) {
            break;
          }
          let ok = this._connectRooms(room1, room2);
          if (!ok) {
            break;
          }
          if (!this._unconnected.length) {
            return true;
          }
        }
      }
      return false;
    }
    /**
     * For a given room, find the closest one from the list
     */
    _closestRoom(rooms, room) {
      let dist = Infinity;
      let center = room.getCenter();
      let result = null;
      for (let i = 0; i < rooms.length; i++) {
        let r = rooms[i];
        let c = r.getCenter();
        let dx = c[0] - center[0];
        let dy = c[1] - center[1];
        let d = dx * dx + dy * dy;
        if (d < dist) {
          dist = d;
          result = r;
        }
      }
      return result;
    }
    _connectRooms(room1, room2) {
      let center1 = room1.getCenter();
      let center2 = room2.getCenter();
      let diffX = center2[0] - center1[0];
      let diffY = center2[1] - center1[1];
      let start2;
      let end;
      let dirIndex1, dirIndex2, min, max, index;
      if (Math.abs(diffX) < Math.abs(diffY)) {
        dirIndex1 = diffY > 0 ? 2 : 0;
        dirIndex2 = (dirIndex1 + 2) % 4;
        min = room2.getLeft();
        max = room2.getRight();
        index = 0;
      } else {
        dirIndex1 = diffX > 0 ? 1 : 3;
        dirIndex2 = (dirIndex1 + 2) % 4;
        min = room2.getTop();
        max = room2.getBottom();
        index = 1;
      }
      start2 = this._placeInWall(room1, dirIndex1);
      if (!start2) {
        return false;
      }
      if (start2[index] >= min && start2[index] <= max) {
        end = start2.slice();
        let value = 0;
        switch (dirIndex2) {
          case 0:
            value = room2.getTop() - 1;
            break;
          case 1:
            value = room2.getRight() + 1;
            break;
          case 2:
            value = room2.getBottom() + 1;
            break;
          case 3:
            value = room2.getLeft() - 1;
            break;
        }
        end[(index + 1) % 2] = value;
        this._digLine([start2, end]);
      } else if (start2[index] < min - 1 || start2[index] > max + 1) {
        let diff = start2[index] - center2[index];
        let rotation = 0;
        switch (dirIndex2) {
          case 0:
          case 1:
            rotation = diff < 0 ? 3 : 1;
            break;
          case 2:
          case 3:
            rotation = diff < 0 ? 1 : 3;
            break;
        }
        dirIndex2 = (dirIndex2 + rotation) % 4;
        end = this._placeInWall(room2, dirIndex2);
        if (!end) {
          return false;
        }
        let mid = [0, 0];
        mid[index] = start2[index];
        let index2 = (index + 1) % 2;
        mid[index2] = end[index2];
        this._digLine([start2, mid, end]);
      } else {
        let index2 = (index + 1) % 2;
        end = this._placeInWall(room2, dirIndex2);
        if (!end) {
          return false;
        }
        let mid = Math.round((end[index2] + start2[index2]) / 2);
        let mid1 = [0, 0];
        let mid2 = [0, 0];
        mid1[index] = start2[index];
        mid1[index2] = mid;
        mid2[index] = end[index];
        mid2[index2] = mid;
        this._digLine([start2, mid1, mid2, end]);
      }
      room1.addDoor(start2[0], start2[1]);
      room2.addDoor(end[0], end[1]);
      index = this._unconnected.indexOf(room1);
      if (index != -1) {
        this._unconnected.splice(index, 1);
        this._connected.push(room1);
      }
      index = this._unconnected.indexOf(room2);
      if (index != -1) {
        this._unconnected.splice(index, 1);
        this._connected.push(room2);
      }
      return true;
    }
    _placeInWall(room, dirIndex) {
      let start2 = [0, 0];
      let dir = [0, 0];
      let length = 0;
      switch (dirIndex) {
        case 0:
          dir = [1, 0];
          start2 = [room.getLeft(), room.getTop() - 1];
          length = room.getRight() - room.getLeft() + 1;
          break;
        case 1:
          dir = [0, 1];
          start2 = [room.getRight() + 1, room.getTop()];
          length = room.getBottom() - room.getTop() + 1;
          break;
        case 2:
          dir = [1, 0];
          start2 = [room.getLeft(), room.getBottom() + 1];
          length = room.getRight() - room.getLeft() + 1;
          break;
        case 3:
          dir = [0, 1];
          start2 = [room.getLeft() - 1, room.getTop()];
          length = room.getBottom() - room.getTop() + 1;
          break;
      }
      let avail = [];
      let lastBadIndex = -2;
      for (let i = 0; i < length; i++) {
        let x = start2[0] + i * dir[0];
        let y = start2[1] + i * dir[1];
        avail.push(null);
        let isWall = this._map[x][y] == 1;
        if (isWall) {
          if (lastBadIndex != i - 1) {
            avail[i] = [x, y];
          }
        } else {
          lastBadIndex = i;
          if (i) {
            avail[i - 1] = null;
          }
        }
      }
      for (let i = avail.length - 1; i >= 0; i--) {
        if (!avail[i]) {
          avail.splice(i, 1);
        }
      }
      return avail.length ? rng_default.getItem(avail) : null;
    }
    /**
     * Dig a polyline.
     */
    _digLine(points) {
      for (let i = 1; i < points.length; i++) {
        let start2 = points[i - 1];
        let end = points[i];
        let corridor = new Corridor(start2[0], start2[1], end[0], end[1]);
        corridor.create(this._digCallback);
        this._corridors.push(corridor);
      }
    }
    _digCallback(x, y, value) {
      this._map[x][y] = value;
      if (value == 0) {
        this._dug++;
      }
    }
    _isWallCallback(x, y) {
      if (x < 0 || y < 0 || x >= this._width || y >= this._height) {
        return false;
      }
      return this._map[x][y] == 1;
    }
    _canBeDugCallback(x, y) {
      if (x < 1 || y < 1 || x + 1 >= this._width || y + 1 >= this._height) {
        return false;
      }
      return this._map[x][y] == 1;
    }
  };

  // node_modules/rot-js/lib/map/cellular.js
  var Cellular = class extends Map2 {
    constructor(width, height, options = {}) {
      super(width, height);
      this._options = {
        born: [5, 6, 7, 8],
        survive: [4, 5, 6, 7, 8],
        topology: 8
      };
      this.setOptions(options);
      this._dirs = DIRS[this._options.topology];
      this._map = this._fillMap(0);
    }
    /**
     * Fill the map with random values
     * @param {float} probability Probability for a cell to become alive; 0 = all empty, 1 = all full
     */
    randomize(probability) {
      for (let i = 0; i < this._width; i++) {
        for (let j = 0; j < this._height; j++) {
          this._map[i][j] = rng_default.getUniform() < probability ? 1 : 0;
        }
      }
      return this;
    }
    /**
     * Change options.
     * @see ROT.Map.Cellular
     */
    setOptions(options) {
      Object.assign(this._options, options);
    }
    set(x, y, value) {
      this._map[x][y] = value;
    }
    create(callback) {
      let newMap = this._fillMap(0);
      let born = this._options.born;
      let survive = this._options.survive;
      for (let j = 0; j < this._height; j++) {
        let widthStep = 1;
        let widthStart = 0;
        if (this._options.topology == 6) {
          widthStep = 2;
          widthStart = j % 2;
        }
        for (let i = widthStart; i < this._width; i += widthStep) {
          let cur = this._map[i][j];
          let ncount = this._getNeighbors(i, j);
          if (cur && survive.indexOf(ncount) != -1) {
            newMap[i][j] = 1;
          } else if (!cur && born.indexOf(ncount) != -1) {
            newMap[i][j] = 1;
          }
        }
      }
      this._map = newMap;
      callback && this._serviceCallback(callback);
    }
    _serviceCallback(callback) {
      for (let j = 0; j < this._height; j++) {
        let widthStep = 1;
        let widthStart = 0;
        if (this._options.topology == 6) {
          widthStep = 2;
          widthStart = j % 2;
        }
        for (let i = widthStart; i < this._width; i += widthStep) {
          callback(i, j, this._map[i][j]);
        }
      }
    }
    /**
     * Get neighbor count at [i,j] in this._map
     */
    _getNeighbors(cx, cy) {
      let result = 0;
      for (let i = 0; i < this._dirs.length; i++) {
        let dir = this._dirs[i];
        let x = cx + dir[0];
        let y = cy + dir[1];
        if (x < 0 || x >= this._width || y < 0 || y >= this._height) {
          continue;
        }
        result += this._map[x][y] == 1 ? 1 : 0;
      }
      return result;
    }
    /**
     * Make sure every non-wall space is accessible.
     * @param {function} callback to call to display map when do
     * @param {int} value to consider empty space - defaults to 0
     * @param {function} callback to call when a new connection is made
     */
    connect(callback, value, connectionCallback) {
      if (!value)
        value = 0;
      let allFreeSpace = [];
      let notConnected = {};
      let widthStep = 1;
      let widthStarts = [0, 0];
      if (this._options.topology == 6) {
        widthStep = 2;
        widthStarts = [0, 1];
      }
      for (let y = 0; y < this._height; y++) {
        for (let x = widthStarts[y % 2]; x < this._width; x += widthStep) {
          if (this._freeSpace(x, y, value)) {
            let p = [x, y];
            notConnected[this._pointKey(p)] = p;
            allFreeSpace.push([x, y]);
          }
        }
      }
      let start2 = allFreeSpace[rng_default.getUniformInt(0, allFreeSpace.length - 1)];
      let key = this._pointKey(start2);
      let connected = {};
      connected[key] = start2;
      delete notConnected[key];
      this._findConnected(connected, notConnected, [start2], false, value);
      while (Object.keys(notConnected).length > 0) {
        let p = this._getFromTo(connected, notConnected);
        let from = p[0];
        let to = p[1];
        let local = {};
        local[this._pointKey(from)] = from;
        this._findConnected(local, notConnected, [from], true, value);
        let tunnelFn = this._options.topology == 6 ? this._tunnelToConnected6 : this._tunnelToConnected;
        tunnelFn.call(this, to, from, connected, notConnected, value, connectionCallback);
        for (let k in local) {
          let pp = local[k];
          this._map[pp[0]][pp[1]] = value;
          connected[k] = pp;
          delete notConnected[k];
        }
      }
      callback && this._serviceCallback(callback);
    }
    /**
     * Find random points to connect. Search for the closest point in the larger space.
     * This is to minimize the length of the passage while maintaining good performance.
     */
    _getFromTo(connected, notConnected) {
      let from = [0, 0], to = [0, 0], d;
      let connectedKeys = Object.keys(connected);
      let notConnectedKeys = Object.keys(notConnected);
      for (let i = 0; i < 5; i++) {
        if (connectedKeys.length < notConnectedKeys.length) {
          let keys = connectedKeys;
          to = connected[keys[rng_default.getUniformInt(0, keys.length - 1)]];
          from = this._getClosest(to, notConnected);
        } else {
          let keys = notConnectedKeys;
          from = notConnected[keys[rng_default.getUniformInt(0, keys.length - 1)]];
          to = this._getClosest(from, connected);
        }
        d = (from[0] - to[0]) * (from[0] - to[0]) + (from[1] - to[1]) * (from[1] - to[1]);
        if (d < 64) {
          break;
        }
      }
      return [from, to];
    }
    _getClosest(point, space) {
      let minPoint = null;
      let minDist = null;
      for (let k in space) {
        let p = space[k];
        let d = (p[0] - point[0]) * (p[0] - point[0]) + (p[1] - point[1]) * (p[1] - point[1]);
        if (minDist == null || d < minDist) {
          minDist = d;
          minPoint = p;
        }
      }
      return minPoint;
    }
    _findConnected(connected, notConnected, stack, keepNotConnected, value) {
      while (stack.length > 0) {
        let p = stack.splice(0, 1)[0];
        let tests;
        if (this._options.topology == 6) {
          tests = [
            [p[0] + 2, p[1]],
            [p[0] + 1, p[1] - 1],
            [p[0] - 1, p[1] - 1],
            [p[0] - 2, p[1]],
            [p[0] - 1, p[1] + 1],
            [p[0] + 1, p[1] + 1]
          ];
        } else {
          tests = [
            [p[0] + 1, p[1]],
            [p[0] - 1, p[1]],
            [p[0], p[1] + 1],
            [p[0], p[1] - 1]
          ];
        }
        for (let i = 0; i < tests.length; i++) {
          let key = this._pointKey(tests[i]);
          if (connected[key] == null && this._freeSpace(tests[i][0], tests[i][1], value)) {
            connected[key] = tests[i];
            if (!keepNotConnected) {
              delete notConnected[key];
            }
            stack.push(tests[i]);
          }
        }
      }
    }
    _tunnelToConnected(to, from, connected, notConnected, value, connectionCallback) {
      let a, b;
      if (from[0] < to[0]) {
        a = from;
        b = to;
      } else {
        a = to;
        b = from;
      }
      for (let xx = a[0]; xx <= b[0]; xx++) {
        this._map[xx][a[1]] = value;
        let p = [xx, a[1]];
        let pkey = this._pointKey(p);
        connected[pkey] = p;
        delete notConnected[pkey];
      }
      if (connectionCallback && a[0] < b[0]) {
        connectionCallback(a, [b[0], a[1]]);
      }
      let x = b[0];
      if (from[1] < to[1]) {
        a = from;
        b = to;
      } else {
        a = to;
        b = from;
      }
      for (let yy = a[1]; yy < b[1]; yy++) {
        this._map[x][yy] = value;
        let p = [x, yy];
        let pkey = this._pointKey(p);
        connected[pkey] = p;
        delete notConnected[pkey];
      }
      if (connectionCallback && a[1] < b[1]) {
        connectionCallback([b[0], a[1]], [b[0], b[1]]);
      }
    }
    _tunnelToConnected6(to, from, connected, notConnected, value, connectionCallback) {
      let a, b;
      if (from[0] < to[0]) {
        a = from;
        b = to;
      } else {
        a = to;
        b = from;
      }
      let xx = a[0];
      let yy = a[1];
      while (!(xx == b[0] && yy == b[1])) {
        let stepWidth = 2;
        if (yy < b[1]) {
          yy++;
          stepWidth = 1;
        } else if (yy > b[1]) {
          yy--;
          stepWidth = 1;
        }
        if (xx < b[0]) {
          xx += stepWidth;
        } else if (xx > b[0]) {
          xx -= stepWidth;
        } else if (b[1] % 2) {
          xx -= stepWidth;
        } else {
          xx += stepWidth;
        }
        this._map[xx][yy] = value;
        let p = [xx, yy];
        let pkey = this._pointKey(p);
        connected[pkey] = p;
        delete notConnected[pkey];
      }
      if (connectionCallback) {
        connectionCallback(from, to);
      }
    }
    _freeSpace(x, y, value) {
      return x >= 0 && x < this._width && y >= 0 && y < this._height && this._map[x][y] == value;
    }
    _pointKey(p) {
      return p[0] + "." + p[1];
    }
  };

  // node_modules/rot-js/lib/map/digger.js
  var FEATURES = {
    "room": Room,
    "corridor": Corridor
  };
  var Digger = class extends Dungeon {
    constructor(width, height, options = {}) {
      super(width, height);
      this._options = Object.assign({
        roomWidth: [3, 9],
        roomHeight: [3, 5],
        corridorLength: [3, 10],
        dugPercentage: 0.2,
        timeLimit: 1e3
        /* we stop after this much time has passed (msec) */
      }, options);
      this._features = {
        "room": 4,
        "corridor": 4
      };
      this._map = [];
      this._featureAttempts = 20;
      this._walls = {};
      this._dug = 0;
      this._digCallback = this._digCallback.bind(this);
      this._canBeDugCallback = this._canBeDugCallback.bind(this);
      this._isWallCallback = this._isWallCallback.bind(this);
      this._priorityWallCallback = this._priorityWallCallback.bind(this);
    }
    create(callback) {
      this._rooms = [];
      this._corridors = [];
      this._map = this._fillMap(1);
      this._walls = {};
      this._dug = 0;
      let area = (this._width - 2) * (this._height - 2);
      this._firstRoom();
      let t1 = Date.now();
      let priorityWalls;
      do {
        priorityWalls = 0;
        let t2 = Date.now();
        if (t2 - t1 > this._options.timeLimit) {
          break;
        }
        let wall = this._findWall();
        if (!wall) {
          break;
        }
        let parts = wall.split(",");
        let x = parseInt(parts[0]);
        let y = parseInt(parts[1]);
        let dir = this._getDiggingDirection(x, y);
        if (!dir) {
          continue;
        }
        let featureAttempts = 0;
        do {
          featureAttempts++;
          if (this._tryFeature(x, y, dir[0], dir[1])) {
            this._removeSurroundingWalls(x, y);
            this._removeSurroundingWalls(x - dir[0], y - dir[1]);
            break;
          }
        } while (featureAttempts < this._featureAttempts);
        for (let id in this._walls) {
          if (this._walls[id] > 1) {
            priorityWalls++;
          }
        }
      } while (this._dug / area < this._options.dugPercentage || priorityWalls);
      this._addDoors();
      if (callback) {
        for (let i = 0; i < this._width; i++) {
          for (let j = 0; j < this._height; j++) {
            callback(i, j, this._map[i][j]);
          }
        }
      }
      this._walls = {};
      this._map = [];
      return this;
    }
    _digCallback(x, y, value) {
      if (value == 0 || value == 2) {
        this._map[x][y] = 0;
        this._dug++;
      } else {
        this._walls[x + "," + y] = 1;
      }
    }
    _isWallCallback(x, y) {
      if (x < 0 || y < 0 || x >= this._width || y >= this._height) {
        return false;
      }
      return this._map[x][y] == 1;
    }
    _canBeDugCallback(x, y) {
      if (x < 1 || y < 1 || x + 1 >= this._width || y + 1 >= this._height) {
        return false;
      }
      return this._map[x][y] == 1;
    }
    _priorityWallCallback(x, y) {
      this._walls[x + "," + y] = 2;
    }
    _firstRoom() {
      let cx = Math.floor(this._width / 2);
      let cy = Math.floor(this._height / 2);
      let room = Room.createRandomCenter(cx, cy, this._options);
      this._rooms.push(room);
      room.create(this._digCallback);
    }
    /**
     * Get a suitable wall
     */
    _findWall() {
      let prio1 = [];
      let prio2 = [];
      for (let id2 in this._walls) {
        let prio = this._walls[id2];
        if (prio == 2) {
          prio2.push(id2);
        } else {
          prio1.push(id2);
        }
      }
      let arr = prio2.length ? prio2 : prio1;
      if (!arr.length) {
        return null;
      }
      let id = rng_default.getItem(arr.sort());
      delete this._walls[id];
      return id;
    }
    /**
     * Tries adding a feature
     * @returns {bool} was this a successful try?
     */
    _tryFeature(x, y, dx, dy) {
      let featureName = rng_default.getWeightedValue(this._features);
      let ctor = FEATURES[featureName];
      let feature = ctor.createRandomAt(x, y, dx, dy, this._options);
      if (!feature.isValid(this._isWallCallback, this._canBeDugCallback)) {
        return false;
      }
      feature.create(this._digCallback);
      if (feature instanceof Room) {
        this._rooms.push(feature);
      }
      if (feature instanceof Corridor) {
        feature.createPriorityWalls(this._priorityWallCallback);
        this._corridors.push(feature);
      }
      return true;
    }
    _removeSurroundingWalls(cx, cy) {
      let deltas = DIRS[4];
      for (let i = 0; i < deltas.length; i++) {
        let delta = deltas[i];
        let x = cx + delta[0];
        let y = cy + delta[1];
        delete this._walls[x + "," + y];
        x = cx + 2 * delta[0];
        y = cy + 2 * delta[1];
        delete this._walls[x + "," + y];
      }
    }
    /**
     * Returns vector in "digging" direction, or false, if this does not exist (or is not unique)
     */
    _getDiggingDirection(cx, cy) {
      if (cx <= 0 || cy <= 0 || cx >= this._width - 1 || cy >= this._height - 1) {
        return null;
      }
      let result = null;
      let deltas = DIRS[4];
      for (let i = 0; i < deltas.length; i++) {
        let delta = deltas[i];
        let x = cx + delta[0];
        let y = cy + delta[1];
        if (!this._map[x][y]) {
          if (result) {
            return null;
          }
          result = delta;
        }
      }
      if (!result) {
        return null;
      }
      return [-result[0], -result[1]];
    }
    /**
     * Find empty spaces surrounding rooms, and apply doors.
     */
    _addDoors() {
      let data = this._map;
      function isWallCallback(x, y) {
        return data[x][y] == 1;
      }
      ;
      for (let i = 0; i < this._rooms.length; i++) {
        let room = this._rooms[i];
        room.clearDoors();
        room.addDoors(isWallCallback);
      }
    }
  };

  // node_modules/rot-js/lib/map/ellermaze.js
  function addToList(i, L, R) {
    R[L[i + 1]] = R[i];
    L[R[i]] = L[i + 1];
    R[i] = i + 1;
    L[i + 1] = i;
  }
  function removeFromList(i, L, R) {
    R[L[i]] = R[i];
    L[R[i]] = L[i];
    R[i] = i;
    L[i] = i;
  }
  var EllerMaze = class extends Map2 {
    create(callback) {
      let map = this._fillMap(1);
      let w = Math.ceil((this._width - 2) / 2);
      let rand = 9 / 24;
      let L = [];
      let R = [];
      for (let i = 0; i < w; i++) {
        L.push(i);
        R.push(i);
      }
      L.push(w - 1);
      let j;
      for (j = 1; j + 3 < this._height; j += 2) {
        for (let i = 0; i < w; i++) {
          let x = 2 * i + 1;
          let y = j;
          map[x][y] = 0;
          if (i != L[i + 1] && rng_default.getUniform() > rand) {
            addToList(i, L, R);
            map[x + 1][y] = 0;
          }
          if (i != L[i] && rng_default.getUniform() > rand) {
            removeFromList(i, L, R);
          } else {
            map[x][y + 1] = 0;
          }
        }
      }
      for (let i = 0; i < w; i++) {
        let x = 2 * i + 1;
        let y = j;
        map[x][y] = 0;
        if (i != L[i + 1] && (i == L[i] || rng_default.getUniform() > rand)) {
          addToList(i, L, R);
          map[x + 1][y] = 0;
        }
        removeFromList(i, L, R);
      }
      for (let i = 0; i < this._width; i++) {
        for (let j2 = 0; j2 < this._height; j2++) {
          callback(i, j2, map[i][j2]);
        }
      }
      return this;
    }
  };

  // node_modules/rot-js/lib/map/dividedmaze.js
  var DividedMaze = class extends Map2 {
    constructor() {
      super(...arguments);
      this._stack = [];
      this._map = [];
    }
    create(callback) {
      let w = this._width;
      let h = this._height;
      this._map = [];
      for (let i = 0; i < w; i++) {
        this._map.push([]);
        for (let j = 0; j < h; j++) {
          let border = i == 0 || j == 0 || i + 1 == w || j + 1 == h;
          this._map[i].push(border ? 1 : 0);
        }
      }
      this._stack = [
        [1, 1, w - 2, h - 2]
      ];
      this._process();
      for (let i = 0; i < w; i++) {
        for (let j = 0; j < h; j++) {
          callback(i, j, this._map[i][j]);
        }
      }
      this._map = [];
      return this;
    }
    _process() {
      while (this._stack.length) {
        let room = this._stack.shift();
        this._partitionRoom(room);
      }
    }
    _partitionRoom(room) {
      let availX = [];
      let availY = [];
      for (let i = room[0] + 1; i < room[2]; i++) {
        let top = this._map[i][room[1] - 1];
        let bottom = this._map[i][room[3] + 1];
        if (top && bottom && !(i % 2)) {
          availX.push(i);
        }
      }
      for (let j = room[1] + 1; j < room[3]; j++) {
        let left = this._map[room[0] - 1][j];
        let right = this._map[room[2] + 1][j];
        if (left && right && !(j % 2)) {
          availY.push(j);
        }
      }
      if (!availX.length || !availY.length) {
        return;
      }
      let x = rng_default.getItem(availX);
      let y = rng_default.getItem(availY);
      this._map[x][y] = 1;
      let walls = [];
      let w = [];
      walls.push(w);
      for (let i = room[0]; i < x; i++) {
        this._map[i][y] = 1;
        if (i % 2)
          w.push([i, y]);
      }
      w = [];
      walls.push(w);
      for (let i = x + 1; i <= room[2]; i++) {
        this._map[i][y] = 1;
        if (i % 2)
          w.push([i, y]);
      }
      w = [];
      walls.push(w);
      for (let j = room[1]; j < y; j++) {
        this._map[x][j] = 1;
        if (j % 2)
          w.push([x, j]);
      }
      w = [];
      walls.push(w);
      for (let j = y + 1; j <= room[3]; j++) {
        this._map[x][j] = 1;
        if (j % 2)
          w.push([x, j]);
      }
      let solid = rng_default.getItem(walls);
      for (let i = 0; i < walls.length; i++) {
        let w2 = walls[i];
        if (w2 == solid) {
          continue;
        }
        let hole = rng_default.getItem(w2);
        this._map[hole[0]][hole[1]] = 0;
      }
      this._stack.push([room[0], room[1], x - 1, y - 1]);
      this._stack.push([x + 1, room[1], room[2], y - 1]);
      this._stack.push([room[0], y + 1, x - 1, room[3]]);
      this._stack.push([x + 1, y + 1, room[2], room[3]]);
    }
  };

  // node_modules/rot-js/lib/map/iceymaze.js
  var IceyMaze = class extends Map2 {
    constructor(width, height, regularity = 0) {
      super(width, height);
      this._regularity = regularity;
      this._map = [];
    }
    create(callback) {
      let width = this._width;
      let height = this._height;
      let map = this._fillMap(1);
      width -= width % 2 ? 1 : 2;
      height -= height % 2 ? 1 : 2;
      let cx = 0;
      let cy = 0;
      let nx = 0;
      let ny = 0;
      let done = 0;
      let blocked = false;
      let dirs = [
        [0, 0],
        [0, 0],
        [0, 0],
        [0, 0]
      ];
      do {
        cx = 1 + 2 * Math.floor(rng_default.getUniform() * (width - 1) / 2);
        cy = 1 + 2 * Math.floor(rng_default.getUniform() * (height - 1) / 2);
        if (!done) {
          map[cx][cy] = 0;
        }
        if (!map[cx][cy]) {
          this._randomize(dirs);
          do {
            if (Math.floor(rng_default.getUniform() * (this._regularity + 1)) == 0) {
              this._randomize(dirs);
            }
            blocked = true;
            for (let i = 0; i < 4; i++) {
              nx = cx + dirs[i][0] * 2;
              ny = cy + dirs[i][1] * 2;
              if (this._isFree(map, nx, ny, width, height)) {
                map[nx][ny] = 0;
                map[cx + dirs[i][0]][cy + dirs[i][1]] = 0;
                cx = nx;
                cy = ny;
                blocked = false;
                done++;
                break;
              }
            }
          } while (!blocked);
        }
      } while (done + 1 < width * height / 4);
      for (let i = 0; i < this._width; i++) {
        for (let j = 0; j < this._height; j++) {
          callback(i, j, map[i][j]);
        }
      }
      this._map = [];
      return this;
    }
    _randomize(dirs) {
      for (let i = 0; i < 4; i++) {
        dirs[i][0] = 0;
        dirs[i][1] = 0;
      }
      switch (Math.floor(rng_default.getUniform() * 4)) {
        case 0:
          dirs[0][0] = -1;
          dirs[1][0] = 1;
          dirs[2][1] = -1;
          dirs[3][1] = 1;
          break;
        case 1:
          dirs[3][0] = -1;
          dirs[2][0] = 1;
          dirs[1][1] = -1;
          dirs[0][1] = 1;
          break;
        case 2:
          dirs[2][0] = -1;
          dirs[3][0] = 1;
          dirs[0][1] = -1;
          dirs[1][1] = 1;
          break;
        case 3:
          dirs[1][0] = -1;
          dirs[0][0] = 1;
          dirs[3][1] = -1;
          dirs[2][1] = 1;
          break;
      }
    }
    _isFree(map, x, y, width, height) {
      if (x < 1 || y < 1 || x >= width || y >= height) {
        return false;
      }
      return map[x][y];
    }
  };

  // node_modules/rot-js/lib/map/rogue.js
  var Rogue = class extends Map2 {
    constructor(width, height, options) {
      super(width, height);
      this.map = [];
      this.rooms = [];
      this.connectedCells = [];
      options = Object.assign({
        cellWidth: 3,
        cellHeight: 3
        //     ie. as an array with min-max values for each direction....
      }, options);
      if (!options.hasOwnProperty("roomWidth")) {
        options["roomWidth"] = this._calculateRoomSize(this._width, options["cellWidth"]);
      }
      if (!options.hasOwnProperty("roomHeight")) {
        options["roomHeight"] = this._calculateRoomSize(this._height, options["cellHeight"]);
      }
      this._options = options;
    }
    create(callback) {
      this.map = this._fillMap(1);
      this.rooms = [];
      this.connectedCells = [];
      this._initRooms();
      this._connectRooms();
      this._connectUnconnectedRooms();
      this._createRandomRoomConnections();
      this._createRooms();
      this._createCorridors();
      if (callback) {
        for (let i = 0; i < this._width; i++) {
          for (let j = 0; j < this._height; j++) {
            callback(i, j, this.map[i][j]);
          }
        }
      }
      return this;
    }
    _calculateRoomSize(size, cell) {
      let max = Math.floor(size / cell * 0.8);
      let min = Math.floor(size / cell * 0.25);
      if (min < 2) {
        min = 2;
      }
      if (max < 2) {
        max = 2;
      }
      return [min, max];
    }
    _initRooms() {
      for (let i = 0; i < this._options.cellWidth; i++) {
        this.rooms.push([]);
        for (let j = 0; j < this._options.cellHeight; j++) {
          this.rooms[i].push({ "x": 0, "y": 0, "width": 0, "height": 0, "connections": [], "cellx": i, "celly": j });
        }
      }
    }
    _connectRooms() {
      let cgx = rng_default.getUniformInt(0, this._options.cellWidth - 1);
      let cgy = rng_default.getUniformInt(0, this._options.cellHeight - 1);
      let idx;
      let ncgx;
      let ncgy;
      let found = false;
      let room;
      let otherRoom;
      let dirToCheck;
      do {
        dirToCheck = [0, 2, 4, 6];
        dirToCheck = rng_default.shuffle(dirToCheck);
        do {
          found = false;
          idx = dirToCheck.pop();
          ncgx = cgx + DIRS[8][idx][0];
          ncgy = cgy + DIRS[8][idx][1];
          if (ncgx < 0 || ncgx >= this._options.cellWidth) {
            continue;
          }
          if (ncgy < 0 || ncgy >= this._options.cellHeight) {
            continue;
          }
          room = this.rooms[cgx][cgy];
          if (room["connections"].length > 0) {
            if (room["connections"][0][0] == ncgx && room["connections"][0][1] == ncgy) {
              break;
            }
          }
          otherRoom = this.rooms[ncgx][ncgy];
          if (otherRoom["connections"].length == 0) {
            otherRoom["connections"].push([cgx, cgy]);
            this.connectedCells.push([ncgx, ncgy]);
            cgx = ncgx;
            cgy = ncgy;
            found = true;
          }
        } while (dirToCheck.length > 0 && found == false);
      } while (dirToCheck.length > 0);
    }
    _connectUnconnectedRooms() {
      let cw = this._options.cellWidth;
      let ch = this._options.cellHeight;
      this.connectedCells = rng_default.shuffle(this.connectedCells);
      let room;
      let otherRoom;
      let validRoom;
      for (let i = 0; i < this._options.cellWidth; i++) {
        for (let j = 0; j < this._options.cellHeight; j++) {
          room = this.rooms[i][j];
          if (room["connections"].length == 0) {
            let directions = [0, 2, 4, 6];
            directions = rng_default.shuffle(directions);
            validRoom = false;
            do {
              let dirIdx = directions.pop();
              let newI = i + DIRS[8][dirIdx][0];
              let newJ = j + DIRS[8][dirIdx][1];
              if (newI < 0 || newI >= cw || newJ < 0 || newJ >= ch) {
                continue;
              }
              otherRoom = this.rooms[newI][newJ];
              validRoom = true;
              if (otherRoom["connections"].length == 0) {
                break;
              }
              for (let k = 0; k < otherRoom["connections"].length; k++) {
                if (otherRoom["connections"][k][0] == i && otherRoom["connections"][k][1] == j) {
                  validRoom = false;
                  break;
                }
              }
              if (validRoom) {
                break;
              }
            } while (directions.length);
            if (validRoom) {
              room["connections"].push([otherRoom["cellx"], otherRoom["celly"]]);
            } else {
              console.log("-- Unable to connect room.");
            }
          }
        }
      }
    }
    _createRandomRoomConnections() {
    }
    _createRooms() {
      let w = this._width;
      let h = this._height;
      let cw = this._options.cellWidth;
      let ch = this._options.cellHeight;
      let cwp = Math.floor(this._width / cw);
      let chp = Math.floor(this._height / ch);
      let roomw;
      let roomh;
      let roomWidth = this._options["roomWidth"];
      let roomHeight = this._options["roomHeight"];
      let sx;
      let sy;
      let otherRoom;
      for (let i = 0; i < cw; i++) {
        for (let j = 0; j < ch; j++) {
          sx = cwp * i;
          sy = chp * j;
          if (sx == 0) {
            sx = 1;
          }
          if (sy == 0) {
            sy = 1;
          }
          roomw = rng_default.getUniformInt(roomWidth[0], roomWidth[1]);
          roomh = rng_default.getUniformInt(roomHeight[0], roomHeight[1]);
          if (j > 0) {
            otherRoom = this.rooms[i][j - 1];
            while (sy - (otherRoom["y"] + otherRoom["height"]) < 3) {
              sy++;
            }
          }
          if (i > 0) {
            otherRoom = this.rooms[i - 1][j];
            while (sx - (otherRoom["x"] + otherRoom["width"]) < 3) {
              sx++;
            }
          }
          let sxOffset = Math.round(rng_default.getUniformInt(0, cwp - roomw) / 2);
          let syOffset = Math.round(rng_default.getUniformInt(0, chp - roomh) / 2);
          while (sx + sxOffset + roomw >= w) {
            if (sxOffset) {
              sxOffset--;
            } else {
              roomw--;
            }
          }
          while (sy + syOffset + roomh >= h) {
            if (syOffset) {
              syOffset--;
            } else {
              roomh--;
            }
          }
          sx = sx + sxOffset;
          sy = sy + syOffset;
          this.rooms[i][j]["x"] = sx;
          this.rooms[i][j]["y"] = sy;
          this.rooms[i][j]["width"] = roomw;
          this.rooms[i][j]["height"] = roomh;
          for (let ii = sx; ii < sx + roomw; ii++) {
            for (let jj = sy; jj < sy + roomh; jj++) {
              this.map[ii][jj] = 0;
            }
          }
        }
      }
    }
    _getWallPosition(aRoom, aDirection) {
      let rx;
      let ry;
      let door;
      if (aDirection == 1 || aDirection == 3) {
        rx = rng_default.getUniformInt(aRoom["x"] + 1, aRoom["x"] + aRoom["width"] - 2);
        if (aDirection == 1) {
          ry = aRoom["y"] - 2;
          door = ry + 1;
        } else {
          ry = aRoom["y"] + aRoom["height"] + 1;
          door = ry - 1;
        }
        this.map[rx][door] = 0;
      } else {
        ry = rng_default.getUniformInt(aRoom["y"] + 1, aRoom["y"] + aRoom["height"] - 2);
        if (aDirection == 2) {
          rx = aRoom["x"] + aRoom["width"] + 1;
          door = rx - 1;
        } else {
          rx = aRoom["x"] - 2;
          door = rx + 1;
        }
        this.map[door][ry] = 0;
      }
      return [rx, ry];
    }
    _drawCorridor(startPosition, endPosition) {
      let xOffset = endPosition[0] - startPosition[0];
      let yOffset = endPosition[1] - startPosition[1];
      let xpos = startPosition[0];
      let ypos = startPosition[1];
      let tempDist;
      let xDir;
      let yDir;
      let move;
      let moves = [];
      let xAbs = Math.abs(xOffset);
      let yAbs = Math.abs(yOffset);
      let percent = rng_default.getUniform();
      let firstHalf = percent;
      let secondHalf = 1 - percent;
      xDir = xOffset > 0 ? 2 : 6;
      yDir = yOffset > 0 ? 4 : 0;
      if (xAbs < yAbs) {
        tempDist = Math.ceil(yAbs * firstHalf);
        moves.push([yDir, tempDist]);
        moves.push([xDir, xAbs]);
        tempDist = Math.floor(yAbs * secondHalf);
        moves.push([yDir, tempDist]);
      } else {
        tempDist = Math.ceil(xAbs * firstHalf);
        moves.push([xDir, tempDist]);
        moves.push([yDir, yAbs]);
        tempDist = Math.floor(xAbs * secondHalf);
        moves.push([xDir, tempDist]);
      }
      this.map[xpos][ypos] = 0;
      while (moves.length > 0) {
        move = moves.pop();
        while (move[1] > 0) {
          xpos += DIRS[8][move[0]][0];
          ypos += DIRS[8][move[0]][1];
          this.map[xpos][ypos] = 0;
          move[1] = move[1] - 1;
        }
      }
    }
    _createCorridors() {
      let cw = this._options.cellWidth;
      let ch = this._options.cellHeight;
      let room;
      let connection;
      let otherRoom;
      let wall;
      let otherWall;
      for (let i = 0; i < cw; i++) {
        for (let j = 0; j < ch; j++) {
          room = this.rooms[i][j];
          for (let k = 0; k < room["connections"].length; k++) {
            connection = room["connections"][k];
            otherRoom = this.rooms[connection[0]][connection[1]];
            if (otherRoom["cellx"] > room["cellx"]) {
              wall = 2;
              otherWall = 4;
            } else if (otherRoom["cellx"] < room["cellx"]) {
              wall = 4;
              otherWall = 2;
            } else if (otherRoom["celly"] > room["celly"]) {
              wall = 3;
              otherWall = 1;
            } else {
              wall = 1;
              otherWall = 3;
            }
            this._drawCorridor(this._getWallPosition(room, wall), this._getWallPosition(otherRoom, otherWall));
          }
        }
      }
    }
  };

  // node_modules/rot-js/lib/map/index.js
  var map_default = { Arena, Uniform, Cellular, Digger, EllerMaze, DividedMaze, IceyMaze, Rogue };

  // node_modules/rot-js/lib/noise/simplex.js
  var F2 = 0.5 * (Math.sqrt(3) - 1);
  var G2 = (3 - Math.sqrt(3)) / 6;

  // src/map.ts
  var CELLULAR_ITERATIONS = 4;
  var START_AREA_RADIUS = 1;
  var CAVE_ROOM_COUNT_MIN = 4;
  var CAVE_ROOM_COUNT_VARIATION = 3;
  var CAVE_ROCK_CHANCE = 0.04;
  var CAVE_MUSHROOM_CHANCE = 2e-3;
  function blocksMovementOrVision(cell) {
    return cell === WALL || cell === TREE || cell === ROCK;
  }
  function getTileName(cell) {
    switch (cell) {
      case FLOOR:
        return "dirt";
      case WALL:
        return "wall";
      case LOW_GRASS:
        return "low grass";
      case TALL_GRASS:
        return "tall grass";
      case SHRUB:
        return "shrub";
      case TREE:
        return "tree";
      case CAVE_ENTRANCE:
        return "cave entrance";
      case STAIRS_UP:
        return "stairs up";
      case STAIRS_DOWN:
        return "stairs down";
      case ROCK:
        return "rock";
      default:
        return "unknown";
    }
  }
  function createCellularMap(width = MAP_WIDTH, height = MAP_HEIGHT, random = Math.random, caveEntranceCount = DEFAULT_CAVE_ENTRANCE_COUNT) {
    if (!Number.isInteger(width) || width < 3) {
      throw new RangeError("Map width must be an integer of at least 3.");
    }
    if (!Number.isInteger(height) || height < 3) {
      throw new RangeError("Map height must be an integer of at least 3.");
    }
    if (!Number.isInteger(caveEntranceCount) || caveEntranceCount < 0) {
      throw new RangeError("Cave entrance count must be a non-negative integer.");
    }
    const cellular = new map_default.Cellular(width, height, {
      topology: 4,
      born: [3, 4],
      survive: [2, 3, 4]
    });
    cellular.randomize(0.5);
    for (let iteration = 0; iteration < CELLULAR_ITERATIONS; iteration += 1) {
      cellular.create();
    }
    const startX = Math.floor(width / 2);
    const startY = Math.floor(height / 2);
    for (let x = startX - START_AREA_RADIUS; x <= startX + START_AREA_RADIUS; x += 1) {
      for (let y = startY - START_AREA_RADIUS; y <= startY + START_AREA_RADIUS; y += 1) {
        cellular.set(x, y, 0);
      }
    }
    const cells = Array.from(
      { length: width },
      () => Array.from({ length: height }, () => FLOOR)
    );
    cellular.connect(
      (x, y, value) => {
        if (value === 1) {
          cells[x][y] = TREE;
          return;
        }
        cells[x][y] = isStartArea(x, y, startX, startY) ? FLOOR : createGroundTile(random());
      },
      0
    );
    const openCells = [];
    for (let x = 1; x < width - 1; x += 1) {
      for (let y = 1; y < height - 1; y += 1) {
        if (!blocksMovementOrVision(cells[x][y]) && !isStartArea(x, y, startX, startY)) {
          openCells.push({ x, y });
        }
      }
    }
    shuffleCells2(openCells, random);
    const caveEntrances = [];
    for (let index = 0; index < Math.min(caveEntranceCount, openCells.length); index += 1) {
      const position = openCells[index];
      cells[position.x][position.y] = CAVE_ENTRANCE;
      caveEntrances.push({ id: `cave-${index + 1}`, ...position });
    }
    return { width, height, cells, environment: "forest", caveEntrances };
  }
  function isStartArea(x, y, startX, startY) {
    return Math.abs(x - startX) <= START_AREA_RADIUS && Math.abs(y - startY) <= START_AREA_RADIUS;
  }
  function createGroundTile(roll) {
    if (roll < 0.5) {
      return FLOOR;
    }
    if (roll < 0.7) {
      return LOW_GRASS;
    }
    if (roll < 0.85) {
      return TALL_GRASS;
    }
    return SHRUB;
  }
  function createCaveLevel(width = VIEWPORT_WIDTH, height = VIEWPORT_HEIGHT, random = Math.random) {
    if (!Number.isInteger(width) || width < 12) {
      throw new RangeError("Cave width must be an integer of at least 12.");
    }
    if (!Number.isInteger(height) || height < 10) {
      throw new RangeError("Cave height must be an integer of at least 10.");
    }
    const cells = Array.from(
      { length: width },
      () => Array.from({ length: height }, () => WALL)
    );
    const roomCount = CAVE_ROOM_COUNT_MIN + Math.floor(random() * CAVE_ROOM_COUNT_VARIATION);
    const roomCenters = [];
    for (let index = 0; index < roomCount; index += 1) {
      const center = {
        x: 1 + Math.floor(random() * (width - 2)),
        y: 1 + Math.floor(random() * (height - 2))
      };
      const roomWidth = Math.min(7 + Math.floor(random() * 9), width - 2);
      const roomHeight = Math.min(4 + Math.floor(random() * 5), height - 2);
      carveRoom(cells, center, roomWidth, roomHeight);
      const previousCenter = roomCenters[index - 1];
      if (previousCenter) {
        carveCorridor(cells, previousCenter, center, random() < 0.5);
      }
      roomCenters.push(center);
    }
    const start2 = roomCenters[Math.floor(random() * roomCenters.length)];
    cells[start2.x][start2.y] = STAIRS_UP;
    const floorCells = getFloorCells(cells);
    let downstairs;
    if (random() < 0.1) {
      const candidates = floorCells.filter(
        ({ x, y }) => Math.abs(x - start2.x) + Math.abs(y - start2.y) >= 5
      );
      if (candidates.length > 0) {
        downstairs = candidates[Math.floor(random() * candidates.length)];
        cells[downstairs.x][downstairs.y] = STAIRS_DOWN;
      }
    }
    const mushrooms = [];
    for (const position of floorCells) {
      if ((position.x !== start2.x || position.y !== start2.y) && (!downstairs || position.x !== downstairs.x || position.y !== downstairs.y) && getAdjacentFloorCount(cells, position) >= 3 && random() < CAVE_ROCK_CHANCE) {
        cells[position.x][position.y] = ROCK;
      }
    }
    if (downstairs) {
      carveCorridor(cells, start2, downstairs, true);
      cells[start2.x][start2.y] = STAIRS_UP;
      cells[downstairs.x][downstairs.y] = STAIRS_DOWN;
    }
    const reachableCells = getReachablePositions(cells, start2);
    for (const position of getFloorCells(cells)) {
      if (!reachableCells.has(`${position.x},${position.y}`)) {
        cells[position.x][position.y] = WALL;
      }
    }
    for (const position of getFloorCells(cells)) {
      if (random() < CAVE_MUSHROOM_CHANCE) {
        mushrooms.push(createMushroom(position.x, position.y));
      }
    }
    return {
      map: { width, height, cells, environment: "cave" },
      start: start2,
      downstairs,
      mushrooms
    };
  }
  function carveRoom(cells, center, width, height) {
    const radiusX = Math.floor(width / 2);
    const radiusY = Math.floor(height / 2);
    for (let x = Math.max(1, center.x - radiusX); x <= Math.min(cells.length - 2, center.x + radiusX); x += 1) {
      for (let y = Math.max(1, center.y - radiusY); y <= Math.min(cells[0].length - 2, center.y + radiusY); y += 1) {
        const offsetX = (x - center.x) / Math.max(radiusX, 1);
        const offsetY = (y - center.y) / Math.max(radiusY, 1);
        if (offsetX * offsetX + offsetY * offsetY <= 1) {
          cells[x][y] = FLOOR;
        }
      }
    }
  }
  function carveCorridor(cells, start2, end, horizontalFirst) {
    const carveHorizontal = (fromX, toX, y) => {
      for (let x = Math.min(fromX, toX); x <= Math.max(fromX, toX); x += 1) {
        cells[x][y] = FLOOR;
      }
    };
    const carveVertical = (x, fromY, toY) => {
      for (let y = Math.min(fromY, toY); y <= Math.max(fromY, toY); y += 1) {
        cells[x][y] = FLOOR;
      }
    };
    if (horizontalFirst) {
      carveHorizontal(start2.x, end.x, start2.y);
      carveVertical(end.x, start2.y, end.y);
    } else {
      carveVertical(start2.x, start2.y, end.y);
      carveHorizontal(start2.x, end.x, end.y);
    }
  }
  function getFloorCells(cells) {
    const positions = [];
    for (let x = 1; x < cells.length - 1; x += 1) {
      for (let y = 1; y < cells[x].length - 1; y += 1) {
        if (cells[x][y] === FLOOR) {
          positions.push({ x, y });
        }
      }
    }
    return positions;
  }
  function getReachablePositions(cells, start2) {
    const visited = /* @__PURE__ */ new Set([`${start2.x},${start2.y}`]);
    const queue = [start2];
    for (let index = 0; index < queue.length; index += 1) {
      const position = queue[index];
      for (const [offsetX, offsetY] of [
        [0, -1],
        [0, 1],
        [-1, 0],
        [1, 0]
      ]) {
        const x = position.x + offsetX;
        const y = position.y + offsetY;
        const key = `${x},${y}`;
        if (x > 0 && x < cells.length - 1 && y > 0 && y < cells[0].length - 1 && !blocksMovementOrVision(cells[x][y]) && !visited.has(key)) {
          visited.add(key);
          queue.push({ x, y });
        }
      }
    }
    return visited;
  }
  function getAdjacentFloorCount(cells, position) {
    return [
      cells[position.x - 1][position.y],
      cells[position.x + 1][position.y],
      cells[position.x][position.y - 1],
      cells[position.x][position.y + 1]
    ].filter((cell) => cell === FLOOR).length;
  }
  function shuffleCells2(cells, random) {
    for (let index = cells.length - 1; index > 0; index -= 1) {
      const swapIndex = Math.floor(random() * (index + 1));
      [cells[index], cells[swapIndex]] = [cells[swapIndex], cells[index]];
    }
  }

  // src/progression.ts
  function experienceRequiredForLevel(targetLevel) {
    if (!Number.isInteger(targetLevel) || targetLevel < 2) {
      throw new RangeError("Target level must be an integer of at least 2.");
    }
    return targetLevel * BASE_EXPERIENCE_THRESHOLD;
  }
  function awardPlayerExperience(player, experience) {
    if (!Number.isInteger(experience) || experience < 0) {
      throw new RangeError("Experience must be a non-negative integer.");
    }
    if (experience === 0) {
      return player;
    }
    let level = player.level;
    let remainingExperience = player.experience + experience;
    while (remainingExperience >= experienceRequiredForLevel(level + 1)) {
      remainingExperience -= experienceRequiredForLevel(level + 1);
      level += 1;
    }
    const levelsGained = level - player.level;
    return {
      ...player,
      level,
      experience: remainingExperience,
      health: player.health + levelsGained * PLAYER_HEALTH_PER_LEVEL,
      maxHealth: player.maxHealth + levelsGained * PLAYER_HEALTH_PER_LEVEL
    };
  }

  // src/game.ts
  function takeCreatureTurns(map, player, creatures, random = Math.random, skipCreatureAI) {
    let updatedPlayer = player;
    let updatedCreatures = [...creatures];
    const attacks = [];
    const actions = [];
    for (const originalCreature of creatures) {
      if (originalCreature.ai === skipCreatureAI || updatedPlayer.health <= 0) {
        continue;
      }
      const creature = updatedCreatures.find(
        (candidate) => candidate.ai === originalCreature.ai
      );
      if (!creature) {
        continue;
      }
      const context = {
        creature,
        player: updatedPlayer,
        nearbyPlayer: Math.max(
          Math.abs(creature.x - updatedPlayer.x),
          Math.abs(creature.y - updatedPlayer.y)
        ) <= 1,
        random,
        isTree: (x, y) => map.cells[x]?.[y] === TREE,
        isGround: (x, y) => {
          const cell = map.cells[x]?.[y];
          return cell !== void 0 && cell !== WALL && cell !== TREE;
        },
        canMoveTo: (x, y, movement) => canCreatureMoveTo(
          map,
          updatedPlayer,
          updatedCreatures,
          creature,
          x,
          y,
          movement
        )
      };
      const intent = chooseCreatureIntent(context);
      if (intent.type === "attack") {
        const skill = useSkill(creature.skills[0], random);
        const damage = skill.success ? Math.min(creature.damage, updatedPlayer.health) : 0;
        if (skill.success && damage > 0) {
          updatedPlayer = {
            ...updatedPlayer,
            health: updatedPlayer.health - damage
          };
        }
        attacks.push({ creatureName: creature.name, damage, skill });
        actions.push({
          type: "attack",
          creatureName: creature.name,
          damage,
          skill
        });
      } else if (intent.type === "move") {
        actions.push({
          type: "move",
          creatureName: creature.name,
          from: { x: creature.x, y: creature.y },
          to: { x: intent.x, y: intent.y }
        });
        updatedCreatures = updatedCreatures.map(
          (candidate) => candidate.ai === creature.ai ? { ...candidate, x: intent.x, y: intent.y } : candidate
        );
      }
    }
    return {
      player: updatedPlayer,
      creatures: updatedCreatures,
      attacks,
      actions
    };
  }
  function canCreatureMoveTo(map, player, creatures, creature, x, y, movement) {
    if (x < 0 || x >= map.width || y < 0 || y >= map.height || x === player.x && y === player.y || isTransitionCell(map.cells[x]?.[y]) || creatures.some(
      (other) => other.ai !== creature.ai && other.x === x && other.y === y
    )) {
      return false;
    }
    const cell = map.cells[x][y];
    if (movement === "flying") {
      return true;
    }
    if (cell === WALL) {
      return false;
    }
    if (cell === ROCK) {
      return false;
    }
    return movement === "tree" ? cell === TREE : cell !== TREE;
  }
  function isTransitionCell(cell) {
    return cell === CAVE_ENTRANCE || cell === STAIRS_UP || cell === STAIRS_DOWN;
  }
  function pickUpItemsAtPosition(player, groundItems) {
    const pickedUp = groundItems.filter(
      (item) => item.x === player.x && item.y === player.y
    );
    const remainingItems = groundItems.filter(
      (item) => item.x !== player.x || item.y !== player.y
    );
    return { pickedUp, remainingItems };
  }
  function getInventoryEntries(inventory) {
    const groupedItems = /* @__PURE__ */ new Map();
    for (const item of inventory) {
      const group = groupedItems.get(item.name);
      if (group) {
        group.count += 1;
      } else {
        groupedItems.set(item.name, { count: 1, item });
      }
    }
    return [...groupedItems.entries()].sort(([firstName], [secondName]) => firstName.localeCompare(secondName)).map(([name, group], index) => ({
      key: String.fromCharCode("a".charCodeAt(0) + index),
      name,
      count: group.count,
      item: group.item
    }));
  }
  function useInventoryItem(player, inventory, key, turn) {
    const entry = getInventoryEntries(inventory).find(
      (candidate) => candidate.key === key.toLowerCase()
    );
    if (!entry || !("type" in entry.item) || entry.item.type !== "health-potion") {
      return null;
    }
    const itemIndex = inventory.indexOf(entry.item);
    const updatedPlayer = {
      ...player,
      health: Math.min(player.health + 10, player.maxHealth)
    };
    return {
      player: updatedPlayer,
      inventory: inventory.filter((_, index) => index !== itemIndex),
      events: [
        {
          type: "item-used",
          itemName: entry.item.name,
          healthRestored: updatedPlayer.health - player.health,
          turn
        }
      ]
    };
  }
  function getViewportOffset(map, player) {
    return {
      x: Math.min(
        Math.max(player.x - Math.floor(VIEWPORT_WIDTH / 2), 0),
        Math.max(map.width - VIEWPORT_WIDTH, 0)
      ),
      y: Math.min(
        Math.max(player.y - Math.floor(VIEWPORT_HEIGHT / 2), 0),
        Math.max(map.height - VIEWPORT_HEIGHT, 0)
      )
    };
  }
  function movePlayer(player, map, direction, creatures = [], random = Math.random) {
    const nextPosition = {
      up: { x: player.x, y: player.y - 1 },
      down: { x: player.x, y: player.y + 1 },
      left: { x: player.x - 1, y: player.y },
      right: { x: player.x + 1, y: player.y }
    }[direction];
    if (nextPosition.x < 0 || nextPosition.x >= map.width || nextPosition.y < 0 || nextPosition.y >= map.height) {
      return { player, creatures };
    }
    const targetCreature = creatures.find(
      (creature) => creature.x === nextPosition.x && creature.y === nextPosition.y
    );
    if (targetCreature) {
      return resolveCreatureCollision(
        player,
        creatures,
        targetCreature,
        random
      );
    }
    if (blocksMovementOrVision(map.cells[nextPosition.x][nextPosition.y])) {
      return {
        player,
        creatures,
        blockedBy: map.cells[nextPosition.x][nextPosition.y]
      };
    }
    return {
      player: { ...player, ...nextPosition },
      creatures
    };
  }
  function resolveCreatureCollision(player, creatures, targetCreature, random) {
    const playerAttack = useSkill(player.skills[0], random);
    const creatureCounterattack = useSkill(targetCreature.skills[0], random);
    const progressedPlayer = playerAttack.success ? awardPlayerExperience(
      player,
      EXPERIENCE_PER_SUCCESSFUL_SKILL
    ) : player;
    const damageToCreature = playerAttack.success ? Math.min(PLAYER_ATTACK_DAMAGE, targetCreature.health) : 0;
    const damageToPlayer = creatureCounterattack.success ? Math.min(targetCreature.damage, progressedPlayer.health) : 0;
    const attackedCreature = {
      ...targetCreature,
      health: targetCreature.health - damageToCreature,
      ai: { ...targetCreature.ai, hostile: true, provoked: true }
    };
    const updatedCreatures = creatures.map(
      (creature) => creature === targetCreature ? attackedCreature : creature
    ).filter((creature) => creature.health > 0);
    return {
      player: {
        ...progressedPlayer,
        health: progressedPlayer.health - damageToPlayer
      },
      creatures: updatedCreatures,
      attackedCreatureAI: attackedCreature.ai,
      combatDamage: {
        creatureName: targetCreature.name,
        damageToCreature,
        damageToPlayer,
        creatureDied: targetCreature.health <= damageToCreature,
        playerAttack,
        creatureCounterattack,
        experienceGained: playerAttack.success ? EXPERIENCE_PER_SUCCESSFUL_SKILL : 0
      }
    };
  }
  function createGameState() {
    const map = createCellularMap();
    const player = createPlayer(map);
    const forest = {
      id: "forest",
      map,
      player,
      creatures: createCreatures(map, player, CELLULAR_CREATURES_PER_TYPE),
      groundItems: [createHealthPotion(player.x + 1, player.y)],
      exploredCells: /* @__PURE__ */ new Set()
    };
    return {
      currentMapId: forest.id,
      mapStack: [forest.id],
      maps: { [forest.id]: forest },
      inventory: [],
      turn: 1,
      gameTimeSeconds: GAME_START_TIME_SECONDS
    };
  }
  function advancePlayerTurn(game, action, random = Math.random) {
    let turnState = game;
    let actionTimeSeconds = 0;
    if (action === "contextual") {
      const contextualAction = getContextualMapAction(game);
      if (!contextualAction) {
        return { game, events: [] };
      }
      action = contextualAction;
    }
    if (action === "enter") {
      const current = game.maps[game.currentMapId];
      const entered = current.map.environment === "cave" ? descendCave(game) : enterCave(game);
      if (!entered) {
        return { game, events: [] };
      }
      turnState = entered;
      actionTimeSeconds = ACTION_TIME_SECONDS.mapTransition;
    } else if (action === "ascend") {
      const ascended = ascendMap(game);
      if (!ascended) {
        return { game, events: [] };
      }
      turnState = ascended;
      actionTimeSeconds = ACTION_TIME_SECONDS.mapTransition;
    }
    const location = turnState.maps[turnState.currentMapId];
    const direction = action === "up" || action === "down" || action === "left" || action === "right" ? action : null;
    const result = direction ? movePlayer(
      location.player,
      location.map,
      direction,
      location.creatures,
      random
    ) : { player: location.player, creatures: location.creatures };
    if (result.combatDamage) {
      actionTimeSeconds = ACTION_TIME_SECONDS.combat;
    } else if (action === "wait" || action === null) {
      actionTimeSeconds = ACTION_TIME_SECONDS.wait;
    } else if (direction) {
      actionTimeSeconds = ACTION_TIME_SECONDS.move;
    }
    return completePlayerTurn(
      game,
      turnState,
      result,
      turnState.inventory,
      actionTimeSeconds,
      [],
      random
    );
  }
  function advanceInventoryUse(game, key, random = Math.random) {
    const turn = game.turn + 1;
    const location = game.maps[game.currentMapId];
    const result = useInventoryItem(
      location.player,
      game.inventory,
      key,
      turn
    );
    if (!result) {
      return { game, events: [] };
    }
    return completePlayerTurn(
      game,
      game,
      {
        player: result.player,
        creatures: location.creatures
      },
      result.inventory,
      ACTION_TIME_SECONDS.useInventoryItem,
      result.events,
      random
    );
  }
  function getSunTransitionEvents(previousTimeSeconds, nextTimeSeconds, turn) {
    if (nextTimeSeconds <= previousTimeSeconds) {
      return [];
    }
    const warningOffsets = [
      {
        secondsIntoDay: DAY_START_HOUR * 60 * 60 - PALETTE_TRANSITION_SECONDS - SUN_WARNING_SECONDS_BEFORE_TRANSITION,
        type: "sunrise-warning"
      },
      {
        secondsIntoDay: NIGHT_START_HOUR * 60 * 60 - PALETTE_TRANSITION_SECONDS - SUN_WARNING_SECONDS_BEFORE_TRANSITION,
        type: "sunset-warning"
      }
    ];
    const firstDay = Math.floor(previousTimeSeconds / SECONDS_PER_DAY);
    const lastDay = Math.floor(nextTimeSeconds / SECONDS_PER_DAY);
    const events = [];
    for (let day = firstDay; day <= lastDay; day += 1) {
      for (const warning of warningOffsets) {
        const warningTime = day * SECONDS_PER_DAY + warning.secondsIntoDay;
        if (warningTime > previousTimeSeconds && warningTime <= nextTimeSeconds) {
          events.push({ type: warning.type, turn });
        }
      }
    }
    return events;
  }
  function completePlayerTurn(originalGame, turnState, playerTurn, inventory, actionTimeSeconds, initialEvents = [], random = Math.random) {
    const location = turnState.maps[turnState.currentMapId];
    const pickup = pickUpItemsAtPosition(
      playerTurn.player,
      location.groundItems
    );
    const turn = turnState.turn + 1;
    const creatureTurn = takeCreatureTurns(
      location.map,
      playerTurn.player,
      playerTurn.creatures,
      random,
      playerTurn.attackedCreatureAI
    );
    const nextGame = {
      ...turnState,
      maps: {
        ...turnState.maps,
        [location.id]: {
          ...location,
          player: creatureTurn.player,
          creatures: creatureTurn.creatures,
          groundItems: pickup.remainingItems
        }
      },
      inventory: [...inventory, ...pickup.pickedUp],
      turn,
      gameTimeSeconds: turnState.gameTimeSeconds + actionTimeSeconds + pickup.pickedUp.length * ACTION_TIME_SECONDS.pickup
    };
    const events = [...initialEvents];
    if (originalGame.currentMapId !== nextGame.currentMapId) {
      events.push({
        type: "map-changed",
        fromMapId: originalGame.currentMapId,
        toMapId: nextGame.currentMapId,
        turn
      });
    }
    if (playerTurn.player.x !== location.player.x || playerTurn.player.y !== location.player.y) {
      events.push({
        type: "player-moved",
        from: { x: location.player.x, y: location.player.y },
        to: { x: playerTurn.player.x, y: playerTurn.player.y },
        turn
      });
    }
    if (playerTurn.blockedBy !== void 0) {
      events.push({
        type: "player-blocked",
        tile: playerTurn.blockedBy,
        turn
      });
    }
    for (const item of pickup.pickedUp) {
      events.push({ type: "item-picked-up", itemName: item.name, turn });
    }
    if (playerTurn.combatDamage) {
      const {
        creatureName,
        damageToCreature,
        damageToPlayer,
        creatureDied,
        playerAttack,
        creatureCounterattack,
        experienceGained
      } = playerTurn.combatDamage;
      events.push({
        type: "player-attacked-creature",
        creatureName,
        damageToCreature,
        damageToPlayer,
        playerAttack,
        creatureCounterattack,
        experienceGained,
        turn
      });
      if (creatureDied) {
        events.push({ type: "creature-died", creatureName, turn });
      }
      for (let level = location.player.level + 1; level <= playerTurn.player.level; level += 1) {
        events.push({
          type: "player-leveled-up",
          level,
          maxHealth: location.player.maxHealth + (level - location.player.level) * PLAYER_HEALTH_PER_LEVEL,
          turn
        });
      }
    }
    for (const action of creatureTurn.actions) {
      if (action.type === "move") {
        events.push({
          type: "creature-moved",
          creatureName: action.creatureName,
          from: action.from,
          to: action.to,
          turn
        });
      } else {
        events.push({
          type: "creature-attacked-player",
          creatureName: action.creatureName,
          damage: action.damage,
          skill: action.skill,
          turn
        });
      }
    }
    events.push(
      ...getSunTransitionEvents(
        turnState.gameTimeSeconds,
        nextGame.gameTimeSeconds,
        turn
      )
    );
    events.push({ type: "turn-advanced", turn });
    if (location.player.health > 0 && creatureTurn.player.health === 0) {
      events.push({ type: "player-died", turn });
    }
    return { game: nextGame, events };
  }
  function enterCave(game) {
    const forest = game.maps[game.currentMapId];
    if (forest.map.cells[forest.player.x]?.[forest.player.y] !== CAVE_ENTRANCE) {
      return null;
    }
    const entrance = forest.map.caveEntrances?.find(
      ({ x, y }) => x === forest.player.x && y === forest.player.y
    );
    if (!entrance) {
      throw new Error("The cave entrance is missing its map metadata.");
    }
    const caveId = getCaveMapId(entrance.id, 0);
    const maps = { ...game.maps };
    if (!maps[caveId]) {
      maps[caveId] = createCaveMapState(
        caveId,
        entrance.id,
        0,
        forest.id,
        { x: forest.player.x, y: forest.player.y },
        forest.player
      );
    } else {
      maps[caveId] = {
        ...maps[caveId],
        player: copyPlayerProgression(forest.player, maps[caveId].player)
      };
    }
    return {
      ...game,
      currentMapId: caveId,
      mapStack: [...game.mapStack, caveId],
      maps
    };
  }
  function getContextualMapAction(game) {
    const location = game.maps[game.currentMapId];
    const cell = location.map.cells[location.player.x]?.[location.player.y];
    if (cell === STAIRS_UP) {
      return "ascend";
    }
    if (cell === CAVE_ENTRANCE || cell === STAIRS_DOWN) {
      return "enter";
    }
    return null;
  }
  function descendCave(game) {
    const current = game.maps[game.currentMapId];
    if (current.map.cells[current.player.x]?.[current.player.y] !== STAIRS_DOWN) {
      return null;
    }
    if (current.caveEntranceId === void 0 || current.depth === void 0) {
      throw new Error("The cave level is missing its entrance or depth.");
    }
    const nextDepth = current.depth + 1;
    const nextId = getCaveMapId(current.caveEntranceId, nextDepth);
    const maps = { ...game.maps };
    if (!maps[nextId]) {
      maps[nextId] = createCaveMapState(
        nextId,
        current.caveEntranceId,
        nextDepth,
        current.id,
        { x: current.player.x, y: current.player.y },
        current.player
      );
    } else {
      maps[nextId] = {
        ...maps[nextId],
        player: copyPlayerProgression(current.player, maps[nextId].player)
      };
    }
    return {
      ...game,
      currentMapId: nextId,
      mapStack: [...game.mapStack, nextId],
      maps
    };
  }
  function ascendMap(game) {
    const current = game.maps[game.currentMapId];
    if (current.map.cells[current.player.x]?.[current.player.y] !== STAIRS_UP) {
      return null;
    }
    if (!current.parentMapId || !current.returnPosition) {
      throw new Error("The cave level is missing its return destination.");
    }
    const parent = game.maps[current.parentMapId];
    if (!parent || game.mapStack[game.mapStack.length - 2] !== parent.id) {
      throw new Error("The cave map stack does not match its return destination.");
    }
    return {
      ...game,
      currentMapId: parent.id,
      mapStack: game.mapStack.slice(0, -1),
      maps: {
        ...game.maps,
        [parent.id]: {
          ...parent,
          player: {
            ...copyPlayerProgression(current.player, parent.player),
            ...current.returnPosition
          }
        }
      }
    };
  }
  function createCaveMapState(id, caveEntranceId, depth, parentMapId, returnPosition, sourcePlayer) {
    const caveLevel = createCaveLevel();
    return {
      id,
      map: caveLevel.map,
      player: {
        ...sourcePlayer,
        ...caveLevel.start
      },
      creatures: [],
      groundItems: caveLevel.mushrooms,
      exploredCells: /* @__PURE__ */ new Set(),
      caveEntranceId,
      depth,
      parentMapId,
      returnPosition
    };
  }
  function getCaveMapId(caveEntranceId, depth) {
    return `cave:${caveEntranceId}:${depth}`;
  }
  function copyPlayerProgression(source, target) {
    return {
      ...target,
      health: source.health,
      maxHealth: source.maxHealth,
      level: source.level,
      experience: source.experience,
      skills: source.skills
    };
  }
  function useSkill(skill, random = Math.random) {
    const roll = rollD20(random);
    return {
      skillName: skill.name,
      roll,
      success: roll > SKILL_SUCCESS_THRESHOLD
    };
  }

  // src/messageLog.ts
  var MESSAGE_EXPIRATION_TURNS = 10;
  function isActiveMessage(message, currentTurn) {
    const age = currentTurn - message.turn + 1;
    return age > 0 && age < MESSAGE_EXPIRATION_TURNS;
  }
  var MessageLog = class {
    constructor() {
      this.messages = [];
    }
    add(text, turn, kind) {
      this.messages.push({ text, turn, ...kind ? { kind } : {} });
    }
    advanceToTurn(currentTurn) {
      this.messages = this.messages.filter(
        (message) => isActiveMessage(message, currentTurn)
      );
    }
    getVisibleMessages(currentTurn, limit) {
      this.advanceToTurn(currentTurn);
      return this.messages.slice(-limit).reverse();
    }
  };
  function logGameEvent(log, event) {
    switch (event.type) {
      case "turn-advanced":
        log.advanceToTurn(event.turn);
        break;
      case "item-picked-up":
        log.add(`Picked up ${event.itemName}`, event.turn);
        break;
      case "player-attacked-creature":
        {
          const playerOutcome = event.playerAttack.success ? `${event.playerAttack.skillName} deals ${event.damageToCreature} damage to ${event.creatureName}` : `${event.playerAttack.skillName} misses ${event.creatureName}`;
          const creatureOutcome = event.creatureCounterattack.success ? `${event.creatureCounterattack.skillName} deals ${event.damageToPlayer} damage` : `${event.creatureCounterattack.skillName} misses`;
          const experience = event.experienceGained > 0 ? `; +${event.experienceGained} XP` : "";
          log.add(
            `Your ${playerOutcome}; its ${creatureOutcome}${experience}`,
            event.turn,
            "combat"
          );
        }
        break;
      case "creature-died":
        log.add(`The ${event.creatureName} dies`, event.turn, "combat");
        break;
      case "creature-attacked-player":
        log.add(
          event.skill.success ? `The ${event.creatureName}'s ${event.skill.skillName} deals ${event.damage} damage` : `The ${event.creatureName}'s ${event.skill.skillName} misses`,
          event.turn,
          "combat"
        );
        break;
      case "player-leveled-up":
        log.add(
          `Level up! You are level ${event.level} with ${event.maxHealth} maximum HP`,
          event.turn
        );
        break;
      case "item-used":
        log.add(
          `You use a ${event.itemName} and recover ${event.healthRestored} HP`,
          event.turn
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
        const unhandledEvent = event;
        throw new Error(`Unhandled game event: ${unhandledEvent}`);
      }
    }
  }
  function getLogMessageColor(message, currentTurn, palette, characterIndex) {
    if (message.kind === "welcome") {
      return palette.welcome;
    }
    if (message.kind === "combat") {
      return characterIndex !== void 0 && /\d/.test(message.text[characterIndex] ?? "") ? palette.damage : palette.combat;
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

  // src/buildInfo.ts
  var BUILD_NUMBER = 8;

  // src/palette.ts
  var DAY_PALETTE = {
    screen: { foreground: "#2b1a0f", background: "#fff2c8" },
    window: {
      border: "#aa6321",
      foreground: "#2b1a0f",
      background: "#ffe099"
    },
    welcome: { foreground: "#5c2d00", background: "#fff2c8" },
    panel: { foreground: "#352116", background: "#fff2c8" },
    statusBar: {
      foreground: "#2b1a0f",
      background: "#ffe4a8",
      clock: { foreground: "#342000", background: "#ffd45c" },
      health: {
        healthy: { foreground: "#000000", background: "#00aa00" },
        damaged: { foreground: "#000000", background: "#ff0000" }
      }
    },
    terrain: {
      background: "#fff0c2",
      unseen: { foreground: "#fff0c2", background: "#fff0c2" },
      visible: {
        [FLOOR]: "#895735",
        [WALL]: "#6f6255",
        [LOW_GRASS]: "#397f2c",
        [TALL_GRASS]: "#28743a",
        [SHRUB]: "#28643a",
        [TREE]: "#194d2b",
        [CAVE_ENTRANCE]: "#956100",
        [STAIRS_UP]: "#8a6843",
        [STAIRS_DOWN]: "#77431f",
        [ROCK]: "#655e55"
      },
      explored: {
        [FLOOR]: "#b78a64",
        [WALL]: "#9a8a79",
        [LOW_GRASS]: "#78a14d",
        [TALL_GRASS]: "#60956b",
        [SHRUB]: "#58825d",
        [TREE]: "#446f50",
        [CAVE_ENTRANCE]: "#b68a35",
        [STAIRS_UP]: "#aa9272",
        [STAIRS_DOWN]: "#a06d45",
        [ROCK]: "#91887b"
      }
    },
    entities: {
      player: { foreground: "#24170f", background: "#fff0c2" },
      creature: { foreground: "#5b285d", background: "#fff0c2" },
      item: { foreground: "#765000", background: "#fff0c2" }
    },
    cursor: { foreground: "#fff7dc", background: "#5b285d" },
    separator: { foreground: "#70421f", background: "#fff2c8" },
    messages: {
      background: "#fff2c8",
      bright: "#2b1a0f",
      dim: "#69584a",
      dimmest: "#928171",
      welcome: "#2753a0",
      combat: "#9b4b00",
      damage: "#b5212b"
    }
  };
  var NIGHT_PALETTE = {
    screen: { foreground: "#e8e1f3", background: "#080611" },
    window: {
      border: "#615476",
      foreground: "#f5efff",
      background: "#2b2438"
    },
    welcome: { foreground: "#e6d9ff", background: "#080611" },
    panel: { foreground: "#d8d1e8", background: "#080611" },
    statusBar: {
      foreground: "#eee8ff",
      background: "#191522",
      clock: { foreground: "#ffffff", background: "#800080" },
      health: {
        healthy: { foreground: "#ffffff", background: "#176b37" },
        damaged: { foreground: "#ffffff", background: "#8e3038" }
      }
    },
    terrain: {
      background: "#080611",
      unseen: { foreground: "#080611", background: "#080611" },
      visible: {
        [FLOOR]: "#92765c",
        [WALL]: "#b2a4c5",
        [LOW_GRASS]: "#9dbb73",
        [TALL_GRASS]: "#76aa7d",
        [SHRUB]: "#78b887",
        [TREE]: "#74a27a",
        [CAVE_ENTRANCE]: "#d8b15e",
        [STAIRS_UP]: "#ddd0b6",
        [STAIRS_DOWN]: "#c49b71",
        [ROCK]: "#a49e95"
      },
      explored: {
        [FLOOR]: "#3b3028",
        [WALL]: "#484151",
        [LOW_GRASS]: "#3e4a2e",
        [TALL_GRASS]: "#304434",
        [SHRUB]: "#304a38",
        [TREE]: "#2e412f",
        [CAVE_ENTRANCE]: "#59491f",
        [STAIRS_UP]: "#4f4a40",
        [STAIRS_DOWN]: "#4a3a2a",
        [ROCK]: "#44413c"
      }
    },
    entities: {
      player: { foreground: "#fff1b8", background: "#080611" },
      creature: { foreground: "#f0d8ff", background: "#080611" },
      item: { foreground: "#ffe08a", background: "#080611" }
    },
    cursor: { foreground: "#080611", background: "#e6d9ff" },
    separator: { foreground: "#85779a", background: "#080611" },
    messages: {
      background: "#080611",
      bright: "#eee9ff",
      dim: "#aaa1bf",
      dimmest: "#6c647d",
      welcome: "#8cb4ff",
      combat: "#ffc477",
      damage: "#ff8e8e"
    }
  };
  var CAVE_PALETTE = {
    terrain: {
      background: "#11100f",
      unseen: { foreground: "#11100f", background: "#11100f" },
      visible: {
        [FLOOR]: "#a7977e",
        [WALL]: "#77716a",
        [LOW_GRASS]: "#8b806d",
        [TALL_GRASS]: "#857a68",
        [SHRUB]: "#7d7668",
        [TREE]: "#706b61",
        [CAVE_ENTRANCE]: "#d8b15e",
        [STAIRS_UP]: "#dfd0b1",
        [STAIRS_DOWN]: "#c49b71",
        [ROCK]: "#989188"
      },
      explored: {
        [FLOOR]: "#494239",
        [WALL]: "#393633",
        [LOW_GRASS]: "#423d34",
        [TALL_GRASS]: "#3e392f",
        [SHRUB]: "#3a372f",
        [TREE]: "#35322d",
        [CAVE_ENTRANCE]: "#59491f",
        [STAIRS_UP]: "#4f4a40",
        [STAIRS_DOWN]: "#4a3a2a",
        [ROCK]: "#44413c"
      }
    },
    entities: {
      player: { foreground: "#fff1cf", background: "#11100f" },
      creature: { foreground: "#e5d6c3", background: "#11100f" },
      item: { foreground: "#d8c59d", background: "#11100f" }
    }
  };
  function interpolateHexColor(from, to, amount) {
    const channels = [1, 3, 5].map((offset) => {
      const fromChannel = Number.parseInt(from.slice(offset, offset + 2), 16);
      const toChannel = Number.parseInt(to.slice(offset, offset + 2), 16);
      return Math.round(fromChannel + (toChannel - fromChannel) * amount).toString(16).padStart(2, "0");
    });
    return `#${channels.join("")}`;
  }
  function interpolateColorPair(from, to, amount) {
    return {
      foreground: interpolateHexColor(from.foreground, to.foreground, amount),
      background: interpolateHexColor(from.background, to.background, amount)
    };
  }
  function interpolateGamePalette(from, to, amount) {
    return {
      screen: interpolateColorPair(from.screen, to.screen, amount),
      window: {
        border: interpolateHexColor(from.window.border, to.window.border, amount),
        foreground: interpolateHexColor(
          from.window.foreground,
          to.window.foreground,
          amount
        ),
        background: interpolateHexColor(
          from.window.background,
          to.window.background,
          amount
        )
      },
      welcome: interpolateColorPair(from.welcome, to.welcome, amount),
      panel: interpolateColorPair(from.panel, to.panel, amount),
      statusBar: {
        ...interpolateColorPair(from.statusBar, to.statusBar, amount),
        clock: interpolateColorPair(
          from.statusBar.clock,
          to.statusBar.clock,
          amount
        ),
        health: {
          healthy: interpolateColorPair(
            from.statusBar.health.healthy,
            to.statusBar.health.healthy,
            amount
          ),
          damaged: interpolateColorPair(
            from.statusBar.health.damaged,
            to.statusBar.health.damaged,
            amount
          )
        }
      },
      terrain: {
        background: interpolateHexColor(
          from.terrain.background,
          to.terrain.background,
          amount
        ),
        unseen: interpolateColorPair(
          from.terrain.unseen,
          to.terrain.unseen,
          amount
        ),
        visible: {
          [FLOOR]: interpolateHexColor(
            from.terrain.visible[FLOOR],
            to.terrain.visible[FLOOR],
            amount
          ),
          [WALL]: interpolateHexColor(
            from.terrain.visible[WALL],
            to.terrain.visible[WALL],
            amount
          ),
          [LOW_GRASS]: interpolateHexColor(
            from.terrain.visible[LOW_GRASS],
            to.terrain.visible[LOW_GRASS],
            amount
          ),
          [TALL_GRASS]: interpolateHexColor(
            from.terrain.visible[TALL_GRASS],
            to.terrain.visible[TALL_GRASS],
            amount
          ),
          [SHRUB]: interpolateHexColor(
            from.terrain.visible[SHRUB],
            to.terrain.visible[SHRUB],
            amount
          ),
          [TREE]: interpolateHexColor(
            from.terrain.visible[TREE],
            to.terrain.visible[TREE],
            amount
          ),
          [CAVE_ENTRANCE]: interpolateHexColor(
            from.terrain.visible[CAVE_ENTRANCE],
            to.terrain.visible[CAVE_ENTRANCE],
            amount
          ),
          [STAIRS_UP]: interpolateHexColor(
            from.terrain.visible[STAIRS_UP],
            to.terrain.visible[STAIRS_UP],
            amount
          ),
          [STAIRS_DOWN]: interpolateHexColor(
            from.terrain.visible[STAIRS_DOWN],
            to.terrain.visible[STAIRS_DOWN],
            amount
          ),
          [ROCK]: interpolateHexColor(
            from.terrain.visible[ROCK],
            to.terrain.visible[ROCK],
            amount
          )
        },
        explored: {
          [FLOOR]: interpolateHexColor(
            from.terrain.explored[FLOOR],
            to.terrain.explored[FLOOR],
            amount
          ),
          [WALL]: interpolateHexColor(
            from.terrain.explored[WALL],
            to.terrain.explored[WALL],
            amount
          ),
          [LOW_GRASS]: interpolateHexColor(
            from.terrain.explored[LOW_GRASS],
            to.terrain.explored[LOW_GRASS],
            amount
          ),
          [TALL_GRASS]: interpolateHexColor(
            from.terrain.explored[TALL_GRASS],
            to.terrain.explored[TALL_GRASS],
            amount
          ),
          [SHRUB]: interpolateHexColor(
            from.terrain.explored[SHRUB],
            to.terrain.explored[SHRUB],
            amount
          ),
          [TREE]: interpolateHexColor(
            from.terrain.explored[TREE],
            to.terrain.explored[TREE],
            amount
          ),
          [CAVE_ENTRANCE]: interpolateHexColor(
            from.terrain.explored[CAVE_ENTRANCE],
            to.terrain.explored[CAVE_ENTRANCE],
            amount
          ),
          [STAIRS_UP]: interpolateHexColor(
            from.terrain.explored[STAIRS_UP],
            to.terrain.explored[STAIRS_UP],
            amount
          ),
          [STAIRS_DOWN]: interpolateHexColor(
            from.terrain.explored[STAIRS_DOWN],
            to.terrain.explored[STAIRS_DOWN],
            amount
          ),
          [ROCK]: interpolateHexColor(
            from.terrain.explored[ROCK],
            to.terrain.explored[ROCK],
            amount
          )
        }
      },
      entities: {
        player: interpolateColorPair(
          from.entities.player,
          to.entities.player,
          amount
        ),
        creature: interpolateColorPair(
          from.entities.creature,
          to.entities.creature,
          amount
        ),
        item: interpolateColorPair(from.entities.item, to.entities.item, amount)
      },
      cursor: interpolateColorPair(from.cursor, to.cursor, amount),
      separator: interpolateColorPair(from.separator, to.separator, amount),
      messages: {
        background: interpolateHexColor(
          from.messages.background,
          to.messages.background,
          amount
        ),
        bright: interpolateHexColor(
          from.messages.bright,
          to.messages.bright,
          amount
        ),
        dim: interpolateHexColor(
          from.messages.dim,
          to.messages.dim,
          amount
        ),
        dimmest: interpolateHexColor(
          from.messages.dimmest,
          to.messages.dimmest,
          amount
        ),
        welcome: interpolateHexColor(
          from.messages.welcome,
          to.messages.welcome,
          amount
        ),
        combat: interpolateHexColor(
          from.messages.combat,
          to.messages.combat,
          amount
        ),
        damage: interpolateHexColor(
          from.messages.damage,
          to.messages.damage,
          amount
        )
      }
    };
  }

  // src/renderer.ts
  var HEALTH_BAR_WIDTH = 10;
  var PLAY_AREA_TOP = 1;
  var SEPARATOR_ROW = PLAY_AREA_TOP + VIEWPORT_HEIGHT;
  var LOG_START_ROW = SEPARATOR_ROW + 1;
  var LOG_LINE_COUNT = 4;
  var FIELD_OF_VIEW_RADIUS = 20;
  var CAVE_FIELD_OF_VIEW_RADIUS = FIELD_OF_VIEW_RADIUS / 2;
  var DISPLAY_HEIGHT2 = LOG_START_ROW + LOG_LINE_COUNT;
  var GAME_FONT_FAMILY = "monospace";
  var GAME_FONT_SIZE = 18;
  var TILE_GLYPHS = {
    [FLOOR]: ".",
    [WALL]: "#",
    [LOW_GRASS]: ",",
    [TALL_GRASS]: ";",
    [SHRUB]: "*",
    [TREE]: "T",
    [CAVE_ENTRANCE]: ">",
    [STAIRS_UP]: "<",
    [STAIRS_DOWN]: ">",
    [ROCK]: "o"
  };
  function getCellVisibility(visibleCells, exploredCells, mapWidth, x, y) {
    const index = y * mapWidth + x;
    if (visibleCells.has(index)) {
      return "visible";
    }
    if (exploredCells.has(index)) {
      return "explored";
    }
    return "unseen";
  }
  function createRenderer(target) {
    const container = typeof target === "string" ? document.querySelector(target) : target;
    if (!container) {
      throw new Error(`Could not find game container: ${String(target)}`);
    }
    const display = new Display({
      width: VIEWPORT_WIDTH,
      height: DISPLAY_HEIGHT2,
      fontFamily: GAME_FONT_FAMILY,
      fontSize: GAME_FONT_SIZE,
      forceSquareRatio: true
    });
    const canvas = display.getContainer();
    if (!canvas) {
      throw new Error("rot.js could not create its display canvas.");
    }
    canvas.setAttribute("aria-label", "Vampire Amnesia game display");
    canvas.tabIndex = 0;
    const displayElement = canvas;
    const canvasWidth = displayElement.width;
    const canvasHeight = displayElement.height;
    displayElement.style.width = `${canvasWidth}px`;
    displayElement.style.height = `${canvasHeight}px`;
    container.appendChild(canvas);
    const exploredCells = /* @__PURE__ */ new Set();
    let exploredMap;
    let terminalFontActive = false;
    const setTerminalFont = (active) => {
      if (terminalFontActive === active) {
        return;
      }
      terminalFontActive = active;
      if (active) {
        display.setOptions({
          fontFamily: DEV_TERMINAL_FONT_FAMILY,
          fontSize: DEV_TERMINAL_FONT_SIZE,
          forceSquareRatio: false
        });
        const [width, height] = display.computeSize(canvasWidth, canvasHeight);
        display.setOptions({ width, height });
        return;
      }
      display.setOptions({
        width: VIEWPORT_WIDTH,
        height: DISPLAY_HEIGHT2,
        fontFamily: GAME_FONT_FAMILY,
        fontSize: GAME_FONT_SIZE,
        forceSquareRatio: true
      });
    };
    return {
      canvas,
      render: (state) => {
        setTerminalFont(false);
        if (!state.exploredCells && state.map !== exploredMap) {
          exploredCells.clear();
          exploredMap = state.map;
        }
        drawGame(display, state, state.exploredCells ?? exploredCells);
      },
      showWindow: (text, gameTimeSeconds) => {
        setTerminalFont(false);
        drawWindow(
          display,
          text,
          getPaletteForGameTime(gameTimeSeconds)
        );
      },
      showHelpScreen: (gameTimeSeconds) => {
        setTerminalFont(false);
        drawHelpScreen(display, gameTimeSeconds);
      },
      showWelcomeScreen: () => {
        setTerminalFont(false);
        drawWelcomeScreen(
          display,
          getPaletteForGameTime(GAME_START_TIME_SECONDS)
        );
      },
      showInventoryScreen: (player, gameTimeSeconds, items, selectedIndex, currentTileName) => {
        setTerminalFont(false);
        drawInventoryScreen(
          display,
          player,
          gameTimeSeconds,
          items,
          selectedIndex,
          currentTileName
        );
      },
      showDevTerminal: (terminal, gameTimeSeconds) => {
        setTerminalFont(true);
        const options = display.getOptions();
        drawDevTerminal(
          display,
          terminal,
          getPaletteForGameTime(gameTimeSeconds),
          options.width,
          options.height
        );
      }
    };
  }
  function drawWindow(display, text, palette) {
    const lines = wrapWindowText(text, VIEWPORT_WIDTH - 4);
    const windowWidth = Math.min(
      VIEWPORT_WIDTH,
      Math.max(...lines.map((line) => line.length)) + 4
    );
    const windowHeight = lines.length + 2;
    const left = Math.floor((VIEWPORT_WIDTH - windowWidth) / 2);
    const top = Math.floor((DISPLAY_HEIGHT2 - windowHeight) / 2);
    for (let y = 0; y < windowHeight; y += 1) {
      for (let x = 0; x < windowWidth; x += 1) {
        const isHorizontal = y === 0 || y === windowHeight - 1;
        const isVertical = x === 0 || x === windowWidth - 1;
        const glyph = isHorizontal ? isVertical ? "+" : "-" : isVertical ? "|" : " ";
        display.draw(
          left + x,
          top + y,
          glyph,
          palette.window.border,
          palette.window.background
        );
      }
    }
    lines.forEach((line, index) => {
      const textLeft = left + Math.floor((windowWidth - line.length) / 2);
      for (let x = 0; x < line.length; x += 1) {
        display.draw(
          textLeft + x,
          top + index + 1,
          line[x],
          palette.window.foreground,
          palette.window.background
        );
      }
    });
  }
  function wrapWindowText(text, maxWidth) {
    const lines = [];
    for (const paragraph of text.split("\n")) {
      let line = "";
      for (let word of paragraph.split(/\s+/).filter(Boolean)) {
        if (line && line.length + word.length + 1 > maxWidth) {
          lines.push(line);
          line = "";
        }
        while (word.length > maxWidth) {
          if (line) {
            lines.push(line);
            line = "";
          }
          lines.push(word.slice(0, maxWidth));
          word = word.slice(maxWidth);
        }
        line = line ? `${line} ${word}` : word;
      }
      lines.push(line);
    }
    return lines;
  }
  function drawWelcomeScreen(display, palette) {
    clearScreen(display, palette);
    drawCenteredRow(display, 13, "Vampire Amnesia", palette.welcome);
    drawCenteredRow(
      display,
      15,
      `Version ${BUILD_NUMBER}`,
      palette.welcome
    );
    drawCenteredRow(
      display,
      20,
      "Press any key or gamepad button to start",
      palette.welcome
    );
  }
  function drawHelpScreen(display, gameTimeSeconds) {
    const palette = getPaletteForGameTime(gameTimeSeconds);
    clearScreen(display, palette);
    drawRow(
      display,
      0,
      "Help",
      palette.panel.foreground,
      palette.panel.background
    );
    drawVersion(display, palette.panel);
    drawRow(
      display,
      1,
      "=".repeat(VIEWPORT_WIDTH),
      palette.separator.foreground,
      palette.separator.background
    );
    const commands = [
      "Action                 Keyboard       Gamepad",
      "Start                  Any key        Any button",
      "Move/attack            Arrows         D-pad / left stick",
      "Wait                   .              R1 / RB",
      "Context action         > or <         R2 / RT",
      "Help                   h              Options / Start",
      "Inventory              i              Triangle / Y",
      "Look                   l              Square / X",
      "Inventory selection    Up/Down        D-pad / left stick",
      "Confirm/use            Enter          Cross / A",
      "Close                  Escape         Circle / B",
      "Restart after death    Enter or r     Cross / A"
    ];
    commands.forEach((command, index) => {
      drawRow(
        display,
        index + 2,
        command,
        palette.panel.foreground,
        palette.panel.background
      );
    });
  }
  function drawInventoryScreen(display, player, gameTimeSeconds, items, selectedIndex = 0, currentTileName) {
    const palette = getPaletteForGameTime(gameTimeSeconds);
    clearScreen(display, palette);
    drawPlayerStatusBar(
      display,
      player,
      gameTimeSeconds,
      palette,
      currentTileName
    );
    drawRow(
      display,
      1,
      "Inventory",
      palette.panel.foreground,
      palette.panel.background
    );
    drawRow(
      display,
      2,
      "=".repeat(VIEWPORT_WIDTH),
      palette.panel.foreground,
      palette.panel.background
    );
    getInventoryEntries(items).forEach((entry, index) => {
      const selected = index === selectedIndex;
      drawRow(
        display,
        index + 3,
        `${selected ? ">" : " "} ${entry.name} x${entry.count}`,
        selected ? palette.cursor.foreground : palette.panel.foreground,
        selected ? palette.cursor.background : palette.panel.background
      );
    });
  }
  function drawGame(display, state, exploredCells = /* @__PURE__ */ new Set()) {
    const { map, player, lookCursor } = state;
    const uiPalette = getPaletteForGameTime(state.gameTimeSeconds);
    const palette = map.environment === "cave" ? { ...uiPalette, ...CAVE_PALETTE } : uiPalette;
    const visibleCells = findVisibleCells(
      map,
      player,
      exploredCells,
      map.environment === "cave" ? CAVE_FIELD_OF_VIEW_RADIUS : FIELD_OF_VIEW_RADIUS
    );
    const viewport = getViewportOffset(map, player);
    drawStatusBar(display, state, uiPalette);
    drawTerrain(display, map, viewport, visibleCells, exploredCells, palette);
    drawCreatures(display, state.creatures, map, viewport, visibleCells, palette);
    drawGroundItems(
      display,
      state.groundItems ?? [],
      map,
      viewport,
      visibleCells,
      palette
    );
    drawPlayer(display, player, viewport, palette);
    if (lookCursor) {
      drawLookCursor(
        display,
        state,
        viewport,
        visibleCells,
        exploredCells,
        palette
      );
    }
    drawRow(
      display,
      SEPARATOR_ROW,
      "=".repeat(VIEWPORT_WIDTH),
      uiPalette.separator.foreground,
      uiPalette.separator.background
    );
    drawBottomPanel(display, state, uiPalette);
  }
  function findVisibleCells(map, player, exploredCells, radius) {
    const visibleCells = /* @__PURE__ */ new Set();
    const fov = new fov_default.PreciseShadowcasting((x, y) => {
      if (x < 0 || x >= map.width || y < 0 || y >= map.height) {
        return false;
      }
      return !blocksMovementOrVision(map.cells[x][y]);
    });
    fov.compute(player.x, player.y, radius, (x, y) => {
      const index = y * map.width + x;
      visibleCells.add(index);
      exploredCells.add(index);
    });
    return visibleCells;
  }
  function drawStatusBar(display, state, palette) {
    if (state.lookCursor) {
      drawRow(
        display,
        0,
        "Look Mode (arrows/D-pad/stick move; Esc/Circle/B return)",
        palette.statusBar.foreground,
        palette.statusBar.background
      );
      return;
    }
    drawPlayerStatusBar(
      display,
      state.player,
      state.gameTimeSeconds,
      palette,
      getTileName(state.map.cells[state.player.x]?.[state.player.y])
    );
  }
  function drawPlayerStatusBar(display, player, gameTimeSeconds, palette, currentTileName) {
    const clock = formatGameClock(gameTimeSeconds);
    const nextLevelExperience = experienceRequiredForLevel(player.level + 1);
    const statusText = `TIME: ${clock}  L${player.level} XP:${player.experience}/${nextLevelExperience}  HP: `;
    drawRow(
      display,
      0,
      statusText,
      palette.statusBar.foreground,
      palette.statusBar.background
    );
    for (let index = 0; index < clock.length; index += 1) {
      display.draw(
        "TIME: ".length + index,
        0,
        clock[index],
        palette.statusBar.clock.foreground,
        palette.statusBar.clock.background
      );
    }
    const healthRatio = player.maxHealth > 0 ? Math.max(0, Math.min(1, player.health / player.maxHealth)) : 0;
    const greenColumns = Math.round(healthRatio * HEALTH_BAR_WIDTH);
    const barStart = statusText.length;
    for (let column = 0; column < HEALTH_BAR_WIDTH; column += 1) {
      const colors = column < greenColumns ? palette.statusBar.health.healthy : palette.statusBar.health.damaged;
      display.draw(
        barStart + column,
        0,
        " ",
        colors.background,
        colors.background
      );
    }
    const healthText = `${player.health}/${player.maxHealth}`.slice(
      0,
      HEALTH_BAR_WIDTH
    );
    const textStart = barStart + Math.floor((HEALTH_BAR_WIDTH - healthText.length) / 2);
    for (let index = 0; index < healthText.length; index += 1) {
      const column = textStart + index;
      const colors = column - barStart < greenColumns ? palette.statusBar.health.healthy : palette.statusBar.health.damaged;
      display.draw(
        column,
        0,
        healthText[index],
        colors.foreground,
        colors.background
      );
    }
    if (currentTileName) {
      const start2 = VIEWPORT_WIDTH - currentTileName.length;
      for (let index = 0; index < currentTileName.length; index += 1) {
        display.draw(
          start2 + index,
          0,
          currentTileName[index],
          palette.statusBar.foreground,
          palette.statusBar.background
        );
      }
    }
  }
  function formatGameTime(gameTimeSeconds) {
    const secondsIntoDay = getSecondsIntoDay(gameTimeSeconds);
    const hour24 = Math.floor(secondsIntoDay / 3600);
    const hour12 = hour24 % 12 || 12;
    const minutes = Math.floor(secondsIntoDay % 3600 / 60);
    const seconds = secondsIntoDay % 60;
    const period = hour24 < 12 ? "AM" : "PM";
    return `${String(hour12).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")} ${period}`;
  }
  function formatGameClock(gameTimeSeconds) {
    const secondsIntoDay = getSecondsIntoDay(gameTimeSeconds);
    const dayStart = DAY_START_HOUR * 60 * 60;
    const nightStart = NIGHT_START_HOUR * 60 * 60;
    const icon = secondsIntoDay >= dayStart && secondsIntoDay < nightStart ? "\u2600" : "\u263E";
    return `${formatGameTime(gameTimeSeconds)} ${icon}`;
  }
  function getPaletteForGameTime(gameTimeSeconds) {
    const secondsIntoDay = getSecondsIntoDay(gameTimeSeconds);
    const dayStart = DAY_START_HOUR * 60 * 60;
    const nightStart = NIGHT_START_HOUR * 60 * 60;
    if (secondsIntoDay >= dayStart && secondsIntoDay <= nightStart) {
      if (secondsIntoDay < nightStart - PALETTE_TRANSITION_SECONDS) {
        return DAY_PALETTE;
      }
      const dayAmount = (nightStart - secondsIntoDay) / PALETTE_TRANSITION_SECONDS;
      if (dayAmount === 0) {
        return NIGHT_PALETTE;
      }
      if (dayAmount === 1) {
        return DAY_PALETTE;
      }
      return interpolateGamePalette(NIGHT_PALETTE, DAY_PALETTE, dayAmount);
    }
    const dawnStart = dayStart - PALETTE_TRANSITION_SECONDS;
    if (secondsIntoDay >= dawnStart && secondsIntoDay < dayStart) {
      const dayAmount = (secondsIntoDay - dawnStart) / PALETTE_TRANSITION_SECONDS;
      if (dayAmount === 0) {
        return NIGHT_PALETTE;
      }
      return interpolateGamePalette(NIGHT_PALETTE, DAY_PALETTE, dayAmount);
    }
    return NIGHT_PALETTE;
  }
  function getSecondsIntoDay(gameTimeSeconds) {
    return (gameTimeSeconds % SECONDS_PER_DAY + SECONDS_PER_DAY) % SECONDS_PER_DAY;
  }
  function drawTerrain(display, map, viewport, visibleCells, exploredCells, palette) {
    for (let x = 0; x < VIEWPORT_WIDTH; x += 1) {
      for (let y = 0; y < VIEWPORT_HEIGHT; y += 1) {
        const mapX = viewport.x + x;
        const mapY = viewport.y + y;
        const cell = map.cells[mapX]?.[mapY];
        const visibility = cell === void 0 ? "unseen" : getCellVisibility(
          visibleCells,
          exploredCells,
          map.width,
          mapX,
          mapY
        );
        const appearance = getTileAppearance(cell, visibility, palette);
        display.draw(
          x,
          y + PLAY_AREA_TOP,
          appearance.glyph,
          appearance.foreground,
          appearance.background
        );
      }
    }
  }
  function drawCreatures(display, creatures, map, viewport, visibleCells, palette) {
    for (const creature of creatures) {
      const screenX = creature.x - viewport.x;
      const screenY = creature.y - viewport.y;
      if (isInViewport(screenX, screenY) && visibleCells.has(creature.y * map.width + creature.x)) {
        display.draw(
          screenX,
          screenY + PLAY_AREA_TOP,
          creature.glyph,
          palette.entities.creature.foreground,
          palette.entities.creature.background
        );
      }
    }
  }
  function drawGroundItems(display, groundItems, map, viewport, visibleCells, palette) {
    for (const item of groundItems) {
      const screenX = item.x - viewport.x;
      const screenY = item.y - viewport.y;
      if (isInViewport(screenX, screenY) && visibleCells.has(item.y * map.width + item.x)) {
        display.draw(
          screenX,
          screenY + PLAY_AREA_TOP,
          item.glyph,
          palette.entities.item.foreground,
          palette.entities.item.background
        );
      }
    }
  }
  function isInViewport(screenX, screenY) {
    return screenX >= 0 && screenX < VIEWPORT_WIDTH && screenY >= 0 && screenY < VIEWPORT_HEIGHT;
  }
  function drawPlayer(display, player, viewport, palette) {
    display.draw(
      player.x - viewport.x,
      player.y - viewport.y + PLAY_AREA_TOP,
      player.glyph,
      palette.entities.player.foreground,
      palette.entities.player.background
    );
  }
  function drawLookCursor(display, state, viewport, visibleCells, exploredCells, palette) {
    const { map, player, creatures, lookCursor } = state;
    if (!lookCursor) {
      return;
    }
    const { x, y } = lookCursor;
    const cell = map.cells[x]?.[y];
    const visibility = cell === void 0 ? "unseen" : getCellVisibility(visibleCells, exploredCells, map.width, x, y);
    const tile = getTileAppearance(cell, visibility, palette);
    const creature = creatures.find(
      (candidate) => candidate.x === x && candidate.y === y && visibleCells.has(candidate.y * map.width + candidate.x)
    );
    const item = (state.groundItems ?? []).find(
      (candidate) => candidate.x === x && candidate.y === y && visibleCells.has(candidate.y * map.width + candidate.x)
    );
    const glyph = player.x === x && player.y === y ? player.glyph : item?.glyph ?? creature?.glyph ?? tile.glyph;
    display.draw(
      x - viewport.x,
      y - viewport.y + PLAY_AREA_TOP,
      glyph,
      palette.cursor.foreground,
      palette.cursor.background
    );
  }
  function drawBottomPanel(display, state, palette) {
    if (state.lookCursor) {
      drawLookInformation(display, state, state.lookCursor, palette);
      return;
    }
    drawLogMessages(display, state.turn, state.logMessages, palette);
  }
  function drawLookInformation(display, state, cursor, palette) {
    const { x, y } = cursor;
    const item = (state.groundItems ?? []).find(
      (candidate) => candidate.x === x && candidate.y === y
    );
    const creature = state.creatures.find(
      (candidate) => candidate.x === x && candidate.y === y
    );
    const creatureDescription = state.player.x === x && state.player.y === y ? "it's you" : creature?.name ?? "none";
    const cell = state.map.cells[x]?.[y];
    const { foreground, background } = palette.panel;
    drawRow(
      display,
      LOG_START_ROW,
      `Item: ${item?.name ?? "none"}`,
      foreground,
      background
    );
    drawRow(
      display,
      LOG_START_ROW + 1,
      `Creature: ${creatureDescription}`,
      foreground,
      background
    );
    drawRow(
      display,
      LOG_START_ROW + 2,
      `Landscape: ${getTileName(cell)}`,
      foreground,
      background
    );
    drawRow(display, LOG_START_ROW + 3, "", foreground, background);
  }
  function drawLogMessages(display, turn, logMessages, palette) {
    for (let index = 0; index < LOG_LINE_COUNT; index += 1) {
      const message = logMessages[index];
      if (!message) {
        drawRow(
          display,
          LOG_START_ROW + index,
          "",
          palette.messages.bright,
          palette.messages.background
        );
        continue;
      }
      for (let column = 0; column < VIEWPORT_WIDTH; column += 1) {
        display.draw(
          column,
          LOG_START_ROW + index,
          message.text[column] ?? " ",
          getLogMessageColor(message, turn, palette.messages, column),
          palette.messages.background
        );
      }
    }
  }
  function getTileAppearance(cell, visibility, palette) {
    if (cell === void 0 || visibility === "unseen") {
      return { glyph: " ", ...palette.terrain.unseen };
    }
    return {
      glyph: TILE_GLYPHS[cell],
      foreground: palette.terrain[visibility][cell],
      background: palette.terrain.background
    };
  }
  function drawRow(display, y, text, foreground, background) {
    for (let x = 0; x < VIEWPORT_WIDTH; x += 1) {
      display.draw(x, y, text[x] ?? " ", foreground, background);
    }
  }
  function clearScreen(display, palette) {
    for (let y = 0; y < DISPLAY_HEIGHT2; y += 1) {
      drawRow(
        display,
        y,
        "",
        palette.screen.foreground,
        palette.screen.background
      );
    }
  }
  function drawCenteredRow(display, y, text, colors) {
    const x = Math.max(Math.floor((VIEWPORT_WIDTH - text.length) / 2), 0);
    for (let index = 0; index < text.length && x + index < VIEWPORT_WIDTH; index += 1) {
      display.draw(
        x + index,
        y,
        text[index],
        colors.foreground,
        colors.background
      );
    }
  }
  function drawVersion(display, colors) {
    const text = `Version ${BUILD_NUMBER}`;
    const visibleText = text.slice(-VIEWPORT_WIDTH);
    const x = VIEWPORT_WIDTH - visibleText.length;
    for (let index = 0; index < visibleText.length; index += 1) {
      display.draw(
        x + index,
        0,
        visibleText[index],
        colors.foreground,
        colors.background
      );
    }
  }

  // src/input.ts
  var REPEATED_ACTIONS = /* @__PURE__ */ new Set([
    "up",
    "down",
    "left",
    "right",
    "inventory-previous",
    "inventory-next"
  ]);
  function createGamepadInputState() {
    return {
      context: null,
      gamepadIndex: null,
      heldActions: /* @__PURE__ */ new Map()
    };
  }
  function installGameEventHandlers(session) {
    session.eventBus.subscribe((event) => logGameEvent(session.log, event));
    session.eventBus.subscribe((event) => {
      if (event.type === "turn-advanced" || event.type === "item-used") {
        renderGame(session);
      }
    });
    session.eventBus.subscribe((event) => {
      if (event.type === "player-died") {
        showDeathScreen(session);
      }
    });
  }
  function installGamepadInput(session) {
    if (typeof navigator === "undefined" || typeof navigator.getGamepads !== "function" || typeof requestAnimationFrame !== "function") {
      return () => {
      };
    }
    let animationFrame;
    const state = createGamepadInputState();
    const poll = (now) => {
      const actions = readGamepadActions(
        getInputContext(session),
        navigator.getGamepads(),
        state,
        now
      );
      actions.forEach((action) => handleInputAction(session, action));
      animationFrame = requestAnimationFrame(poll);
    };
    animationFrame = requestAnimationFrame(poll);
    return () => cancelAnimationFrame(animationFrame);
  }
  function readGamepadActions(context, gamepads, state, now) {
    const gamepad = selectGamepad(gamepads);
    if (!gamepad) {
      resetGamepadState(state);
      return [];
    }
    if (state.context !== context || state.gamepadIndex !== gamepad.index) {
      resetGamepadState(state);
      state.context = context;
      state.gamepadIndex = gamepad.index;
    }
    const activeActions = getActiveGamepadActions(context, gamepad);
    const nextHeldActions = /* @__PURE__ */ new Map();
    const actions = [];
    activeActions.forEach((action) => {
      const held = state.heldActions.get(action);
      if (!held) {
        nextHeldActions.set(action, {
          firstPressedAt: now,
          lastEmittedAt: now
        });
        actions.push(action);
        return;
      }
      nextHeldActions.set(action, held);
      const repeatDelay = held.lastEmittedAt === held.firstPressedAt ? GAMEPAD_REPEAT_DELAY_MS : GAMEPAD_REPEAT_INTERVAL_MS;
      if (REPEATED_ACTIONS.has(action) && now - held.lastEmittedAt >= repeatDelay) {
        held.lastEmittedAt = now;
        actions.push(action);
      }
    });
    state.heldActions = nextHeldActions;
    return actions;
  }
  function selectGamepad(gamepads) {
    const connected = gamepads.filter(
      (gamepad) => gamepad?.connected === true
    );
    return connected.find((gamepad) => gamepad.mapping === "standard") ?? connected[0] ?? null;
  }
  function getActiveGamepadActions(context, gamepad) {
    const controls = GAMEPAD_CONTROLS.get(context);
    if (!controls) {
      return [];
    }
    const actions = /* @__PURE__ */ new Set();
    if (controls.has("any-button") && gamepad.buttons.some(isButtonActive)) {
      actions.add("start");
    }
    controls.forEach((action, control) => {
      if (isGamepadControlActive(control, gamepad)) {
        actions.add(action);
      }
    });
    return collapseDirectionalActions([...actions]);
  }
  function isGamepadControlActive(control, gamepad) {
    const button = /^button:(\d+)$/.exec(control);
    if (button) {
      return isButtonActive(gamepad.buttons[Number(button[1])]);
    }
    const axis = /^axis:(\d+):(-?1)$/.exec(control);
    if (!axis) {
      return false;
    }
    const value = gamepad.axes[Number(axis[1])] ?? 0;
    return Number(axis[2]) < 0 ? value <= -GAMEPAD_AXIS_DEADZONE : value >= GAMEPAD_AXIS_DEADZONE;
  }
  function isButtonActive(button) {
    return button?.pressed === true || (button?.value ?? 0) >= 0.5;
  }
  function collapseDirectionalActions(actions) {
    let directionFound = false;
    let inventoryDirectionFound = false;
    return actions.filter((action) => {
      if (isDirectionAction(action)) {
        if (directionFound) {
          return false;
        }
        directionFound = true;
      }
      if (action === "inventory-previous" || action === "inventory-next") {
        if (inventoryDirectionFound) {
          return false;
        }
        inventoryDirectionFound = true;
      }
      return true;
    });
  }
  function resetGamepadState(state) {
    state.context = null;
    state.gamepadIndex = null;
    state.heldActions.clear();
  }
  function getInputContext(session) {
    if (!session.gameStarted) {
      return "welcome";
    }
    if (session.devTerminal) {
      return "terminal";
    }
    if (session.gameOver) {
      return "game-over";
    }
    if (session.helpOpen) {
      return "help";
    }
    if (session.lookCursor) {
      return "look";
    }
    if (session.inventoryOpen) {
      return "inventory";
    }
    return "gameplay";
  }
  function getKeyboardAction(context, key) {
    const controls = KEYBOARD_CONTROLS.get(context);
    if (!controls) {
      return null;
    }
    if (context === "welcome") {
      return controls.get("any") ?? null;
    }
    const normalizedKey = key.length === 1 ? key.toLowerCase() : key;
    return controls.get(normalizedKey) ?? null;
  }
  function handleKeyDown(session, event, developerMode = DEVELOPER_MODE) {
    if (developerMode && event.key === "`") {
      if (session.devTerminal) {
        closeDevTerminal(session);
      } else if (getInputContext(session) === "gameplay") {
        openDevTerminal(session);
      }
      event.preventDefault();
      return;
    }
    if (session.devTerminal) {
      if (session.game) {
        const location = session.game.maps[session.game.currentMapId];
        const result = handleDevTerminalKey(
          session.devTerminal,
          event.key,
          location
        );
        if (result === "close") {
          closeDevTerminal(session);
        } else if (result === "render") {
          renderDevTerminal(session);
        }
      } else {
        closeDevTerminal(session);
      }
      event.preventDefault();
      return;
    }
    const action = getKeyboardAction(getInputContext(session), event.key);
    if (action && handleInputAction(session, action)) {
      event.preventDefault();
    }
  }
  function handleInputAction(session, action) {
    const context = getInputContext(session);
    if (!hasAction(KEYBOARD_CONTROLS.get(context), action) && !hasAction(GAMEPAD_CONTROLS.get(context), action)) {
      return false;
    }
    if (action === "start") {
      startGame(session);
      return true;
    }
    if (action === "restart") {
      startGame(session);
      return true;
    }
    if (action === "close") {
      if (session.helpOpen) {
        session.helpOpen = false;
      } else if (session.lookCursor) {
        session.lookCursor = void 0;
      } else if (session.inventoryOpen) {
        session.inventoryOpen = false;
      }
      renderGame(session);
      return true;
    }
    if (context === "help") {
      return false;
    }
    if (context === "look" && isDirectionAction(action)) {
      moveLookCursor(session, action);
      return true;
    }
    if (context === "inventory") {
      if (action === "inventory-previous" || action === "inventory-next") {
        moveInventorySelection(session, action);
        return true;
      }
      if (action === "confirm") {
        useSelectedInventoryItem(session);
        return true;
      }
      return false;
    }
    if (action === "help") {
      session.helpOpen = true;
      session.inventoryOpen = false;
      session.lookCursor = void 0;
      session.renderer.showHelpScreen(session.game?.gameTimeSeconds ?? 0);
      return true;
    }
    if (action === "look") {
      openLookMode(session);
      return true;
    }
    if (action === "inventory") {
      openInventory(session);
      return true;
    }
    if (isTurnAction(action)) {
      advanceTurn(session, action);
      return true;
    }
    return false;
  }
  function hasAction(controls, action) {
    if (!controls) {
      return false;
    }
    return [...controls.values()].includes(action);
  }
  function openLookMode(session) {
    if (!session.game) {
      return;
    }
    const player = session.game.maps[session.game.currentMapId].player;
    session.lookCursor = { x: player.x, y: player.y };
    renderGame(session);
  }
  function moveLookCursor(session, direction) {
    if (!session.game || !session.lookCursor) {
      return;
    }
    const location = session.game.maps[session.game.currentMapId];
    const viewport = getViewportOffset(location.map, location.player);
    const nextPosition = {
      up: { x: session.lookCursor.x, y: session.lookCursor.y - 1 },
      down: { x: session.lookCursor.x, y: session.lookCursor.y + 1 },
      left: { x: session.lookCursor.x - 1, y: session.lookCursor.y },
      right: { x: session.lookCursor.x + 1, y: session.lookCursor.y }
    }[direction];
    session.lookCursor = {
      x: Math.max(
        viewport.x,
        Math.min(viewport.x + VIEWPORT_WIDTH - 1, nextPosition.x)
      ),
      y: Math.max(
        viewport.y,
        Math.min(viewport.y + VIEWPORT_HEIGHT - 1, nextPosition.y)
      )
    };
    renderGame(session);
  }
  function openInventory(session) {
    if (!session.game) {
      return;
    }
    session.inventoryOpen = true;
    session.inventorySelection = 0;
    renderInventory(session);
  }
  function moveInventorySelection(session, action) {
    if (!session.game) {
      return;
    }
    const itemCount = getInventoryEntries(session.game.inventory).length;
    if (itemCount === 0) {
      session.inventorySelection = 0;
      renderInventory(session);
      return;
    }
    const offset = action === "inventory-previous" ? -1 : 1;
    session.inventorySelection = (session.inventorySelection + offset + itemCount) % itemCount;
    renderInventory(session);
  }
  function useSelectedInventoryItem(session) {
    if (!session.game) {
      return;
    }
    const entry = getInventoryEntries(session.game.inventory)[session.inventorySelection];
    if (!entry) {
      return;
    }
    const transition = advanceInventoryUse(session.game, entry.key);
    if (transition.events.length === 0) {
      return;
    }
    session.game = transition.game;
    session.inventoryOpen = false;
    session.inventorySelection = 0;
    session.eventBus.dispatch(transition.events);
  }
  function advanceTurn(session, action) {
    if (!session.game) {
      return;
    }
    const transition = advancePlayerTurn(session.game, action);
    if (transition.events.length === 0) {
      return;
    }
    session.game = transition.game;
    session.eventBus.dispatch(transition.events);
  }
  function renderInventory(session) {
    if (!session.game) {
      return;
    }
    const location = session.game.maps[session.game.currentMapId];
    session.renderer.showInventoryScreen(
      location.player,
      session.game.gameTimeSeconds,
      session.game.inventory,
      session.inventorySelection,
      getTileName(location.map.cells[location.player.x]?.[location.player.y])
    );
  }
  function isDirectionAction(action) {
    return action === "up" || action === "down" || action === "left" || action === "right";
  }
  function isTurnAction(action) {
    return isDirectionAction(action) || action === "wait" || action === "enter" || action === "ascend" || action === "contextual";
  }
  function showDeathScreen(session) {
    if (!session.game) {
      return;
    }
    session.gameOver = true;
    session.renderer.showWindow(
      `You died after ${session.game.turn} turns. Press Enter or Cross/A to restart.`,
      session.game.gameTimeSeconds
    );
  }
  function startGame(session) {
    session.log = new MessageLog();
    session.game = createGameState();
    session.gameStarted = true;
    session.log.add("Welcome to Vampire Amnesia", session.game.turn, "welcome");
    session.lookCursor = void 0;
    session.inventoryOpen = false;
    session.inventorySelection = 0;
    session.helpOpen = false;
    session.gameOver = false;
    session.devTerminal = void 0;
    renderGame(session);
  }
  function openDevTerminal(session) {
    if (!session.game) {
      return;
    }
    session.devTerminal = createDevTerminal();
    renderDevTerminal(session);
  }
  function closeDevTerminal(session) {
    session.devTerminal = void 0;
    renderGame(session);
  }
  function renderDevTerminal(session) {
    if (!session.devTerminal || !session.game) {
      return;
    }
    session.renderer.showDevTerminal(
      session.devTerminal,
      session.game.gameTimeSeconds
    );
  }
  function renderGame(session) {
    if (!session.game) {
      return;
    }
    const location = session.game.maps[session.game.currentMapId];
    session.renderer.render({
      map: location.map,
      player: location.player,
      creatures: location.creatures,
      groundItems: location.groundItems,
      exploredCells: location.exploredCells,
      logMessages: session.log.getVisibleMessages(
        session.game.turn,
        LOG_LINE_COUNT
      ),
      lookCursor: session.lookCursor,
      gameTimeSeconds: session.game.gameTimeSeconds,
      turn: session.game.turn
    });
  }

  // src/gameEvents.ts
  var GameEventBus = class {
    constructor() {
      this.listeners = /* @__PURE__ */ new Set();
    }
    subscribe(listener) {
      this.listeners.add(listener);
      return () => {
        this.listeners.delete(listener);
      };
    }
    dispatch(events) {
      for (const event of events) {
        for (const listener of this.listeners) {
          listener(event);
        }
      }
    }
  };

  // src/main.ts
  function start(target) {
    const renderer = createRenderer(target);
    const session = {
      renderer,
      log: new MessageLog(),
      eventBus: new GameEventBus(),
      gameOver: false,
      helpOpen: false,
      gameStarted: false,
      inventoryOpen: false,
      inventorySelection: 0
    };
    installGameEventHandlers(session);
    installGamepadInput(session);
    renderer.showWelcomeScreen();
    renderer.canvas.addEventListener(
      "keydown",
      (event) => handleKeyDown(session, event)
    );
    renderer.canvas.focus();
  }
  if (typeof window !== "undefined") {
    window.VampireAmnesia = { start };
  }
})();
