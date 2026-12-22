# Heavyweight Checkmate

Animated 3D chess where every capture is a fight. Mix and match teams, then play the computer or a friend on one screen.

Play it: **https://davidfeuling.com/heavyweight-checkmate/**

This repo is the only source for the live page. Pushing to `main` updates the site in a minute or two.

## What is where

| File | What it does |
|---|---|
| `index.html` | The finished game. Built from `src`, so don't edit it by hand. |
| `three.min.js` | three.js r128, the 3D library (MIT license) |
| `src/rig.js` | Teams, arenas, costumes and movement clips |
| `src/director.js` | Camera, effects and fight scenes |
| `src/manifest.js` | The list of every animation |
| `src/engine.js` | Chess rules and the computer player |
| `src/game.js` | Menus, input and game flow |
| `src/template.html` | Page layout and styles |

## Adding a team or an arena

1. Open `src/rig.js` and find `TEAMS` (or `ARENAS`).
2. Copy an entry, give it a new key, and change the name, colors, piece names and costume parts.
3. Run `node src/build.js`.
4. Commit both the source file and `index.html`.

The new entry shows up in the start menu, and every animation already works with it.

## Replacing a placeholder animation

Each entry in the in-game Animation list has an id. In `src/director.js`, assign a scene to that id in `CUSTOM`, or to `team:id` for one team only.

## Tests

`node src/test-engine.js` checks the chess rules and the computer player.
