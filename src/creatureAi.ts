import type { Creature, Player } from "./model";

export type CreatureAIType = "ape" | "monkey" | "gargoyle" | "tortoise";
export type CreatureMovement = "ground" | "tree" | "flying";

export type CreatureIntent =
  | { type: "move"; x: number; y: number }
  | { type: "attack" }
  | { type: "wait" };

export interface CreatureAIContext {
  creature: Creature;
  player: Player;
  nearbyPlayer: boolean;
  random: () => number;
  canMoveTo: (x: number, y: number, movement: CreatureMovement) => boolean;
  isGround: (x: number, y: number) => boolean;
  isTree: (x: number, y: number) => boolean;
}

type CreatureAIStrategy = (context: CreatureAIContext) => CreatureIntent;

const STRATEGIES: Record<CreatureAIType, CreatureAIStrategy> = {
  ape: chooseApeIntent,
  monkey: chooseMonkeyIntent,
  gargoyle: chooseGargoyleIntent,
  tortoise: chooseTortoiseIntent,
};

const DIRECTIONS = [
  { x: 0, y: -1 },
  { x: 0, y: 1 },
  { x: -1, y: 0 },
  { x: 1, y: 0 },
] as const;

const APE_HOME_RADIUS = 5;
const MONKEY_HOME_RADIUS = 10;
const GARGOYLE_ALERT_RADIUS = 10;
const APE_WAIT_CHANCE = 0.75;
const TORTOISE_WAIT_CHANCE = 0.9;
const MONKEY_TREE_PREFERENCE = 0.8;
const AGGRESSIVE_MOVEMENT: Record<CreatureAIType, CreatureMovement> = {
  ape: "ground",
  monkey: "tree",
  gargoyle: "flying",
  tortoise: "ground",
};

export function chooseCreatureIntent(
  context: CreatureAIContext,
): CreatureIntent {
  if (context.creature.ai.provoked) {
    return chooseAggressiveIntent(context);
  }
  return STRATEGIES[context.creature.ai.type](context);
}

function chooseAggressiveIntent(context: CreatureAIContext): CreatureIntent {
  if (context.creature.ai.type === "monkey") {
    return moveTowardCandidates(context, getMonkeyTreeMoves(context));
  }
  return moveTowardPlayer(
    context,
    AGGRESSIVE_MOVEMENT[context.creature.ai.type],
  );
}

function chooseApeIntent(context: CreatureAIContext): CreatureIntent {
  if (context.random() < APE_WAIT_CHANCE) {
    return { type: "wait" };
  }

  const { creature, player } = context;
  const playerInTerritory =
    chebyshevDistance(
      player.x,
      player.y,
      creature.ai.originX,
      creature.ai.originY,
    ) <= APE_HOME_RADIUS;
  if (creature.ai.hostile && playerInTerritory) {
    return moveTowardPlayer(context, "ground", APE_HOME_RADIUS);
  }
  return chooseRandomMove(context, "ground", APE_HOME_RADIUS);
}

function chooseMonkeyIntent(context: CreatureAIContext): CreatureIntent {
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

function chooseTortoiseIntent(context: CreatureAIContext): CreatureIntent {
  if (context.random() < TORTOISE_WAIT_CHANCE) {
    return { type: "wait" };
  }
  return chooseRandomMove(context, "ground");
}

function chooseGargoyleIntent(context: CreatureAIContext): CreatureIntent {
  const distanceToPlayer = chebyshevDistance(
    context.creature.x,
    context.creature.y,
    context.player.x,
    context.player.y,
  );
  if (distanceToPlayer <= GARGOYLE_ALERT_RADIUS) {
    console.log("Gargoyle is moving toward player");
    return moveTowardPlayer(context, "flying");
  }
  console.log("Gargoyle is moving randomly");
  return chooseRandomMove(context, "flying");
}

function moveTowardPlayer(
  context: CreatureAIContext,
  movement: CreatureMovement,
  homeRadius?: number,
): CreatureIntent {
  const { creature, player } = context;
  if (chebyshevDistance(creature.x, creature.y, player.x, player.y) <= 1) {
    return { type: "attack" };
  }

  const currentDistance = manhattanDistance(
    creature.x,
    creature.y,
    player.x,
    player.y,
  );
  const candidates = getMoves(context, movement, homeRadius).filter(
    ({ x, y }) =>
      manhattanDistance(x, y, player.x, player.y) < currentDistance,
  );
  return moveTowardCandidates(context, candidates);
}

function moveTowardCandidates(
  context: CreatureAIContext,
  candidates: Array<{ x: number; y: number }>,
): CreatureIntent {
  const { creature, player } = context;
  if (chebyshevDistance(creature.x, creature.y, player.x, player.y) <= 1) {
    return { type: "attack" };
  }

  const currentDistance = manhattanDistance(
    creature.x,
    creature.y,
    player.x,
    player.y,
  );
  return chooseCandidate(
    context,
    candidates.filter(
      ({ x, y }) =>
        manhattanDistance(x, y, player.x, player.y) < currentDistance,
    ),
  );
}

function getMonkeyTreeMoves(
  context: CreatureAIContext,
  homeRadius?: number,
): Array<{ x: number; y: number }> {
  const { creature } = context;
  if (
    context.isTree(creature.x, creature.y) &&
    !isAdjacentToGround(context, creature.x, creature.y)
  ) {
    return [];
  }
  return getMoves(context, "tree", homeRadius).filter(
    ({ x, y }) =>
      context.isTree(x, y) && isAdjacentToGround(context, x, y),
  );
}

function isAdjacentToGround(
  context: CreatureAIContext,
  x: number,
  y: number,
): boolean {
  return DIRECTIONS.some(({ x: dx, y: dy }) =>
    context.isGround(x + dx, y + dy),
  );
}

function chooseRandomMove(
  context: CreatureAIContext,
  movement: CreatureMovement,
  homeRadius?: number,
): CreatureIntent {
  return chooseCandidate(context, getMoves(context, movement, homeRadius));
}

function getMoves(
  context: CreatureAIContext,
  movement: CreatureMovement,
  homeRadius?: number,
): Array<{ x: number; y: number }> {
  const { creature } = context;
  return DIRECTIONS
    .map(({ x, y }) => ({ x: creature.x + x, y: creature.y + y }))
    .filter(({ x, y }) => {
      if (!context.canMoveTo(x, y, movement)) {
        return false;
      }
      return (
        homeRadius === undefined ||
        chebyshevDistance(x, y, creature.ai.originX, creature.ai.originY) <=
          homeRadius
      );
    });
}

function chooseCandidate(
  context: CreatureAIContext,
  candidates: Array<{ x: number; y: number }>,
): CreatureIntent {
  if (candidates.length === 0) {
    return { type: "wait" };
  }
  const destination =
    candidates[Math.floor(context.random() * candidates.length)];
  return { type: "move", ...destination };
}

function chebyshevDistance(
  firstX: number,
  firstY: number,
  secondX: number,
  secondY: number,
): number {
  return Math.max(Math.abs(firstX - secondX), Math.abs(firstY - secondY));
}

function manhattanDistance(
  firstX: number,
  firstY: number,
  secondX: number,
  secondY: number,
): number {
  return Math.abs(firstX - secondX) + Math.abs(firstY - secondY);
}
