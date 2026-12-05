import { Container, Graphics, Rectangle, Text } from 'pixi.js';
import gsap from 'gsap';
import { Frog } from '../frog.js';
import { sfx, playMusic } from '../audio.js';
import { makeDraggable } from '../drag.js';
import { createLevelKit, bounce } from './kit.js';
import { art, fit } from '../art/art.js';
import { FONT, COLORS } from '../config.js';
import {
  drawBackdrop, drawShelf, drawMixer, drawCookieJar, drawCookie, drawBoard, drawCarpet, drawCat, drawCushion,
  drawSmallTable,
} from '../art/props.js';

// ============================================================
// LEVEL 7 — The Squeaky Floorboard
//
// Goal: wake up the cat (help the frog get caught!).
// He tiptoes back and forth to the cookie jar.
// The cat's sleep meter fills with noise — 3 noises wake it.
//
//  🌀 turn on the mixer → a gentle background hum
//  🪵 tap the spare boards to find the LOUD one, slide it into his path
//  🧶 fold the carpet → he trips
// ============================================================

const FROG_SIZE = 0.95;
const PATH_Y = 1060; // he sneaks along the floor between the furniture and the rug
const START_X = 53;
const END_X = 403; // by the little table: from here he hops up to the cookie jar
const STEP = 70; // every step lands on 53, 123, 193 ... 403
const SLOT_XS = [403]; // the floorboard on his path (one of the planks in your background), his last step
const CARPET_X = 333; // where the folded-up rug sticks into his path
const SPARE_XS = [170, 360, 550];

// The plank in your background that the replaceable board sits on:
// its right edge is the straight line at x = 446, it runs from the wall (y 870) to the bottom.
const PLANK = { right: 446, top: 870, bottom: 1280 };

