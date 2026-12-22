# Change log

## v0.3.4 (2026-12-22): treehouse warmth and shattered-channel dread

The Last Login now plays as a late-90s kids’ online treehouse that ices over as the chapter goes on.

- The KidStatic portal uses wood-plank framing, orange splat / slime-green / teal accents, chunky buttons, online buddies, treehouse rooms and a pet-care card. After the lobby anomaly the same chrome glitches.
- 3D rooms carry a camera flashlight that sways with walking, warms or cools with the profile, and flickers near echoes and anomalies.
- The optional profile (`warm`, `curious`, `neutral`, plus the original axes) tints fog, walls, HUD, lobby signage and pet motion: nostalgic amber, frost-blue static, or dead-channel violet.
- After Bubble Reef, entering the Channel 13 corridor can trigger a brief Signal Breach. Hold or tap STABILISE to settle the picture. Gentle intensity skips the beat; No sudden events lengthens it. The beat never opens a door or writes profile evidence.
- Procedural Web Audio replaces the old placeholder hum: CRT and a detuned treehouse music box in safe moments, crossfading into sub-bass, icy wind-static and radio crackle as dread rises. Mute still works. Every cue and atmosphere band is captioned.
- Save key remains `dead-air-last-login-v3`. `legacy/v0.2/` is untouched.

## v0.3.3 (2026-12-21): Night Line and the staff dining room

Two optimised environments already on this branch are now walkable, off the south of the Lost Lobby. They do not open Channel 13, the archive, or any ending.

- `abandoned-metro-station.glb` is the Night Line: a red-lit platform with five carriages, reached by a door east of the lobby’s centre line. The middle of the south wall is still solid.
- `retro-pizzeria-map.glb` is the staff dining room, through a side door at the station entrance. It is fan-made geometry and is credited under its original title. One texture in that file has no image; the loader points it at the first image so the file can parse, and the mesh that used it is not drawn.
- Both are shown unlit, so baked and authored textures are not flattened by the room lights. A measurement mesh and two cubemap probes in the dining-room file are not drawn.
- Asset credits (CC-BY-4.0, plus the optional KayKit CC0 line) open from the portal footer and the pause menu. Licence files sit beside the models.
- The Night Line portal tile now points at that door. Lunchbox Live, Glitter Grove, Starbeat and Uplink City stay unavailable.

## v0.3.2 (2026-12-21): KayKit dressing in the walkable rooms

Procedural stand-ins (lobby beanbags, the viewing-room box chair, the archive box shelf) are replaced with pieces from the CC0 KayKit Furniture Bits and Mixed Bag 2 packs. One packed file, `assets/optimized/dressing.glb`, holds only the meshes that are placed. Each pack's CC0 licence is beside it.

- Lost Lobby lounge: couch, two armchairs, coffee table, rug, standing lamp, cactus, two frames, books, a handheld console.
- News-booth reception: desk, wood chair, rug, table lamp, books, a standing frame, a wall shelf, a small frame.
- Corridor: two frames and a corner cobweb. The passage itself stays clear.
- Unlisted viewing room: one chair facing the screen, side table, lamp, book, rug, broken mirror, frame, corner cobweb.
- Midnight Club (east of the door, off the bedroom set): armchair, side table, lamp, book, rug, frame, ceiling cobweb. Sleeping bags and the echo television stay.
- Broadcast archive: the FINAL tape sits on a cabinet, with a decorated wall shelf above it, two more cabinets along the north wall, one on the west wall, a review desk and chair, books, a frame, a broken mirror, and two cobwebs.

Lighting, doors, interactables and the title / consent / portal flow are unchanged. Solid pieces have colliders; rugs, frames, cobwebs and tabletop objects do not. Checks: `npm test` 25/25, `npm run test:legacy` 10/10.

## v0.3.1 (2026-12-20): original title screen restored
- The v0.2 title screen ("A LOST BROADCAST FROM 2003", DEAD AIR, TV pile, CH13 bug, 13 badge, settings button) is the opening screen again. "Play the lost episode" leads to the KidStatic World portal; "Continue the recording" appears when a save exists. The portal has a "Title" link back.
- `scripts/extract-title.mjs` lifts the exact CSS rules and hero art out of `legacy/v0.2` at build time (legacy stays untouched) into `src/title.gen.css` and `src/game/titleart.gen.js`. Both are generated; do not edit by hand.
- Checks: `npm test` 24/24; `node tests/smoke.mjs` 10/10 (one earlier run timed out in a playthrough step on the software renderer and passed on re-run).

## 0.3.0 "The Last Login" (2026-12-20)

New, alongside the untouched v0.2 game:

- KidStatic World portal: archived game tiles, news, scripted friends list, Play, and a clearly separate
  real settings and privacy button. One status ("Players online") quietly contradicts the closure notice.
- Real consent screen, then a fictional sign-in: nickname, avatar, optional pet, optional 16-item quiz.
- Real walkable 3D (three.js, bundled locally): Lost Lobby, Channel 13 corridor, Midnight Club stage,
  an unlisted viewing room and the broadcast archive, with wall collision, doors and interaction prompts.
- Three of the supplied GLB models are in the world as navigable geometry (see docs/ASSETS.md).
- Preference model: four signed pair scores, six narrative variables, evidence counts and confidence,
  quiz and behaviour kept apart, once-per-decision events, caps, reset, opt-out.
- Adaptation director: 11 authored encounters in 3 slots, deterministic for a state and seed.
- Bubble Reef minigame: choose three creatures, place a decoration, feed, watch, anomaly, choice, clue.
- Camera echo at the Midnight Club (the original "After the Credits" echo and its 8), a response choice,
  the final recording and three chapter outcomes with an epilogue line from the original three axes.
- Debrief: type, confidence, every counted choice, the scenes picked, what else could have happened,
  reset and delete controls, and the entertainment reminder.
- Settings: intensity, no sudden events, reduced motion, captions, sensitivity, invert look, camera bob,
  text size, brightness, sound and volume. Touch controls.
- Save format version 3 in its own storage key, with validation, repair of impossible states, export and
  import, and a read-only "carry over my v0.2 story leaning" option.
- 24 unit tests and a 10-step browser playtest.

Unchanged: everything under `legacy/v0.2/` (byte-identical to the uploaded archive), its save key, rules,
controls, endings and its 10 tests.

## 0.2.0 "Signal Restoration" and 0.1

See `legacy/v0.2/UPGRADE.md` and `legacy/v0.2/README.md`.
