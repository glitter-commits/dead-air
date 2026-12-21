// Placed pieces from the two CC0 KayKit packs. Same axes as world.js (x east, z south).
// yaw 0 aims the model's +Z — seat, picture face, shelf lip — toward +z.
// Floor pieces have their origin on the floor. Wall frames are centred on y.
// `solid` pieces are given a collider by scripts/pack-dressing.mjs (dressing.gen.js).
// Rugs, frames, cobwebs and anything that sits on a table are not solid.
const P=Math.PI;
export const DRESSING=[
  // Lost Lobby lounge, southwest, clear of the spawn aisle and the reef tank.
  {id:'lobby-rug',piece:'rug_rectangle_A',x:-4.7,y:.02,z:6.5,rot:.15,scale:1.05,room:'lobby'},
  {id:'lobby-couch',piece:'couch_pillows',x:-4.7,y:0,z:7.22,rot:P,scale:.72,room:'lobby',solid:true},
  {id:'lobby-table',piece:'table_low',x:-4.7,y:0,z:6.02,rot:0,scale:.62,room:'lobby',solid:true},
  {id:'lobby-chair-w',piece:'armchair_pillows',x:-6.55,y:0,z:6.2,rot:P/2,scale:.58,room:'lobby',solid:true},
  {id:'lobby-chair-e',piece:'armchair_pillows',x:-2.85,y:0,z:6.2,rot:-P/2,scale:.58,room:'lobby',solid:true},
  {id:'lobby-lamp',piece:'lamp_standing',x:-7.4,y:0,z:7.4,rot:.4,scale:.6,room:'lobby',solid:true},
  {id:'lobby-cactus',piece:'cactus_small_A',x:-7.45,y:0,z:5.3,rot:.5,scale:.85,room:'lobby',solid:true},
  {id:'lobby-frame-s',piece:'pictureframe_large_A',x:-4.7,y:2.3,z:7.96,rot:P,scale:.82,room:'lobby'},
  {id:'lobby-frame-w',piece:'pictureframe_medium',x:-7.94,y:1.9,z:5.2,rot:P/2,scale:.85,room:'lobby'},
  {id:'lobby-books',piece:'book_set',x:-5.05,y:.415,z:6.15,rot:.4,scale:.42,room:'lobby'},
  {id:'lobby-handheld',piece:'handheld_console',x:-4.3,y:.31,z:5.85,rot:.8,scale:.4,room:'lobby'},
  // Reception desk in front of the news booth. The booth itself stays the imported room.
  {id:'office-rug',piece:'rug_oval_A',x:6.7,y:.02,z:6.9,rot:.2,scale:.7,room:'lobby'},
  {id:'office-desk',piece:'table_medium',x:7.15,y:0,z:6.9,rot:-P/2,scale:.68,room:'lobby',solid:true},
  {id:'office-chair',piece:'chair_B_wood',x:5.65,y:0,z:6.9,rot:P/2,scale:.92,room:'lobby',solid:true},
  {id:'office-lamp',piece:'lamp_table',x:7.5,y:.68,z:6.5,rot:.3,scale:.32,room:'lobby'},
  {id:'office-books',piece:'book_set',x:6.75,y:.78,z:7.2,rot:1.1,scale:.4,room:'lobby'},
  {id:'office-book',piece:'book_single',x:7.2,y:.775,z:6.45,rot:.5,scale:.38,room:'lobby'},
  {id:'office-frame-stand',piece:'pictureframe_standing_A',x:6.6,y:.68,z:7.35,rot:-.5,scale:.6,room:'lobby'},
  {id:'office-shelf',piece:'shelf_A_small',x:7.96,y:1.48,z:6.85,rot:-P/2,scale:.85,room:'lobby'},
  {id:'office-frame',piece:'pictureframe_small_A',x:7.96,y:2.15,z:7.55,rot:-P/2,scale:.8,room:'lobby'},
  // Corridor stays a passage: frames and one ceiling cobweb only.
  {id:'hall-frame-e',piece:'pictureframe_medium',x:1.54,y:1.72,z:-8.5,rot:-P/2,scale:.72,room:'corridor'},
  {id:'hall-frame-w',piece:'pictureframe_small_A',x:-1.54,y:1.68,z:-12.75,rot:P/2,scale:.8,room:'corridor'},
  {id:'hall-web',piece:'cobweb_D',x:-1.58,y:3.18,z:-13.92,rot:0,scale:.3,room:'corridor'},
  // Unlisted viewing room. One chair, still, facing the small screen.
  {id:'hidden-rug',piece:'rug_oval_A',x:-4.35,y:.02,z:-11.15,rot:.4,scale:.42,room:'hidden'},
  {id:'hidden-chair',piece:'chair_C',x:-4.4,y:0,z:-11.35,rot:-P/4,scale:.95,room:'hidden',solid:true},
  {id:'hidden-table',piece:'table_small',x:-2.9,y:0,z:-8.64,rot:.15,scale:.62,room:'hidden',solid:true},
  {id:'hidden-lamp',piece:'lamp_table',x:-2.7,y:.62,z:-8.75,rot:.4,scale:.3,room:'hidden'},
  {id:'hidden-book',piece:'book_single',x:-3.1,y:.71,z:-8.55,rot:.8,scale:.36,room:'hidden'},
  {id:'hidden-mirror',piece:'ornate_mirror_broken',x:-2.6,y:0,z:-12.02,rot:0,scale:.48,room:'hidden',solid:true},
  {id:'hidden-frame',piece:'frame_C',x:-5.96,y:1.55,z:-9.05,rot:P/2,scale:.55,room:'hidden'},
  {id:'hidden-web',piece:'cobweb_D',x:-5.96,y:2.76,z:-12.12,rot:0,scale:.36,room:'hidden'},
  // Midnight Club, east of the door, south of the bedroom set. Sleeping bags stay.
  {id:'stage-rug',piece:'rug_oval_A',x:5.05,y:.02,z:-15.25,rot:.3,scale:.52,room:'stage'},
  {id:'stage-chair',piece:'armchair_pillows',x:5.55,y:0,z:-15,rot:-P/2,scale:.55,room:'stage',solid:true},
  {id:'stage-table',piece:'table_small',x:4.35,y:0,z:-15.65,rot:.2,scale:.55,room:'stage',solid:true},
  {id:'stage-lamp',piece:'lamp_table',x:4.5,y:.55,z:-15.5,rot:.5,scale:.3,room:'stage'},
  {id:'stage-book',piece:'book_single',x:4.15,y:.635,z:-15.75,rot:1,scale:.34,room:'stage'},
  {id:'stage-frame',piece:'pictureframe_medium',x:6.42,y:1.8,z:-15.15,rot:-P/2,scale:.78,room:'stage'},
  {id:'stage-web',piece:'cobweb_A',x:5.95,y:4.92,z:-14.5,rot:.2,scale:.42,room:'stage'},
  // Broadcast archive. The FINAL tape sits on archive-shelf; the old box shelf is gone.
  {id:'archive-shelf',piece:'cabinet_medium',x:-11,y:0,z:-16.02,rot:P,scale:1,room:'archive',solid:true},
  {id:'archive-hutch',piece:'cabinet_medium_decorated',x:-10.15,y:0,z:-23.02,rot:0,scale:.88,room:'archive',solid:true},
  {id:'archive-cab-n',piece:'cabinet_small',x:-13.85,y:0,z:-23.04,rot:0,scale:.85,room:'archive',solid:true},
  {id:'archive-cab-w',piece:'cabinet_small_decorated',x:-15.02,y:0,z:-21.7,rot:P/2,scale:.8,room:'archive',solid:true},
  {id:'archive-desk',piece:'table_small',x:-13.2,y:0,z:-16.05,rot:.1,scale:.72,room:'archive',solid:true},
  {id:'archive-chair',piece:'chair_C',x:-13.2,y:0,z:-17.05,rot:0,scale:.9,room:'archive',solid:true},
  {id:'archive-lamp',piece:'lamp_table',x:-12.95,y:.72,z:-16.15,rot:.6,scale:.3,room:'archive'},
  {id:'archive-books',piece:'book_set',x:-13.45,y:.82,z:-15.95,rot:.9,scale:.4,room:'archive'},
  {id:'archive-book-top',piece:'book_set',x:-10.35,y:1.105,z:-16.05,rot:.5,scale:.42,room:'archive'},
  {id:'archive-shelf-wall',piece:'shelf_B_large_decorated',x:-11,y:1.55,z:-15.52,rot:P,scale:1,room:'archive'},
  {id:'archive-frame',piece:'pictureframe_large_A',x:-6.54,y:1.85,z:-17.15,rot:-P/2,scale:.7,room:'archive'},
  {id:'archive-mirror',piece:'ornate_mirror_broken',x:-6.52,y:0,z:-22.05,rot:-P/2,scale:.52,room:'archive',solid:true},
  {id:'archive-web',piece:'cobweb_B',x:-7.15,y:4.32,z:-22.85,rot:.4,scale:.48,room:'archive'},
  {id:'archive-web-corner',piece:'cobweb_D',x:-15.46,y:4.36,z:-23.46,rot:0,scale:.4,room:'archive'}
];
