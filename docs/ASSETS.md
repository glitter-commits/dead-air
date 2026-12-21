# Asset source and licence ledger

The rooms, bedroom, television pile and the files under "Inspected, not used yet" come from Ruby's `Dead-Air-Assets.zip`. Author, title, licence and URL for those were read from the metadata embedded in each GLB (`asset.extras`). **Nobody has checked these against the source pages.** Confirm each licence on its Sketchfab page before any public release. The original files are not modified and are not included in this repository; only the optimised derivatives are. The Night Line station and the dining-room map were added later, already optimised, and are credited from the lines supplied with them.
KayKit dressing is a separate CC0 file, described below.

## Used in v0.3 (optimised copies in `assets/optimized/`)

| Game file | Source file | Title, author | Embedded licence | Source size, triangles | Shipped size, triangles | Where it appears | What was changed |
|---|---|---|---|---|---|---|---|
| `rooms.glb` | `low_poly_isometric_rooms.glb` | Low Poly Isometric Rooms, Brynn (sketchfab.com/Brynnnnn) | CC-BY-4.0 | 1.55 MB, 20,992 | 0.48 MB, 20,992 at load | Lost Lobby: My Room (Room1), Hangout (Room3), News Desk (Room2). Four other rooms are in the file but unused. | Textures to WebP 512, meshopt compression. Each room cell is merged to one mesh at load. |
| `moon.glb` | `neon_moon_bedroom.glb` | Neon Moon Bedroom, dylanheyes (sketchfab.com/dylanheyes) | CC-BY-4.0 | 117.4 MB, 2,883,610 | 1.35 MB, 97,415 | Midnight Club sleepover set | 391k-triangle carpet removed (a flat rug replaces it), meshes simplified to 4%, textures to WebP 512, scaled 0.55 and turned a quarter. Simplification leaves a few small holes in the bed sheet; a filler block sits underneath. |
| `crt.glb` | `technical_difficulties.glb` | “Technical difficulties”, ZIRODESIGN (sketchfab.com/zirodesign) | CC-BY-4.0 | 8.54 MB, 103,796 | 1.16 MB, 70,553 | Broadcast archive television pile | Animation and skin removed, simplified to 50%, textures to WebP 512, scaled 0.17. |
| `abandoned-metro-station.glb` | Abandoned Metro Station - Backrooms Subway | PropShop™ | CC-BY-4.0 | — | 3.94 MB, 43,583 | Night Line: the platform south of the Lost Lobby, and the concourse at the far end | Already optimised on this branch (plain glTF 2.0, WebP). Placed at full size, turned so the platform runs south. Shown unlit so the baked red light stays as authored. |
| `retro-pizzeria-map.glb` | Fnaf movie map | photon (that one larry) | CC-BY-4.0 | — | 2.42 MB, 8,675 | Staff dining room, through the east door of the Night Line entrance | Already optimised on this branch (plain glTF 2.0, WebP). Scaled to 0.48. Fan-made geometry; signage is still the original file’s. A measurement volume and two cubemap probes are not drawn. |

Source URLs: https://sketchfab.com/3d-models/low-poly-isometric-rooms-d53af0ad289a403598ee2cb41d84608b ·
https://sketchfab.com/3d-models/neon-moon-bedroom-3c0fc129e8774cf08d174f29fa52fbdd ·
https://sketchfab.com/3d-models/technical-difficulties-a1ece2af96c8488e960aab1bb264c37b ·
https://sketchfab.com/3d-models/abandoned-metro-station-backrooms-subway-e2967505d53e4fd8b6c8c4b2dd8a0dc3 ·
https://sketchfab.com/3d-models/fnaf-movie-map-267a92d90fbf42fd87cab10651624b03

CC-BY-4.0 requires credit. The pause menu and the portal footer open an Asset credits screen with these
lines. The same words are in `assets/optimized/Abandoned_Metro_Station_CC-BY-4.0.txt` and
`assets/optimized/Retro_Pizzeria_Map_CC-BY-4.0.txt`, beside the KayKit licence files. `retro-pizzeria-map.glb`
is fan-made FNAF geometry. It stays in this offline build; signage has not been swapped.

