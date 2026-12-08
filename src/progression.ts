import {
  BASE_EXPERIENCE_THRESHOLD,
  PLAYER_HEALTH_PER_LEVEL,
} from "./constants";
import type { Player } from "./model";

export function experienceRequiredForLevel(targetLevel: number): number {
  if (!Number.isInteger(targetLevel) || targetLevel < 2) {
    throw new RangeError("Target level must be an integer of at least 2.");
  }
  return targetLevel * BASE_EXPERIENCE_THRESHOLD;
}

export function awardPlayerExperience(
  player: Player,
  experience: number,
): Player {
  if (!Number.isInteger(experience) || experience < 0) {
    throw new RangeError("Experience must be a non-negative integer.");
  }
  if (experience === 0) {
    return player;
  }

  let level = player.level;
  let remainingExperience = player.experience + experience;
  while (
    remainingExperience >=
    experienceRequiredForLevel(level + 1)
  ) {
    remainingExperience -= experienceRequiredForLevel(level + 1);
    level += 1;
  }

  const levelsGained = level - player.level;
  return {
    ...player,
    level,
    experience: remainingExperience,
    health: player.health + levelsGained * PLAYER_HEALTH_PER_LEVEL,
    maxHealth: player.maxHealth + levelsGained * PLAYER_HEALTH_PER_LEVEL,
  };
}
