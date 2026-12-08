# Overview

These are my human written notes about this project. The idea is to make a small roguelike game using AI-assistance and see how the process feels over time. I've done a fair amount of Java development using Junie and various agents so I'm not new to AI development but this will be the first project I've done using it from scratch and as a primary development tool. I am going to try and stay in my role as architect and product owner and let the AI be the programmer.

## Story

The sun has set and you wake in your coffin but something is not right, you hear the forest sounds of the night and upon opening the coffin lid discover you're in the middle of the forest. You have no memory of how you got here and no memory of where your vampiric lair is. You'll need to search the forest and avoid it's dangers to survive.

## Outline

- the player is a vampire with amnesia that wakes up in their coffin in the middle of a forest
- there are no supplies in the coffin
- the game will be a roguelike where the player must travel/explore to find their lair and survive
- the primary game map is large and procedurally generated made up of large round tree trunks, bushes, grass, weeds, rocks, and caves
- creatures of the forest will be: monkeys, apes, badgers, wolves, hunters, and birds
- the player will be represented by the typical `@` symbol while the other creatures will be the first letter of their name, lower case
- blood must be obtained from the forest creatures by sneak attacking them, the apes sleep but are wakeful and hunters randomly sleep some nights but not others; the other creatures are awake at night and would have to be directly fought and killed to obtain blood
- caves are randomly places throughout the map and hold dangers of their own and non-blood supplies the vampire can use
- the vampire can sleep outside of his coffin during the day but only in a cave and this can only be done 3 times before the vampire dissintigrates
- while the vampire is in the vicinity of the coffin it can be slept in indefinitely but after killing all the nearby creatures the vampire would run out of blood supplies and starve (after 14 nights)
- caves will be randomly generated and roughly spread out throughout the map so that can easily be reached before each night ends, vampires can adventure in caves without issues during the day

## Technology stack

- typescript
- rotjs library for roguelike base systems
- some sound library for sounds later on
- build to a single output file so I can easily include the game when I blog about it
- playable in a browser with keyboard, not sure about mobile

## UI

- most of the screen should be taken up with the map and all the glyphs drawn on it
- along the top a bar containing:
    - game clock
    - number of ticks left before dissintigration
    - hp
    - power (damage by current method, eg: fist, dagger, sword, etc)
    - defense (armor value)
- along the bottom three or four lines should hold the log and display messages with most recent at the top and oldest at the bottom; the player should be able to use keys to scroll forward and backward in the log

## Memory Fragments

As the game progresses the vampire will delve into caves and find memory fragments, slips of paper that have a poem of some sort that unlocks abilities. The vampire may gain things like moving faster in time, combat abilities, stealth, increased hunger, invisibility, etc... As the memory fragments are collected it should also tell a story about how the vampire came to be where they are.
- should fragments be found in a particular order or randomly? random! this would make it more fun i think