## KayKit dressing (CC0), used in the walkable chapter

`dressing.glb` (0.26 MB, 12,025 triangles, 3 WebP textures) is built by `npm run dressing -- <Furniture Bits pack> <Mixed Bag 2 pack>`. Only the pieces named in `src/core/dressing.js` are packed. The rest of each zip stays out of the repository. Licence files sit beside the model: `assets/optimized/KayKit_Furniture_Bits_1.0_CC0.txt` and `assets/optimized/KayKit_Mixed_Bag_2_CC0.txt`.

| Pack | Author | Licence | Pieces shipped |
|---|---|---|---|
| KayKit Furniture Bits 1.0 | Kay Lousberg | CC0-1.0 | couch with pillows, armchair with pillows, wood chair, side chair, low table, medium table, small table, standing lamp, table lamp, rectangle rug, oval rug, large / medium / small / standing picture frames, medium cabinet, small cabinet, decorated medium and small cabinets, small wall shelf, decorated large wall shelf, book set, single book, small cactus |
| KayKit Mixed Bag 2 | Kay Lousberg | CC0-1.0 | ceiling cobweb, draped cobweb, corner cobweb, broken ornate mirror, one picture frame (`frame_C`), handheld console |

Left out of Mixed Bag 2 on purpose: the other frames (their picture is a yellow "PLACEHOLDER IMAGE / replace this" card), pickle, sled, bear traps, ouija board, book mimic, cat headphones, ghost tote, gamer chairs, guitar case, haunted manor, autumn wreath, bicycle helmet. Those read as jokes or as a different game.

Regenerate with `node scripts/pack-dressing.mjs <furniture-pack-root> <mixed-bag-pack-root>`. That also rewrites `src/core/dressing.gen.js`, the solid-piece colliders.

## Inspected, not used yet

| Source file | Title, author | Embedded licence | Size, triangles | Bounds (model units) | Notes for later |
|---|---|---|---|---|---|
| `modular_vintage_living_room_-_game_ready_pbr.glb` | Modular Vintage Living Room, Renend Studio | CC-BY-4.0 | 41.0 MB, 105,238, 54 textures | 37 x 5 x 21 | Good modular props; texture set is the cost. |
| `abandoned_farm__psx_environment.glb` | Abandoned Farm, McPato | CC-BY-4.0 | 38.7 MB, 257,237, 613 meshes | 211 x 56 x 207 | Wish Garden / corrupted outdoors. Needs merging and culling. |
| `hypno_disco.glb` | Hypno Disco, Tycho Magnetic Anomaly | CC-BY-4.0 | 25.9 MB, 849,272, 1 animation | 59 x 8 x 59 | Starbeat room. Uses transmission materials. |
| `cybercity_2099_v2.glb` | CyberCity 2099 V2, Animateria | CC-BY-4.0 | 23.2 MB, 149,440 | about 100,000 units wide | Needs rescaling by roughly 1/1000. |
| `nsbu_-_rooftop.glb` | NSBU RoofTop, "SMF Features Developed From Cheryl Hill" | CC-BY-4.0 | 3.8 MB, 22,808 | 2 x 1 x 1.2 | Tiny; needs scaling up. |
| `cobalt_loft.glb` | Cobalt Loft, Amirchyk | **CC-BY-NC-ND-4.0** | 26.7 MB, 299,251, 2,063 meshes | 14.5 x 7.5 x 17 | No derivatives and non-commercial: optimising or editing it would breach the licence. Do not ship. |
| `japroom_14_otaku.glb` | japroom (14) otaku, dasy444 | **Sketchfab Standard** | 5.5 MB, 15,152 | 10 x 6 x 7 | Not a Creative Commons licence; redistribution inside a game build needs checking. Do not ship until confirmed. |

## Everything else

All portal art, signs, the lobby shell, the reef, pets, televisions in the club and hidden room, the
minigame art and all sound are generated in code and are original to this project. three.js (MIT) is
bundled locally. No fonts, images or audio files are downloaded.

Regenerate the optimised files with `npm run assets -- /path/to/unzipped/Dead-Air-Assets` and then
`node scripts/bake-colliders.mjs`.
