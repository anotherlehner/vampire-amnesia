import { chooseCreatureIntent } from "./creatureAi";
import { rollD20, type RandomSource } from "./dice";
import type {
  CreatureAIContext,
  CreatureMovement,
} from "./creatureAi";
import {
  ACTION_TIME_SECONDS,
  CELLULAR_CREATURES_PER_TYPE,
  CAVE_ENTRANCE,
  DAY_START_HOUR,
  EXPERIENCE_PER_MONSTER_KILL,
  GAME_START_TIME_SECONDS,
  KEYBOARD_CONTROLS,
  NIGHT_START_HOUR,
  PALETTE_TRANSITION_SECONDS,
  PLAYER_ATTACK_DAMAGE,
  ROCK,
  SECONDS_PER_DAY,
  PLAYER_HEALTH_PER_LEVEL,
  SKILL_SUCCESS_THRESHOLD,
  STAIRS_DOWN,
  STAIRS_UP,
  SUN_WARNING_SECONDS_BEFORE_TRANSITION,
  TREE,
  VIEWPORT_HEIGHT,
  VIEWPORT_WIDTH,
  WALL,
} from "./constants";
import {
  createCreatures,
  createHealthPotion,
  createPlayer,
} from "./factory";
import type {
  BaseItem,
  CombatDamage,
  Creature,
  CreatureAIState,
  CreatureTurnResult,
  Direction,
  GameMap,
  GameMapState,
  GameEvent,
  GameState,
  GameTransition,
  InventoryEntry,
  InventoryUseResult,
  MapCell,
  Player,
  PlayerTurnResult,
  Skill,
  SkillUseResult,
  TurnAction,
} from "./model";
import {
  blocksMovementOrVision,
  createCaveLevel,
  createCellularMap,
} from "./map";
import { awardPlayerExperience } from "./progression";

export function takeCreatureTurns(
  map: GameMap,
  player: Player,
  creatures: Creature[],
  random: RandomSource = Math.random,
  skipCreatureAI?: CreatureAIState,
): CreatureTurnResult {
  let updatedPlayer = player;
  let updatedCreatures = [...creatures];
  const attacks: CreatureTurnResult["attacks"] = [];
  const actions: CreatureTurnResult["actions"] = [];

  for (const originalCreature of creatures) {
    if (originalCreature.ai === skipCreatureAI || updatedPlayer.health <= 0) {
      continue;
    }

    const creature = updatedCreatures.find(
      (candidate) => candidate.ai === originalCreature.ai,
    );
    if (!creature) {
      continue;
    }

    const context: CreatureAIContext = {
      creature,
      player: updatedPlayer,
      nearbyPlayer:
        Math.max(
          Math.abs(creature.x - updatedPlayer.x),
          Math.abs(creature.y - updatedPlayer.y),
        ) <= 1,
      random,
      isTree: (x, y) => map.cells[x]?.[y] === TREE,
      isGround: (x, y) => {
        const cell = map.cells[x]?.[y];
        return cell !== undefined && cell !== WALL && cell !== TREE;
      },
      canMoveTo: (x, y, movement) =>
        canCreatureMoveTo(
          map,
          updatedPlayer,
          updatedCreatures,
          creature,
          x,
          y,
          movement,
        ),
    };
    const intent = chooseCreatureIntent(context);

    if (intent.type === "attack") {
      const skill = useSkill(creature.skills[0], random);
      const damage = skill.success
        ? Math.min(creature.damage, updatedPlayer.health)
        : 0;
      if (skill.success && damage > 0) {
        updatedPlayer = {
          ...updatedPlayer,
          health: updatedPlayer.health - damage,
        };
      }
      attacks.push({ creatureName: creature.name, damage, skill });
      actions.push({
        type: "attack",
        creatureName: creature.name,
        damage,
        skill,
      });
    } else if (intent.type === "move") {
      actions.push({
        type: "move",
        creatureName: creature.name,
        from: { x: creature.x, y: creature.y },
        to: { x: intent.x, y: intent.y },
      });
      updatedCreatures = updatedCreatures.map((candidate) =>
        candidate.ai === creature.ai
          ? { ...candidate, x: intent.x, y: intent.y }
          : candidate,
      );
    }
  }

  return {
    player: updatedPlayer,
    creatures: updatedCreatures,
    attacks,
    actions,
  };
}

