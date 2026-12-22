# HANDOVER: DEAD AIR v0.3 "The Last Login"

Last updated 2026-12-20, end of Milestone 5. Read this first if you are picking the project up.

## State in one paragraph

The vertical slice is complete and playable end to end: portal, consent, sign-in, optional quiz, 3D Lost
Lobby, Bubble Reef, Midnight Club camera echo, a director-chosen encounter, the archive, three outcomes
and a debrief. 24 unit tests and a 10-step browser playtest pass. The original v0.2 game is preserved
byte for byte in `legacy/v0.2/` and its 10 tests pass. Nothing is deployed. Branch:
`claude/project-thread-kzhgjr` in `glitter-commits/dead-air`.

## Commands

```sh
npm install
npm test && npm run test:legacy
npm run build            # dist/ and dist/Dead_Air_v0.3.html
npm run smoke            # browser playtest; needs playwright + chromium
npm run serve            # http://127.0.0.1:8080/
```

## Engine choice

v0.2 was a hand-written 2.5D raycaster with baked sprites, so there was no 3D stack to extend and no
Unreal project was supplied. v0.3 uses **three.js r187 in the browser**, bundled with esbuild, no CDN.
Reasons: runs from a single HTML file on a phone or laptop, costs nothing, loads GLB directly, and keeps
the existing pattern of pure rule modules tested in Node. There is no Unreal or other engine port in
progress and none should be started alongside this one.

## Milestones and evidence

| Milestone | Status | Evidence |
|---|---|---|
| 0 Inventory, baseline, engine choice | done | Baseline 10/10; GLB inventory in `docs/ASSETS.md` |
| 1 Scoring model, director, quiz, consent | done | `tests/profile.test.mjs`, `tests/director.test.mjs` |
| 2 Walkable 3D with real GLB geometry | done | `tests/chapter.test.mjs` (reachability, walls), `evidence/*lost-lobby*.png` |
| 3 Minigame, adaptive encounters, echo, endings | done | `npm run smoke`: three full playthroughs |
| 4 Polish, settings, debrief, save and load | done | `evidence/settings.png`, `*-9-debrief.png`, save tests |
| 5 Fresh build and real smoke test | done | `evidence/smoke-report.json`, 10/10 |

## Compatibility invariants (do not break)

1. Nothing under `legacy/v0.2/` is edited. `diff -rq` against the original archive must stay clean.
2. v0.3 never writes the storage key `dead-air-channel13-v1`.
3. Doors, clues, objectives, checkpoints and endings never depend on the profile. Only which authored
   encounter appears does. `tests/chapter.test.mjs` plays every ending with six different profiles.
4. Profile evidence comes only from the event table in `src/core/profile.js`. No timing, input, assist,
   retry or device data. There is a test that scans the table for such words.
5. Behaviour evidence stays capped below one quiz answer (`TUNING.behaviourMax`).
6. Game rules stay in `src/core` with no DOM or three.js imports, so they run under `node --test`.
7. Any new save field needs a default and a check in `sanitise()` in `src/core/state.js`.
8. Unbuilt worlds stay visibly unavailable. No fake buttons.

## Files created in v0.3

`index.html`, `package.json`, `README.md`, `HANDOVER.md`, `.gitignore`
`src/style.css`
`src/core/`: `rng.js`, `profile.js`, `director.js`, `content.js`, `reef.js`, `state.js`, `world.js`, `colliders.gen.js` (generated)
`src/game/`: `main.js`, `scene.js`, `assets.js`, `reefview.js`, `debrief.js`, `audio.js`
`scripts/`: `optimize-assets.mjs`, `bake-colliders.mjs`, `build.mjs`, `serve.mjs`
`tests/`: `helpers.mjs`, `profile.test.mjs`, `director.test.mjs`, `chapter.test.mjs`, `smoke.mjs`
`assets/optimized/`: `rooms.glb`, `moon.glb`, `crt.glb`, `report.json`
`docs/`: `SCORING.md`, `ASSETS.md`, `CHANGELOG.md`
`evidence/`: playtest screenshots and `smoke-report.json`
`legacy/v0.2/`: copy of the uploaded archive (not modified)

## Known issues and unverified items

- **Frame rate on real hardware is unmeasured.** The test machine has no GPU (software rendering, about
  11 fps at 720p, which is not representative). F3 shows a live counter. If a phone struggles: lower the
  pixel ratio cap in `scene.js` (`setPixelRatio`), or reduce the point lights per room.
- Touch controls were tested with simulated pointer events only.
- Audio could not be heard in the test environment. Captions cover every cue.
- Only Chromium was run. Safari and Firefox are untested.
- The bed sheet in the Midnight Club has a few small holes from mesh simplification.
- The first time you enter a new room there may be a short hitch while shaders compile.
- Opening the single HTML file on Android through a file manager may block local storage; the game then
  keeps progress in memory for that session only. Hosting `dist/` avoids this.
- Asset licences are read from file metadata, not confirmed. Two files must not ship (see `docs/ASSETS.md`).
- Asset credits are on the portal and in the pause menu. Licences were read from the files and the supplied credits; they are still worth confirming on the source pages before a public release.

## Backlog for v0.4 onward (short)

1. Confirm every licence on its source page before a public release. The credits screen is in.
2. Measure on a real phone and laptop; tune lights, pixel ratio and the bedroom mesh.
3. The lobby, corridor, viewing room, Midnight Club edges and archive now use KayKit furniture
   (`dressing.glb`). The shell walls, floors and ceilings are still procedural boxes. A modelled
   shell (the vintage living-room modules are the obvious source) is still open.
4. Second minigame and world: Starbeat in `hypno_disco.glb` (rhythm and observation).
5. Lunchbox Live (Snack Break) and Glitter Grove (Wish Garden, using the farm) as 3D versions of the
   original echo sets, bringing the digits 9 and 7 and the archive code back in 3D.
6. Uplink City as a later chapter (cybercity, rooftop). Night Line is now a walkable wing of The Last Login, not its own chapter.
7. More encounters per slot so cooldown and exclusivity start to matter; a slot inside Bubble Reef.
8. Pet reactions that remember earlier choices across chapters.
9. Music and richer sound, still generated or free. v0.3.4 added a procedural adaptive soundscape; a composed score is still open.
10. Safari and Firefox passes; gamepad support.

## If you have very little time

Run `npm test`. If it passes, the rules are intact. Run `npm run build && npm run smoke` before trusting
any change to `src/game`. Update the milestone table and the "Known issues" list above before stopping.

## Title screen (added after v0.3 delivery)
Ruby asked for the v0.2 title screen back. It now opens the game (`titleScreen()` in `src/game/main.js`, mode `title`), styled by `src/title.gen.css` and `src/game/titleart.gen.js`, both generated by `scripts/extract-title.mjs` from `legacy/v0.2` (run automatically by `npm run build`). Flow: title, then portal, then consent/sign-in. Keep this screen as is unless Ruby asks otherwise.
