# DEAD AIR v0.3: The Last Login

An original, offline psychological horror vertical slice. You return to KidStatic World, a children's online
world from the fictional Channel 13 that closed in 2009. Your account is still active. Your pet is still fed.

This repository holds two games:

- **v0.3 The Last Login** (this build): a walkable 3D chapter with an adaptive narrative engine.
- **v0.2 Channel 13 Classic**: your original game, untouched, in `legacy/v0.2/` and linked from the portal.

No account, network, analytics, paid service or external download is used at build time or run time.
Nothing has been deployed or published.

## Play it

- **Simplest:** open `dist/Dead_Air_v0.3.html` in a modern browser. It is one 14 MB file with everything
  inside and runs straight from disk. Keep `dist/legacy/` beside it if you want the Classic tile to work.
- **Static hosting / local server:** `npm run serve`, then open http://127.0.0.1:8080/. The `dist/` folder
  can be put on any static host as it is.

Controls: WASD or arrow keys to move, mouse to look (click the view first), Shift to run, E to use,
C to raise the camera, Space or click to record, Esc to pause. On a phone: left stick to move, drag the
right side to look, USE / CAM / pause buttons. The chapter is designed for roughly 10 to 20 minutes; that has not been timed with a real player.

## Build and test

Needs Node.js 20 or later. All dependencies are free and open source.

```sh
npm install            # three, esbuild, gltf-transform, meshoptimizer, sharp (dev tooling only)
npm test               # 26 unit tests: profile, director, chapter rules, saves, minigame, dressing colliders, night line
npm run test:legacy    # the original 10 v0.2 tests, unchanged
npm run build          # writes dist/ and dist/Dead_Air_v0.3.html
npm run smoke          # real browser playtest of dist/ (needs: npm i -D playwright && npx playwright install chromium)
npm run serve          # static server for dist/ on port 8080
npm run assets -- /path/to/unzipped/Dead-Air-Assets   # only to regenerate rooms/moon/crt
npm run dressing -- /path/to/KayKit_Furniture_Bits_1.0_FREE /path/to/KayKit_Mixed_Bag_2_FREE
```

## What was actually run (2026-12-20)

| Check | Command | Result |
|---|---|---|
| v0.2 baseline, before any change | `node --test tests/*.test.mjs` in the unpacked archive | 10 of 10 pass |
| v0.2 tests from this repo | `npm run test:legacy` | 10 of 10 pass |
| v0.2 files unchanged | `diff -rq legacy/v0.2 <unpacked archive>` | identical |
| v0.3 unit tests | `npm test` | 24 of 24 pass |
| Production build | `npm run build` | ok |
| Browser playtest | `npm run smoke` | 10 of 10 steps pass |

Browser playtest steps (headless Chromium, 1280x720, real clicks and key presses, walking uses the game's
own movement and collision):

| Step | Result |
|---|---|
| fresh launch: portal renders, no errors, unbuilt tiles are not buttons | pass |
| movement: keys move the player, walls stop it, pause freezes it, reload continues | pass |
| full playthrough in the browser: warm profile | pass |
| full playthrough in the browser: curious profile | pass |
| full playthrough in the browser: neutral profile | pass |
| the two adaptive paths differ, the neutral route is neutral, all three finish | pass |
| single-file build runs from disk (file://) with embedded assets | pass |
| touch layout: on-screen stick moves the player on a phone-sized screen | pass |
| legacy v0.2 game still opens from the portal copy | pass |
| no console errors, failed requests or external network use | pass |

Evidence is in `evidence/`: `smoke-report.json` (encounter IDs and decisions for each run) and screenshots
of the portal, consent, sign-in, quiz, lobby, Bubble Reef, the camera echo, each club encounter, the
archive, the endings, the debrief, the touch layout and the legacy game.

### Performance, honestly

The only machine available for testing has **no GPU**: Chromium rendered with a software rasteriser.
There it measured **11 fps** at 1280x720, first load to lobby in about 3.2 s, GLB parse times
of 872, 1062 and 883 ms, and 91 to roughly 200 draw calls depending on the room.
That number says nothing useful about a real phone or laptop GPU. **Frame rate on real hardware is
unverified.** Press F3 in game for a live fps, draw call and triangle counter and please tell me what you see.
The heaviest view is the Midnight Club set (about 97k triangles). Rooms that are not adjacent are hidden.

### Not verified

- Frame rate and touch feel on a real phone (touch input was only simulated).
- Sound (the test browser has no audio output); every cue also has a caption.
- Safari and Firefox. Only Chromium was run.
- Asset licences (see `docs/ASSETS.md`).

## How it is put together

| Path | What |
|---|---|
| `src/core/profile.js` | Quiz items, behaviour event table, scoring. Pure functions. |
| `src/core/director.js` | Encounter registry and deterministic selection. |
| `src/core/state.js` | Game state, quest rules, objectives, save, validation, migration. |
| `src/core/world.js` | Room layout, doors, colliders, interactables, movement. |
| `src/core/atmosphere.js` | Profile-driven fog, flashlight colour, dread and soundscape mix. Pure functions. |
| `src/core/reef.js` | Bubble Reef rules. |
| `src/core/content.js` | Every authored line of text. |
| `src/game/scene.js`, `assets.js` | three.js world and GLB loading. No rules. |
| `src/game/main.js`, `reefview.js`, `debrief.js`, `audio.js` | Menus, input, minigame drawing, debrief, sound. |
| `tests/` | Unit tests and the browser playtest. |
| `legacy/v0.2/` | Your original project, byte for byte. |
| `docs/` | Scoring table and encounter IDs, asset ledger, change log. |
| `HANDOVER.md` | Where things stand and what to do next. |

## Compatibility with the original project

- `legacy/v0.2/` is a straight copy of `dead-air-v0.2.zip`. Nothing in it was edited.
- v0.3 saves to the browser key `dead-air-last-login-v3`. v0.2 keeps `dead-air-channel13-v1`. v0.3 never
  writes to the old key. Settings has an optional button that reads the old save and carries over only
  which story axis was leading (+1 on that axis). The old save is left exactly as it was.
- Channel 13, the echo recording mechanic, the three sets and the three original endings are not
  retconned. The Midnight Club echo here is the same "After the Credits" line and the same digit 8.
- The original three axes (connection, certainty, discovery) still exist, are scored separately from the
  new profile, and still shape the closing line.

## Placeholders and limits

- The lobby shell, corridor, hidden room and archive walls are simple procedural boxes, not modelled sets. Furniture in those rooms is from the CC0 KayKit packs (`dressing.glb`); see `docs/ASSETS.md`.
- The television in the Midnight Club, the sleeping bags and all pets are procedural shapes.
- Four portal tiles are marked "Not built yet" and are not clickable. Night Line is a door in the Lost Lobby, not a separate chapter.
- A short Signal Breach can frost the Channel 13 corridor after Bubble Reef; STABILISE settles it, and Gentle intensity skips it. Sound is a procedural treehouse / static soundscape plus captioned cues. Asset credits are on the portal and in the pause menu.
- The encounter registry's cooldown and exclusivity fields are stored but not exercised by one chapter.