function canCreatureMoveTo(
  map: GameMap,
  player: Player,
  creatures: Creature[],
  creature: Creature,
  x: number,
  y: number,
  movement: CreatureMovement,
): boolean {
  if (
    x < 0 ||
    x >= map.width ||
    y < 0 ||
    y >= map.height ||
    (x === player.x && y === player.y) ||
    isTransitionCell(map.cells[x]?.[y]) ||
    creatures.some(
      (other) =>
        other.ai !== creature.ai && other.x === x && other.y === y,
    )
  ) {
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

function isTransitionCell(cell: MapCell | undefined): boolean {
  return (
    cell === CAVE_ENTRANCE || cell === STAIRS_UP || cell === STAIRS_DOWN
  );
}

export function pickUpItemsAtPosition(
  player: Player,
  groundItems: BaseItem[],
): { pickedUp: BaseItem[]; remainingItems: BaseItem[] } {
  const pickedUp = groundItems.filter(
    (item) => item.x === player.x && item.y === player.y,
  );
  const remainingItems = groundItems.filter(
    (item) => item.x !== player.x || item.y !== player.y,
  );
  return { pickedUp, remainingItems };
}

export function getInventoryEntries(inventory: BaseItem[]): InventoryEntry[] {
  const groupedItems = new Map<string, { count: number; item: BaseItem }>();
  for (const item of inventory) {
    const group = groupedItems.get(item.name);
    if (group) {
      group.count += 1;
    } else {
      groupedItems.set(item.name, { count: 1, item });
    }
  }

  return [...groupedItems.entries()]
    .sort(([firstName], [secondName]) => firstName.localeCompare(secondName))
    .map(([name, group], index) => ({
      key: String.fromCharCode("a".charCodeAt(0) + index),
      name,
      count: group.count,
      item: group.item,
    }));
}

export function useInventoryItem(
  player: Player,
  inventory: BaseItem[],
  key: string,
  turn: number,
): InventoryUseResult | null {
  const entry = getInventoryEntries(inventory).find(
    (candidate) => candidate.key === key.toLowerCase(),
  );
  if (!entry || !("type" in entry.item) || entry.item.type !== "health-potion") {
    return null;
  }

  const itemIndex = inventory.indexOf(entry.item);
  const updatedPlayer = {
    ...player,
    health: Math.min(player.health + 10, player.maxHealth),
  };
  return {
    player: updatedPlayer,
    inventory: inventory.filter((_, index) => index !== itemIndex),
    events: [
      {
        type: "item-used",
        itemName: entry.item.name,
        healthRestored: updatedPlayer.health - player.health,
        turn,
      },
    ],
  };
}

export function getViewportOffset(
  map: GameMap,
  player: Player,
): { x: number; y: number } {
  return {
    x: Math.min(
      Math.max(player.x - Math.floor(VIEWPORT_WIDTH / 2), 0),
      Math.max(map.width - VIEWPORT_WIDTH, 0),
    ),
    y: Math.min(
      Math.max(player.y - Math.floor(VIEWPORT_HEIGHT / 2), 0),
      Math.max(map.height - VIEWPORT_HEIGHT, 0),
    ),
  };
}

export function movePlayer(
  player: Player,
  map: GameMap,
  direction: Direction,
  creatures: Creature[] = [],
  random: RandomSource = Math.random,
): PlayerTurnResult {
  const nextPosition = {
    up: { x: player.x, y: player.y - 1 },
    down: { x: player.x, y: player.y + 1 },
    left: { x: player.x - 1, y: player.y },
    right: { x: player.x + 1, y: player.y },
  }[direction];

  if (
    nextPosition.x < 0 ||
    nextPosition.x >= map.width ||
    nextPosition.y < 0 ||
    nextPosition.y >= map.height
  ) {
    return { player, creatures };
  }

  const targetCreature = creatures.find(
    (creature) =>
      creature.x === nextPosition.x && creature.y === nextPosition.y,
  );
  if (targetCreature) {
    return resolveCreatureCollision(
      player,
      creatures,
      targetCreature,
      random,
    );
  }

  if (blocksMovementOrVision(map.cells[nextPosition.x][nextPosition.y])) {
    return {
      player,
      creatures,
      blockedBy: map.cells[nextPosition.x][nextPosition.y],
    };
  }

  return {
    player: { ...player, ...nextPosition },
    creatures,
  };
}

function resolveCreatureCollision(
  player: Player,
  creatures: Creature[],
  targetCreature: Creature,
  random: RandomSource,
): PlayerTurnResult {
  const playerAttack = useSkill(player.skills[0], random);
  const creatureCounterattack = useSkill(targetCreature.skills[0], random);
  const damageToCreature = playerAttack.success
    ? Math.min(PLAYER_ATTACK_DAMAGE, targetCreature.health)
    : 0;
  const creatureDied =
    playerAttack.success && damageToCreature >= targetCreature.health;
  const experienceGained = creatureDied
    ? EXPERIENCE_PER_MONSTER_KILL
    : 0;
  const progressedPlayer = creatureDied
    ? awardPlayerExperience(player, experienceGained)
    : player;
  const damageToPlayer = creatureCounterattack.success
    ? Math.min(targetCreature.damage, progressedPlayer.health)
    : 0;
  const attackedCreature = {
    ...targetCreature,
    health: targetCreature.health - damageToCreature,
    ai: { ...targetCreature.ai, hostile: true, provoked: true },
  };
  const updatedCreatures = creatures
    .map((creature) =>
      creature === targetCreature
        ? attackedCreature
        : creature,
    )
    .filter((creature) => creature.health > 0);

  return {
    player: {
      ...progressedPlayer,
      health: progressedPlayer.health - damageToPlayer,
    },
    creatures: updatedCreatures,
    attackedCreatureAI: attackedCreature.ai,
    combatDamage: {
      creatureName: targetCreature.name,
      damageToCreature,
      damageToPlayer,
      creatureDied,
      playerAttack,
      creatureCounterattack,
      experienceGained,
    },
  };
}

export function createGameState(): GameState {
  const map = createCellularMap();
  const player = createPlayer(map);
  const forest: GameMapState = {
    id: "forest",
    map,
    player,
    creatures: createCreatures(map, player, CELLULAR_CREATURES_PER_TYPE),
    groundItems: [createHealthPotion(player.x + 1, player.y)],
    exploredCells: new Set<number>(),
  };
  return {
    currentMapId: forest.id,
    mapStack: [forest.id],
    maps: { [forest.id]: forest },
    inventory: [],
    turn: 1,
    gameTimeSeconds: GAME_START_TIME_SECONDS,
  };
}

export function advancePlayerTurn(
  game: GameState,
  action: TurnAction | null,
  random: RandomSource = Math.random,
): GameTransition {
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
    const entered =
      current.map.environment === "cave"
        ? descendCave(game)
        : enterCave(game);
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
  const direction =
    action === "up" ||
    action === "down" ||
    action === "left" ||
    action === "right"
      ? action
      : null;
  const result = direction
    ? movePlayer(
        location.player,
        location.map,
        direction,
        location.creatures,
        random,
      )
    : { player: location.player, creatures: location.creatures };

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
    random,
  );
}

export function advanceInventoryUse(
  game: GameState,
  key: string,
  random: RandomSource = Math.random,
): GameTransition {
  const turn = game.turn + 1;
  const location = game.maps[game.currentMapId];
  const result = useInventoryItem(
    location.player,
    game.inventory,
    key,
    turn,
  );
  if (!result) {
    return { game, events: [] };
  }

  return completePlayerTurn(
    game,
    game,
    {
      player: result.player,
      creatures: location.creatures,
    },
    result.inventory,
    ACTION_TIME_SECONDS.useInventoryItem,
    result.events,
    random,
  );
}

export function getSunTransitionEvents(
  previousTimeSeconds: number,
  nextTimeSeconds: number,
  turn: number,
): GameEvent[] {
  if (nextTimeSeconds <= previousTimeSeconds) {
    return [];
  }

  const warningOffsets: ReadonlyArray<{
    secondsIntoDay: number;
    type: "sunrise-warning" | "sunset-warning";
  }> = [
    {
      secondsIntoDay:
        DAY_START_HOUR * 60 * 60 -
        PALETTE_TRANSITION_SECONDS -
        SUN_WARNING_SECONDS_BEFORE_TRANSITION,
      type: "sunrise-warning",
    },
    {
      secondsIntoDay:
        NIGHT_START_HOUR * 60 * 60 -
        PALETTE_TRANSITION_SECONDS -
        SUN_WARNING_SECONDS_BEFORE_TRANSITION,
      type: "sunset-warning",
    },
  ];
  const firstDay = Math.floor(previousTimeSeconds / SECONDS_PER_DAY);
  const lastDay = Math.floor(nextTimeSeconds / SECONDS_PER_DAY);
  const events: GameEvent[] = [];

  for (let day = firstDay; day <= lastDay; day += 1) {
    for (const warning of warningOffsets) {
      const warningTime = day * SECONDS_PER_DAY + warning.secondsIntoDay;
      if (
        warningTime > previousTimeSeconds &&
        warningTime <= nextTimeSeconds
      ) {
        events.push({ type: warning.type, turn });
      }
    }
  }

  return events;
}

function completePlayerTurn(
  originalGame: GameState,
  turnState: GameState,
  playerTurn: PlayerTurnResult,
  inventory: BaseItem[],
  actionTimeSeconds: number,
  initialEvents: readonly GameEvent[] = [],
  random: RandomSource = Math.random,
): GameTransition {
  const location = turnState.maps[turnState.currentMapId];
  const pickup = pickUpItemsAtPosition(
    playerTurn.player,
    location.groundItems,
  );
  const turn = turnState.turn + 1;
  const creatureTurn = takeCreatureTurns(
    location.map,
    playerTurn.player,
    playerTurn.creatures,
    random,
    playerTurn.attackedCreatureAI,
  );

  const nextGame: GameState = {
    ...turnState,
    maps: {
      ...turnState.maps,
      [location.id]: {
        ...location,
        player: creatureTurn.player,
        creatures: creatureTurn.creatures,
        groundItems: pickup.remainingItems,
      },
    },
    inventory: [...inventory, ...pickup.pickedUp],
    turn,
    gameTimeSeconds:
      turnState.gameTimeSeconds +
      actionTimeSeconds +
      pickup.pickedUp.length * ACTION_TIME_SECONDS.pickup,
  };
  const events: GameEvent[] = [...initialEvents];

  if (originalGame.currentMapId !== nextGame.currentMapId) {
    events.push({
      type: "map-changed",
      fromMapId: originalGame.currentMapId,
      toMapId: nextGame.currentMapId,
      turn,
    });
  }
  if (
    playerTurn.player.x !== location.player.x ||
    playerTurn.player.y !== location.player.y
  ) {
    events.push({
      type: "player-moved",
      from: { x: location.player.x, y: location.player.y },
      to: { x: playerTurn.player.x, y: playerTurn.player.y },
      turn,
    });
  }
  if (playerTurn.blockedBy !== undefined) {
    events.push({
      type: "player-blocked",
      tile: playerTurn.blockedBy,
      turn,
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
      experienceGained,
    } = playerTurn.combatDamage;
    events.push({
      type: "player-attacked-creature",
      creatureName,
      damageToCreature,
      damageToPlayer,
      playerAttack,
      creatureCounterattack,
      experienceGained,
      turn,
    });
    if (creatureDied) {
      events.push({ type: "creature-died", creatureName, turn });
    }
    for (
      let level = location.player.level + 1;
      level <= playerTurn.player.level;
      level += 1
    ) {
      events.push({
        type: "player-leveled-up",
        level,
        maxHealth:
          location.player.maxHealth +
          (level - location.player.level) * PLAYER_HEALTH_PER_LEVEL,
        turn,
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
        turn,
      });
    } else {
      events.push({
        type: "creature-attacked-player",
        creatureName: action.creatureName,
        damage: action.damage,
        skill: action.skill,
        turn,
      });
    }
  }

  events.push(
    ...getSunTransitionEvents(
      turnState.gameTimeSeconds,
      nextGame.gameTimeSeconds,
      turn,
    ),
  );
  events.push({ type: "turn-advanced", turn });
  if (location.player.health > 0 && creatureTurn.player.health === 0) {
    events.push({ type: "player-died", turn });
  }

  return { game: nextGame, events };
}

export function getDirection(key: string): Direction | null {
  const action = KEYBOARD_CONTROLS.get("gameplay")?.get(key);
  if (
    action === "up" ||
    action === "down" ||
    action === "left" ||
    action === "right"
  ) {
    return action;
  }
  return null;
}

export function getTurnAction(key: string): TurnAction | null {
  const action = KEYBOARD_CONTROLS.get("gameplay")?.get(key);
  if (
    action === "up" ||
    action === "down" ||
    action === "left" ||
    action === "right" ||
    action === "wait" ||
    action === "enter" ||
    action === "ascend"
  ) {
    return action;
  }
  return null;
}

function enterCave(game: GameState): GameState | null {
  const forest = game.maps[game.currentMapId];
  if (forest.map.cells[forest.player.x]?.[forest.player.y] !== CAVE_ENTRANCE) {
    return null;
  }
  const entrance = forest.map.caveEntrances?.find(
    ({ x, y }) => x === forest.player.x && y === forest.player.y,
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
      forest.player,
    );
  } else {
    maps[caveId] = {
      ...maps[caveId],
      player: copyPlayerProgression(forest.player, maps[caveId].player),
    };
  }
  return {
    ...game,
    currentMapId: caveId,
    mapStack: [...game.mapStack, caveId],
    maps,
  };
}

function getContextualMapAction(
  game: GameState,
): "enter" | "ascend" | null {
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

function descendCave(game: GameState): GameState | null {
  const current = game.maps[game.currentMapId];
  if (current.map.cells[current.player.x]?.[current.player.y] !== STAIRS_DOWN) {
    return null;
  }
  if (current.caveEntranceId === undefined || current.depth === undefined) {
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
      current.player,
    );
  } else {
    maps[nextId] = {
      ...maps[nextId],
      player: copyPlayerProgression(current.player, maps[nextId].player),
    };
  }
  return {
    ...game,
    currentMapId: nextId,
    mapStack: [...game.mapStack, nextId],
    maps,
  };
}

function ascendMap(game: GameState): GameState | null {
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
          ...current.returnPosition,
        },
      },
    },
  };
}

function createCaveMapState(
  id: string,
  caveEntranceId: string,
  depth: number,
  parentMapId: string,
  returnPosition: { x: number; y: number },
  sourcePlayer: Player,
): GameMapState {
  const caveLevel = createCaveLevel();
  return {
    id,
    map: caveLevel.map,
    player: {
      ...sourcePlayer,
      ...caveLevel.start,
    },
    creatures: [],
    groundItems: caveLevel.mushrooms,
    exploredCells: new Set<number>(),
    caveEntranceId,
    depth,
    parentMapId,
    returnPosition,
  };
}

function getCaveMapId(caveEntranceId: string, depth: number): string {
  return `cave:${caveEntranceId}:${depth}`;
}

function copyPlayerProgression(source: Player, target: Player): Player {
  return {
    ...target,
    health: source.health,
    maxHealth: source.maxHealth,
    level: source.level,
    experience: source.experience,
    skills: source.skills,
  };
}

export function useSkill(
  skill: Skill,
  random: RandomSource = Math.random,
): SkillUseResult {
  const roll = rollD20(random);
  return {
    skillName: skill.name,
    roll,
    success: roll > SKILL_SUCCESS_THRESHOLD,
  };
}
