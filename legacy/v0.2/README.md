# DEAD AIR

**The show remembers you.**

An original, short psychological horror game in an abandoned 2000s kids-TV studio. Warm orange plastic, slime green, purple sets, CRT televisions, a flip phone, and a lost final broadcast. The design draws on the broad ideas of adaptive narrative, camera-based clues, and vulnerable escape sequences. The fictional network, characters, dialogue, art, and audio are original.

Open **Dead_Air.html** in a modern desktop browser. The complete game is contained in this file and works offline. All font, texture, sprite, audio, and scene resources are generated locally. Sound is optional and begins only after interaction. Browser storage keeps progress; settings can download and restore a JSON backup.

## The lost episode

Answer three fictional sign-in questions. Explore Snack Break, Midnight Club, and Wish Garden. Inspect an object in each set, choose what matters to the character, and use the phone camera to recover its missing echo. The phone contains messages, a floor plan, and a gallery. Three recorded digits open the archive in Control. Bring the final tape to the northern lobby exit while the audience follows.

The story follows cumulative **connection**, **certainty**, and **discovery** scores from answers, discoveries, and bounded observations. These influence messages, a live sign caption, the audience's appearance, and one of three endings. These are fictional narrative variables, not a psychological assessment. There are no weapons or real-world calls.

## Controls

W/S or up/down walk. A/D or left/right turn. Drag the scene to look. E interacts. P opens the phone. M opens the map; tapping a map location faces toward it. G opens the gallery. C raises the camera or records a frame. F toggles the flashlight. Shift sprints. L uses a flare during the chase. Escape closes a panel or pauses. Mobile has hold-to-move buttons, a run button, and touch interaction prompts.

Phone and menu panels pause the game. Getting caught returns to Control with all collected progress. Chase assist removes capture pressure while preserving the final sequence. Large text, brightness adjustment, reduced motion, no full-screen flashes, and text equivalents for audio are included.

For the requested later explanation, **Settings → How the show reads you** contains an optional spoiler page with the current recording’s three scores, every scoring action, the timing of message and appearance changes, tie-breaking, ending selection, and the controls that do not affect the profile. It is also available after the ending.

## Build and verify

No dependencies. Requires Node.js 24 or later for the development scripts.

```sh
npm test
npm run build
```

`src/model.js` owns the simulation and save data. `src/renderer.js` is an original software raycaster with procedural 2D textures and billboards. `src/main.js` owns input, accessible DOM menus, the fictional handset, and sound. The renderer projects a 2.5D world rather than loading a full 3D engine. `dist/` can be served by static hosting; the standalone HTML needs no server.

This is a playable first chapter, with three small sets and three endings. It is not a full-length commercial game. Browser visual verification is reported separately from automated game-rule checks.
