# Mechanics

This document defines the intended combat, skill, and progression rules. Rules
described as placeholders are temporary foundations and are expected to be
replaced or expanded as the game develops.

## Terminology

- **Level** is the relative power tier of a player or creature.
- **Health** is the damage a character can take before dying. A character's
  current health cannot exceed its maximum health.
- **Experience** is progression earned by the player from successful skill
  uses.
- **Skill** is a named action that can resolve a combat or non-combat task.
- **Skill use** is one attempt to apply a skill.
- **Success threshold** is the minimum roll result that counts as a success.

## Player progression

The player starts at:

- Level 1.
- 20 current health.
- 20 maximum health.
- 0 experience toward the next level.
- One skill named `player-skill`.

Only the player gains experience. Non-player creatures do not gain experience
or levels through combat.

### Experience

Whenever the player successfully uses a skill, the player gains 5 experience.
Failed skill uses grant no experience.

The experience threshold for reaching a target level is:

```text
experience required = target level * 10
```

Experience is tracked toward the next level rather than as a lifetime total.
Reaching the threshold consumes it and advances the player one level. Excess
experience remains toward the following level, so an experience gain can
trigger more than one level-up.

| Current level | Target level | Experience required |
| --- | --- | ---: |
| 1 | 2 | 20 |
| 2 | 3 | 30 |
| 3 | 4 | 40 |
| 4 | 5 | 50 |

From the start of level 1, the cumulative experience needed is 20 for level 2,
50 for level 3, and 90 for level 4.

### Player health

Each player level-up:

- Increases the player's level by 1.
- Increases maximum health by 5.
- Increases current health by 5.

The player's maximum health is therefore:

```text
maximum health = 20 + (5 * (level - 1))
```

| Level | Maximum health |
| ---: | ---: |
| 1 | 20 |
| 2 | 25 |
| 3 | 30 |
| 4 | 35 |

## Creatures

Every creature has:

- A level.
- Current and maximum health.
- At least one skill.

### Creature levels

When the factory creates creatures, it assigns each creature one of three
levels relative to the player's current level:

- One level below the player.
- The same level as the player.
- One level above the player.

Each option is equally likely. Creature level never falls below 1. At player
level 1, for example, the below-player option is clamped to 1, so a newly
created creature is level 1 or 2.

### Creature health

Each creature type has a base-health value. A creature's maximum and starting
current health are:

```text
creature maximum health = creature type base health * creature level
```

The initial creature type base-health values are:

| Creature type | Base health |
| --- | ---: |
| Monkey | 15 |
| Ape | 30 |
| Gargoyle | 10 |
| Tortoise | 30 |

For example, a level 3 monkey starts with 45 health, while a level 2 gargoyle
starts with 20.

## Skills

All player and creature skills use the same initial resolution process. A
skill use can support combat as well as future non-combat tasks such as
stealth, traversal, or discovery.

### Placeholder skills

The player starts with one temporary skill:

- `player-skill`

Each non-player creature currently has exactly one temporary skill. Its name
is the creature's lowercase name followed by `-skill`:

- A Monkey has `monkey-skill`.
- An Ape has `ape-skill`.
- A Gargoyle has `gargoyle-skill`.
- A Tortoise has `tortoise-skill`.

These skills are placeholders for a future collection of distinct player and
creature abilities.

## Dice

A die is written as `dN`, where `N` is its number of sides. Each roll produces
an inclusive integer from 1 through `N`, with each face equally likely.

| Die | Possible results |
| --- | --- |
| d4 | 1-4 |
| d6 | 1-6 |
| d8 | 1-8 |
| d10 | 1-10 |
| d12 | 1-12 |
| d20 | 1-20 |
| d100 | 1-100 |

Game functions should accept an injectable random source so skill outcomes can
be tested deterministically.

## Skill resolution

For the initial placeholder rule:

1. Select the skill being used.
2. Roll one d20.
3. A result greater than 5 succeeds.
4. A result from 1 through 5 fails.

```text
success = d20 roll > 5
```

This gives 15 successful faces and 5 unsuccessful faces out of 20.

When the player succeeds, the skill's task or effect is applied and the player
gains 5 experience. When the player fails, neither the skill's effect nor an
experience award is applied. When a creature uses a skill, the same d20
success rule applies, but the creature never gains experience.

## Combat flow

Combatants use skills to resolve attacks:

1. The attacker selects the skill for its attack.
2. The game rolls the skill's d20.
3. On success, the attack's defined effect or damage is applied.
4. On failure, the attack's effect or damage is not applied.
5. If the attacker is the player and the skill succeeds, the player gains 5
   experience.

Each creature attack uses that creature's placeholder skill. Each player
attack uses `player-skill`.

The current game has fixed attack-damage values. This document intentionally
does not invent a replacement damage formula, defense calculation, critical
hit rule, death-reward rule, or counterattack rule. Those details must be
defined before skill checks are wired into the existing combat transitions.

## Future expansion

Future skills may differ in dice, target requirements, damage, costs, range,
and effects. The player will later gain multiple skills, and creatures may
gain broader skill sets. The shared level, health, experience, dice, and
success/failure concepts in this document should remain usable as those
placeholders are replaced.