export function createLevel7(app, { onWin }) {
  // Your floorboard drawing is a long plank running into the room (perspective).
  const DRAWN = !!art['level7/board'];
  // drawBoard() makes the plank 70 wide; this grows it to fill the whole plank in the background
  const SLOT_SCALE = DRAWN ? (PLANK.bottom - PLANK.top) / (70 * (art['level7/board'].height / art['level7/board'].width)) : 1.2;
  const SLOT_TALL = DRAWN ? 1 : 2.2;
  // where the board's middle goes so its right edge lines up with the plank line
  const SLOT_X = DRAWN ? PLANK.right - (222 / art['level7/board'].width - 0.5) * 70 * SLOT_SCALE : SLOT_XS[0];
  const SLOT_Y = DRAWN ? (PLANK.top + PLANK.bottom) / 2 : PATH_Y + 14;
  const SPARE_SCALE = DRAWN ? 0.75 : 1.2;
  const SPARE_Y = DRAWN ? 1235 : 1228;
  const SPARE_TURN = DRAWN ? -Math.PI / 2 + 0.06 : 0; // spare planks lie sideways on the rug
  const CAT_SIZE = art['level7/cat'] ? 3.05 : 3.3;
  // where he stands on the table, next to the jar
  const ON_TABLE = { x: 545, y: 888 };
  // draw order: on the floor he's behind the table and the rug, up on the table he's in front
  const Z_FLOOR = 3.5;
  const Z_TABLE = 6;
  const BIG_RUG = !!art['shared/carpet-flat'];

  const kit = createLevelKit(app, {
    onWin,
    hints: [
      { key: 'mixer', icon: drawMixer() },
      { key: 'board', icon: drawBoard() },
      { key: 'carpet', icon: drawCarpet() },
    ],
  });
  const { scene, state, add, tap } = kit;

  const game = {
    noise: 0, // the cat's sleep meter (0–3)
    direction: 1, // 1 = going to the jar, -1 = going back
    paused: false,
    carpetFolded: false,
    hasCookie: false,
  };

  // ---------- the kitchen ----------
  add(drawBackdrop({ wall: 0xf2e2c4, stripe: 0xe9d4ad, floor: 0x9b6a45, floorY: 860, image: 'level7/bg' }), 0);

  // the mixer sits on the chest of drawers in your background (or a shelf)
  const MIXER_SPOT = art['level7/bg'] ? { x: 130, y: 572 } : { x: 140, y: 620 };
  const shelf = add(drawShelf(220), 1);
  shelf.position.set(MIXER_SPOT.x, MIXER_SPOT.y);
  shelf.scale.set(1.2);
  shelf.visible = !art['level7/bg'];
  const mixer = add(drawMixer(), 2);
  mixer.position.set(MIXER_SPOT.x, MIXER_SPOT.y);
  mixer.scale.set(1.15);

  // the sleeping cat: ABSURDLY huge, on its cushion in the middle of the room
  const cushion = add(drawCushion(), 1);
  cushion.position.set(art['level7/cushion'] ? 485 : 560, art['level7/cushion'] ? 855 : 712);
  cushion.scale.set(art['level7/cushion'] ? 2.25 : 3.2);
  const cat = add(drawCat(), 2);
  cat.position.set(art['level7/cat'] ? 540 : 600, art['level7/cat'] ? 871 : 700);
  cat.scale.set(CAT_SIZE);
  const meter = add(createMeter(), 3);
  meter.position.set(150, 300);
  meter.scale.set(1.3);

  // the little table with the cookie jar, in front of the cat
  const TABLE = { x: 625, y: 868, size: 1.86 };
  const table = add(drawSmallTable(), 4);
  table.position.set(TABLE.x, TABLE.y);
  table.scale.set(TABLE.size);
  const jar = add(drawCookieJar(), 4.5);
  jar.position.set(TABLE.x + 5, TABLE.y + 25);
  jar.scale.set(1.2);

  kit.every(1.6, () => {
    if (game.noise >= 3) return;
    const z = add(new Text({ text: 'z', style: { fontFamily: FONT, fontSize: 36, fill: 0xffffff, stroke: { color: COLORS.outline, width: 5 } } }), 4);
    z.scale.set(1.8);
    z.position.set(330, 450);
    gsap.to(z, { x: 260, y: 310, alpha: 0, duration: 2, onComplete: () => z.destroy() });
  });

  // ---------- floor: the board on his path, the rug, spare boards ----------
  const loudIndex = Math.floor(Math.random() * SPARE_XS.length); // the loud one is different each time

  // how a board looks when it's set into the floor, or lying on the pile
  function asSlotBoard(board) {
    board.scale.set(SLOT_SCALE, SLOT_SCALE * SLOT_TALL);
    board.rotation = 0;
  }
  function asSpareBoard(board) {
    board.scale.set(SPARE_SCALE, SPARE_SCALE * SLOT_TALL);
  }

  // (drawn just above the background, so the cushion and table stand in front of it)
  const SLOT_Z = 0.5;
  const slots = SLOT_XS.map(() => {
    const board = add(drawBoard(false), SLOT_Z);
    board.position.set(SLOT_X, SLOT_Y);
    asSlotBoard(board);
    board.eventMode = 'none';
    return board;
  });

  // glowing outlines that show where a board can go (only while you drag one)
  const markers = SLOT_XS.map(() => {
    const marker = add(slotOutline(6), 5);
    marker.position.set(SLOT_X, SLOT_Y);
    marker.eventMode = 'none';
    marker.visible = false;
    return marker;
  });

  // the rug: big, like the one in the bedroom, running off the bottom of the screen.
  // Folding it flips its right half over, and the fold sticks up into his path.
  let carpet;
  if (BIG_RUG) {
    const RUG_WIDTH = 760;
    const s = RUG_WIDTH / art['shared/carpet-flat'].width;
    carpet = new Container();
    carpet.flat = fit('shared/carpet-flat', { width: RUG_WIDTH });
    carpet.folded = art['shared/carpet-folded']
      ? fit('shared/carpet-folded', { width: art['shared/carpet-folded'].width * s, ax: 0, x: -RUG_WIDTH / 2 })
      : new Graphics();
    carpet.folded.visible = false;
    carpet.addChild(carpet.flat, carpet.folded);
    carpet.hitArea = new Rectangle(-RUG_WIDTH / 2, -art['shared/carpet-flat'].height * s, RUG_WIDTH, art['shared/carpet-flat'].height * s);
    // the top of the rug sits just in front of his feet
    carpet.position.set(360, PATH_Y + 15 + art['shared/carpet-flat'].height * s);
    add(carpet, 3.8); // under the little table's legs
  } else {
    carpet = add(drawCarpet(), 3);
    carpet.position.set(CARPET_X, SLOT_Y);
    carpet.scale.set(1, SLOT_TALL);
  }

  const spares = SPARE_XS.map((x, i) => {
    const board = add(drawBoard(i === loudIndex), 4.6);
    board.position.set(x, SPARE_Y);
    board.rotation = SPARE_TURN;
    asSpareBoard(board);
    board.home = { x, y: SPARE_Y };
    return board;
  });

  // ---------- the frog ----------
  const frog = add(new Frog(), Z_FLOOR);
  frog.size = FROG_SIZE;
  frog.scale.set(FROG_SIZE);
  frog.position.set(START_X, PATH_Y);
  frog.setFace('open', 'frown');
  const cookie = add(drawCookie(), Z_FLOOR + 0.05);
  cookie.scale.set(1.3);
  cookie.visible = false;

  kit.onFrame(() => {
    cookie.position.set(frog.x + 70 * game.direction, frog.y - 70);
  });

  // ---------- his sneaky loop ----------
  function tiptoe() {
    if (state.finished || game.paused) return;
    const target = frog.x + STEP * game.direction;
    frog.face(game.direction);
    gsap.timeline({ onComplete: () => afterStep() })
      .to(frog, { x: target, duration: 0.35, ease: 'none' })
      .to(frog, { y: PATH_Y - 16, duration: 0.17, ease: 'power1.out' }, '<')
      .to(frog, { y: PATH_Y, duration: 0.18, ease: 'power1.in' }, '>');
  }

  function afterStep() {
    if (state.finished) return;
    const x = Math.round(frog.x);

    // what's he standing on?
    const slotIndex = SLOT_XS.indexOf(x);
    if (slotIndex >= 0 && slots[slotIndex].loud) return squeak();
    if (x === CARPET_X && game.carpetFolded) return trip();

    if (x >= END_X && game.direction === 1) return grabCookie();
    if (x <= START_X && game.direction === -1) {
      game.direction = 1;
      cookie.visible = false;
      game.hasCookie = false;
      frog.say('nom');
      gsap.delayedCall(1, tiptoe);
      return;
    }
    gsap.delayedCall(0.12, tiptoe);
  }

  function grabCookie() {
    frog.face(1);
    const tl = gsap.timeline();
    // hop up onto the little table...
    tl.call(() => {
      frog.zIndex = Z_TABLE;
      cookie.zIndex = Z_TABLE + 0.1;
    });
    kit.hop(tl, frog, ON_TABLE.x, ON_TABLE.y, { height: 60, duration: 0.45 });
    // ...sneak a cookie...
    tl.call(() => {
      frog.setFace('happy', 'smile');
      sfx.pop();
      cookie.visible = true;
      game.hasCookie = true;
      game.direction = -1;
    });
    tl.to({}, { duration: 0.6 });
    // ...and back down to the floor
    tl.call(() => frog.face(-1));
    kit.hop(tl, frog, END_X, PATH_Y, { height: 50, duration: 0.45 });
    tl.call(() => {
      frog.zIndex = Z_FLOOR;
      cookie.zIndex = Z_FLOOR + 0.05;
      frog.setFace('open', 'frown');
    });
    tl.to({}, { duration: 0.3 });
    tl.call(tiptoe);
  }

  gsap.delayedCall(1, tiptoe);

  // ---------- noise! ----------
  function makeNoise(key) {
    gsap.fromTo(cat.scale, { y: CAT_SIZE * 0.95 }, { y: CAT_SIZE, duration: 0.3 }); // stirs in its sleep
    if (kit.isDone(key)) return false; // the same noise again doesn't count twice
    kit.complete(key);
    game.noise++;
    meter.setLevel(game.noise);
    if (game.noise >= 3) {
      catWakesUp();
      return true;
    }
    return false;
  }

  // 🌀 mixer
  tap(mixer, () => {
    bounce(mixer);
    if (kit.isDone('mixer')) return;
    mixer.light.tint = 0x6fdc6f;
    playMusic('hum');
    gsap.to(mixer, { x: '+=2', duration: 0.05, repeat: -1, yoyo: true });
    frog.say('shh!');
    makeNoise('mixer');
  });

  // 🪵 boards: tap a spare to hear it, drag it onto a slot on his path
  [...slots, ...spares].forEach((board) => {
    board.on('pointertap', () => {
      if (board.loud) sfx.squeak();
      else sfx.creak();
      bounce(board);
    });
    makeDraggable(app, board, {
      canDrag: () => !state.finished && spares.includes(board),
      onMove: () => showMarkers(slotUnder(board)),
      onDrop: () => {
        hideMarkers();
        placeBoard(board);
      },
    });
  });

  // which slot (if any) is the dragged board over?
  function slotUnder(board) {
    return SLOT_XS.findIndex(() => Math.abs(board.x - SLOT_X) < 80 && board.y > PLANK.top - 40 && board.y < PATH_Y + 60);
  }

  function showMarkers(activeIndex) {
    markers.forEach((marker, i) => {
      marker.visible = true;
      marker.alpha = i === activeIndex ? 1 : 0.45;
      marker.scale.set(i === activeIndex ? 1.15 : 1);
    });
  }

  function hideMarkers() {
    markers.forEach((marker) => (marker.visible = false));
  }

  function placeBoard(board) {
    const i = slotUnder(board);
    // not on a slot (or he's standing right there) → back to the pile
    if (i < 0 || Math.abs(frog.x - SLOT_XS[i]) < 30) {
      gsap.to(board, { x: board.home.x, y: board.home.y, duration: 0.3 });
      return;
    }
    // swap: the old path board goes to the spare pile
    const old = slots[i];
    old.home = board.home;
    old.zIndex = 4.6; // back on the pile, on top of the rug
    gsap.to(old, { rotation: SPARE_TURN, duration: 0.3 });
    gsap.to(old.scale, { x: SPARE_SCALE, y: SPARE_SCALE * SLOT_TALL, duration: 0.3 });
    old.eventMode = 'static';
    gsap.to(old, { x: old.home.x, y: old.home.y, duration: 0.3 });
    spares[spares.indexOf(board)] = old;

    board.position.set(SLOT_X, SLOT_Y);
    asSlotBoard(board);
    board.zIndex = SLOT_Z; // set into the floor, under the rug and the furniture
    board.eventMode = 'none';
    slots[i] = board;
    sfx.thud();

    // make it obvious: the board thunks into place and glows for a moment
    gsap.fromTo(board.scale, { x: SLOT_SCALE * 1.15, y: SLOT_SCALE * SLOT_TALL * 1.05 }, { x: SLOT_SCALE, y: SLOT_SCALE * SLOT_TALL, duration: 0.4, ease: 'back.out(3)' });
    const glow = add(slotOutline(8), 5);
    glow.eventMode = 'none';
    glow.position.set(SLOT_X, SLOT_Y);
    gsap.to(glow, { alpha: 0, duration: 1.2, delay: 0.3, onComplete: () => glow.destroy() });
    for (let k = 0; k < 6; k++) {
      const dust = add(new Graphics().circle(0, 0, 6).fill(0xfdf6e3), 6);
      dust.eventMode = 'none';
      dust.position.set(SLOT_XS[i], PATH_Y + 20);
      gsap.to(dust, { x: SLOT_XS[i] - 70 + k * 28, y: PATH_Y - 10 - Math.random() * 30, alpha: 0, duration: 0.5, onComplete: () => dust.destroy() });
    }
  }

  function squeak() {
    game.paused = true;
    sfx.squeak();
    frog.setFace('shocked', 'scream');
    frog.say('!');
    gsap.to(frog.scale, { y: FROG_SIZE * 1.2, duration: 0.1, yoyo: true, repeat: 1 });
    if (makeNoise('board')) return;
    gsap.delayedCall(1.5, () => {
      frog.setFace('open', 'frown');
      frog.say('shh');
      game.paused = false;
      // the board is his last step before the table
      if (Math.round(frog.x) >= END_X && game.direction === 1) grabCookie();
      else tiptoe();
    });
  }

  // 🧶 carpet
  tap(carpet, () => {
    if (Math.abs(frog.x - CARPET_X) < 30) return;
    game.carpetFolded = !game.carpetFolded;
    carpet.flat.visible = !game.carpetFolded;
    carpet.folded.visible = game.carpetFolded;
    sfx.pop();
  });

  function trip() {
    game.paused = true;
    const tl = gsap.timeline();
    tl.call(() => {
      frog.setFace('shocked', 'scream');
      sfx.crash();
    });
    tl.to(frog, { rotation: 1.4 * game.direction, x: `+=${30 * game.direction}`, duration: 0.25, ease: 'power2.in' });
    tl.call(() => {
      if (game.hasCookie) gsap.to(cookie, { y: '-=80', duration: 0.2, yoyo: true, repeat: 1 });
    });
    tl.call(() => {
      if (makeNoise('carpet')) tl.kill();
    });
    tl.to({}, { duration: 0.8 });
    tl.to(frog, { rotation: 0, x: CARPET_X, duration: 0.3 });
    tl.call(() => {
      // he flattens the carpet again and carries on
      game.carpetFolded = false;
      carpet.flat.visible = true;
      carpet.folded.visible = false;
      frog.setFace('angry', 'frown');
      frog.say('shh!');
    });
    tl.to({}, { duration: 0.8 });
    tl.call(() => {
      frog.setFace('open', 'frown');
      game.paused = false;
      tiptoe();
    });
  }

  // ---------- the cat wakes up! ----------
  function catWakesUp() {
    state.finished = true;
    game.paused = true;
    const tl = gsap.timeline({ delay: 0.6 });
    tl.call(() => {
      cat.sleepEyes.visible = false;
      cat.awakeEyes.visible = true;
      sfx.meow();
    });
    tl.to(cat.scale, { x: CAT_SIZE * 1.06, y: CAT_SIZE * 1.12, duration: 0.3, ease: 'back.out(3)' });
    tl.call(() => {
      frog.setFace('shocked', 'scream');
      frog.say('eep');
    });
    tl.to(frog, { y: PATH_Y - 40, duration: 0.15, yoyo: true, repeat: 1 });
    tl.to({}, { duration: 1.2 });
    tl.call(() => {
      state.finished = false;
      kit.win();
    });
  }

  return scene;
}

