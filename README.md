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
| `src/online.js` | Playing a friend through a private link |
| `online/` | The relay for online games, a Cloudflare Worker |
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

## Playing a friend online

`src/online.js` is the game's side and `online/` is the relay, a small Cloudflare Worker that passes moves between two players and keeps the game for people who drop out and come back. It checks every move with `src/engine.js`. Waiting games are deleted after 7 days and games in progress after 30 days without a move.

- **Deploying:** Cloudflare watches this repo and deploys the relay from `online/` after every push to `main`. The relay also serves a copy of the game built from `src/`, which is where links made on itch.io lead.
- **Trying it locally:** in `online/`, run `npm install`, then `npx wrangler dev --port 8787`, and open `http://127.0.0.1:8787`. Set `window.__relay` to that address before the game loads, or links will use the live relay.
- **Testing:** with the local relay running, `npm test` in `online/`.
- **itch.io copy:** `node src/build.js --itch some-folder` writes the files to zip and upload.

