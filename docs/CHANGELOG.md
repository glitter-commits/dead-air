# Change log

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