// glowing outline the size of one board slot
function slotOutline(width) {
  // the plank's shape in the floor (it's narrower at the back), down to where the rug starts
  const g = art['level7/board']
    ? new Graphics().poly([-5, -205, 53, -205, 52, 55, -32, 55])
    : new Graphics().roundRect(-66, -38, 132, 76, 12);
  return g.stroke({ width, color: 0xffe066 });
}

// three dots that fill up as the noise grows
function createMeter() {
  const meter = new Container();
  const dots = [];
  meter.addChild(new Graphics().roundRect(-80, -25, 160, 50, 25).fill(0xfdf6e3).stroke({ width: 4, color: COLORS.outline }));
  for (let i = 0; i < 3; i++) {
    const dot = new Graphics().circle(-45 + i * 45, 0, 14).fill(0xffffff).stroke({ width: 3, color: COLORS.outline });
    dot.tint = 0xd8cbb5;
    meter.addChild(dot);
    dots.push(dot);
  }
  meter.setLevel = (level) => {
    dots.forEach((d, i) => (d.tint = i < level ? [0xf2c66d, 0xe8a33d, 0xd2453a][i] : 0xd8cbb5));
    gsap.fromTo(meter.scale, { x: 1.3, y: 1.3 }, { x: 1, y: 1, duration: 0.4, ease: 'back.out(3)' });
  };
  return meter;
}
