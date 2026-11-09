import * as ROT from "rot-js";
import {
  FLOOR,
  GameMap,
  LOW_GRASS,
  MAP_HEIGHT,
  MAP_WIDTH,
  MapCell,
  SMALL_TREE,
  SHRUB,
  TALL_GRASS,
} from "./game";

const CELLULAR_ITERATIONS = 4;
const START_AREA_RADIUS = 1;

export function createCellularMap(
  width = MAP_WIDTH,
  height = MAP_HEIGHT,
  random: () => number = Math.random,
): GameMap {
  if (!Number.isInteger(width) || width < 3) {
    throw new RangeError("Map width must be an integer of at least 3.");
  }
  if (!Number.isInteger(height) || height < 3) {
    throw new RangeError("Map height must be an integer of at least 3.");
  }

  const cellular = new ROT.Map.Cellular(width, height, {
    topology: 4,
    born: [3, 4],
    survive: [2, 3, 4],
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

  const cells = Array.from({ length: width }, () =>
    Array.from({ length: height }, () => FLOOR as MapCell),
  );
  cellular.connect(
    (x, y, value) => {
      if (value === 1) {
        cells[x][y] = SMALL_TREE;
        return;
      }
      cells[x][y] = createGroundTile(random());
    },
    0,
  );

  return { width, height, cells };
}

function createGroundTile(roll: number): MapCell {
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
