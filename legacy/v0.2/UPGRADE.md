# DEAD AIR 0.2 — Signal Restoration
A non-destructive visual upgrade of the original 0.1 game, not a replacement engine.

Open Dead_Air.html directly in a modern browser (no server and no internet). The modular static version is in dist/. Source and tests are included.

Changes:
- Higher resolution 2.5D scene rendering, softer flashlight vignette, ceiling treatment, floor noise and atmospheric shading.
- Real GLB-derived rendered set pieces: kitchen, moon bedroom, lounge, picnic chairs, forest, CRT stack, moon, farm scenery. These are baked 2.5D sprites, not live meshes. Original interactive puzzle markers remain visible and unchanged.
- CRT title artwork, scene-recording artwork in the memory dialogs and recovered-echo gallery, plus a proximity signal meter.
- No change to original story, map, puzzle code, save format, psychological variables, input mapping or chase mechanics.
- The original three endings, phone interface and accessibility options remain.

Asset provenance: Ruby's supplied Dead-Air-Assets archive. Rendered derivatives from technical_difficulties.glb, low_poly_isometric_rooms.glb, neon_moon_bedroom.glb, abandoned_farm__psx_environment.glb. The original unmodified GLBs are not bundled because they are already in the asset pack; additional pack models were inspected but not integrated. Original license and attribution are unverified; confirm rights before public distribution.

Validation: original 10 node gameplay tests passed unchanged; standalone and static builds generated. Live browser visual smoke test could not be completed (Chrome headless launch produced no screenshot). No public deployment performed.
