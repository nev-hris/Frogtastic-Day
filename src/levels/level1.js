import { Container, Graphics, Text, Rectangle } from 'pixi.js';
import gsap from 'gsap';
import { Frog } from '../frog.js';
import { sfx, playMusic, stopMusic } from '../audio.js';
import { makeDraggable } from '../drag.js';
import { DESIGN_WIDTH, FONT, COLORS } from '../config.js';
import { drawRoom, drawBedBack, drawBedFront, createBlanket, createWindow, createWindLines, createBoombox } from '../art/room.js';
import { drawMusicNote, drawFeather, drawWind } from '../art/icons.js';
import { createTodoList } from '../ui/todoList.js';
import { art, fit } from '../art/art.js';

// ============================================================
// LEVEL 1 — The Nap Interrupted
//
// Goal: get the frog out of bed in 3 different ways (the to-do list).
//
//  🎵 Boombox:  tap 3 times → lullaby → pop → HEAVY METAL.
//               He flies out of bed, stomps the boombox and goes back
//               to sleep CRANKY (grumpy cloud over his head).
//  🌬️ Window:   open it → wind blows in (and a feather!).
//               Pull the blanket while it's open → the wind steals it,
//               he has to get up and slam the window shut.
//  🪶 Feather:  tickle him while he's calm → he just giggles.
//               tickle him while he's CRANKY → giant sneeze, out of bed.
//
//  Wrong moves: tapping him (grumble + roll over),
//               pulling the blanket with the window shut (he grabs it back).
// ============================================================

// Spots in the room (design coordinates)
const BED_SCALE = 1.6; // a big cosy bed, running off the right edge
const BED = { x: 480, y: 820 };
const BLANKET_HOME = { x: 480, y: 690 }; // high enough to tuck him in up to his arms
const BLANKET_SCALE = 1.75;
const UNDER_WINDOW = { x: 230, y: 1170 };
const FEATHER_FLOOR_Y = 1185;
const FROG_SIZE = 1.1;
const TICKLES_NEEDED = 40; // how much feather rubbing before he reacts
const BOOMBOX = { x: 140, y: 1250, size: 1.6 };
const BOOMBOX_HEIGHT = 211; // how tall the boombox is on screen
const BEHIND_BOOMBOX = { x: 175, y: 1150 }; // where he lands after the heavy metal blast
const ON_BOOMBOX = { x: 140, y: BOOMBOX.y - BOOMBOX_HEIGHT + 12 }; // standing on top of it

// Draw order (higher = on top). The headboard + pillows (bed-back) sit on the mattress (bed-front);
// in bed he lies on top of both, under the blanket.
const Z = { room: 0, wind: 2, bedFront: 12, bedBack: 13, frogInBed: 15, blanket: 20, items: 30, frogStanding: 50, zzz: 60, ui: 100 };

// onWin() is called once all 3 to-do items are done and the ending has played.
export function createLevel1(app, { onWin }) {
  const scene = new Container();
  scene.sortableChildren = true; // lets us change zIndex to move things in front/behind

  const state = {
    busy: false, // true while an animation plays (taps are ignored)
    windowOpen: false,
    featherInRoom: false,
    featherReady: false,
    volume: 0, // boombox volume 0–3
    cranky: false,
    tickle: 0,
    done: { music: false, wind: false, feather: false },
    finished: false,
  };

  // ---------- build the room ----------
  add(drawRoom(), Z.room);

  const win = add(createWindow(), Z.room);
  win.position.set(-130, -90); // huge, running off the top and left edges
  win.scale.set(2.2);

  const windLines = add(createWindLines(), Z.wind);
  // rug, drawn big and running off the bottom
  let rug;
  if (art['level1/rug']) {
    rug = add(fit('level1/rug', { width: 880, x: 360, y: 1290 }), 1);
  } else {
    rug = add(new Graphics().ellipse(360, 1270, 430, 150).fill(0xd9826b).stroke({ width: 6, color: COLORS.outline }), 1);
    rug.ellipse(360, 1270, 340, 110).stroke({ width: 5, color: 0xf2c3a0 });
  }
  rug.eventMode = 'none';

  windLines.position.set(430, 120);

  biggerBed(add(drawBedBack(), Z.bedBack));

  const frog = add(new Frog(), Z.frogInBed);
  frog.position.set(BED.x, BED.y);
  frog.scale.set(FROG_SIZE);

  biggerBed(add(drawBedFront(), Z.bedFront));

  const blanket = add(createBlanket(), Z.blanket);
  blanket.position.set(BLANKET_HOME.x, BLANKET_HOME.y);
  blanket.scale.set(BLANKET_SCALE);

  const boombox = add(createBoombox(), Z.items);
  boombox.position.set(BOOMBOX.x, BOOMBOX.y);
  boombox.scale.set(BOOMBOX.size);

  const feather = add(drawFeather(), Z.items);
  feather.scale.set(1.5);
  feather.hitArea = new Rectangle(-50, -50, 100, 100);
  feather.visible = false;

  const zzzLayer = add(new Container(), Z.zzz);

  const todo = add(
    createTodoList([
      { key: 'music', icon: drawMusicNote() },
      { key: 'wind', icon: drawWind() },
      { key: 'feather', icon: drawFeather() },
    ]),
    Z.ui,
  );
  todo.position.set((DESIGN_WIDTH - todo.totalWidth) / 2, 40);
  todo.startHints(30);

  // ---------- small helpers ----------

  // grow a bed drawing around the middle of the bed's feet
  function biggerBed(drawing) {
    drawing.pivot.set(380, 900);
    drawing.position.set(BED.x, 980);
    drawing.scale.set(BED_SCALE);
  }

  function add(thing, zIndex) {
    thing.zIndex = zIndex;
    scene.addChild(thing);
    return thing;
  }

  function sleepyMouth() {
    if (state.cranky) return 'frown';
    if (state.volume === 1) return 'smile'; // he loves the lullaby
    return 'snore';
  }

  function goBackToSleep() {
    frog.setFace('sleepy', sleepyMouth());
    state.busy = false;
  }

  // Squash and stretch when landing
  function squash(tl) {
    tl.to(frog.scale, { x: FROG_SIZE * 1.18, y: FROG_SIZE * 0.78, duration: 0.08 });
    tl.to(frog.scale, { x: FROG_SIZE, y: FROG_SIZE, duration: 0.3, ease: 'back.out(3)' });
  }

  // Add a hop to a timeline: arcs up, lands at (x, y), squashes
  function hop(tl, x, y, height = 70, duration = 0.4) {
    tl.to(frog, { x, duration, ease: 'none' });
    tl.to(frog, { y: () => Math.min(frog.y, y) - height, duration: duration / 2, ease: 'power2.out' }, '<');
    tl.to(frog, { y, duration: duration / 2, ease: 'power2.in' }, '>');
    tl.call(() => sfx.pop());
    squash(tl);
  }

  // Tick a to-do item. When all three are done → finale.
  function complete(key) {
    if (!state.done[key]) {
      state.done[key] = true;
      todo.tick(key);
      sfx.tick();
    }
    if (Object.values(state.done).every(Boolean)) finale();
    else goBackToSleep();
  }

  // ---------- WRONG MOVE: tap the frog ----------

  function grumbleAndRollOver() {
    state.busy = true;
    sfx.grumble();
    frog.setFace('angry', 'frown');
    const tl = gsap.timeline({ onComplete: goBackToSleep });
    tl.to(frog, { y: BED.y - 25, duration: 0.15, yoyo: true, repeat: 1 });
    tl.add(frog.flip());
    tl.to({}, { duration: 0.5 });
  }

  frog.on('pointertap', () => {
    if (state.busy) return;
    grumbleAndRollOver();
  });

  // ---------- the blanket ----------

  makeDraggable(app, blanket, {
    canDrag: () => !state.busy,
    onDrop: () => {
      if (state.busy) return;
      const pulled = Math.hypot(blanket.x - BLANKET_HOME.x, blanket.y - BLANKET_HOME.y);
      if (pulled < 80) {
        gsap.to(blanket, { x: BLANKET_HOME.x, y: BLANKET_HOME.y, duration: 0.3, ease: 'back.out' });
      } else if (state.windowOpen) {
        windSolution();
      } else {
        grabBlanketBack();
      }
    },
  });

  // WRONG MOVE: he yanks it back and glares at you
  function grabBlanketBack() {
    state.busy = true;
    frog.setFace('shocked', 'frown');
    sfx.grumble();
    const tl = gsap.timeline({ onComplete: goBackToSleep });
    tl.to(frog, { y: BED.y - 30, duration: 0.2 });
    tl.to(blanket, { x: BLANKET_HOME.x, y: BLANKET_HOME.y, duration: 0.3, ease: 'power3.in' });
    tl.call(() => {
      sfx.squish();
      frog.setFace('angry', 'frown');
    });
    tl.to(frog, { y: BED.y, duration: 0.15 });
    tl.to(frog.scale, { x: FROG_SIZE * 1.08, y: FROG_SIZE * 1.08, duration: 0.15, yoyo: true, repeat: 1 }); // huff!
    tl.to({}, { duration: 0.9 }); // glare at the player
  }

  // ---------- the window ----------

  win.on('pointertap', () => {
    if (state.busy) return;
    state.windowOpen = !state.windowOpen;
    win.setOpen(state.windowOpen);

    if (state.windowOpen) {
      sfx.whoosh();
      startWind();
      shiver();
      if (!state.featherInRoom) blowFeatherIn();
    } else {
      sfx.thud();
      stopWind();
    }
  });

  // A little "brrr" in his sleep (hint: he doesn't like the cold)
  function shiver() {
    state.busy = true;
    frog.setFace('sleepy', 'frown');
    gsap.to(frog, { x: BED.x + 5, duration: 0.05, repeat: 9, yoyo: true, onComplete: goBackToSleep });
  }

  function startWind() {
    windLines.children.forEach((line, i) => {
      gsap.fromTo(
        line,
        { x: 0 },
        {
          x: 220,
          duration: 1.4,
          delay: i * 0.4,
          repeat: -1,
          ease: 'none',
          onUpdate: () => (line.alpha = Math.sin((line.x / 220) * Math.PI) * 0.8),
        },
      );
    });
  }

  function stopWind() {
    windLines.children.forEach((line) => {
      gsap.killTweensOf(line);
      line.alpha = 0;
    });
  }

  // WIN #2: window open + blanket pulled
  function windSolution() {
    state.busy = true;
    sfx.whoosh();
    const tl = gsap.timeline();

    // the wind steals the blanket
    tl.to(blanket, { x: 520, y: 1150, rotation: 0.15, duration: 0.9, ease: 'power1.inOut' });
    tl.to(blanket.scale, { x: BLANKET_SCALE * 0.8, y: BLANKET_SCALE * 0.8, duration: 0.9 }, '<');
    // he FREEZES (the same cold look as the bath level)
    tl.call(() => {
      frog.setFace('shocked', 'frown');
      frog.setCold(true);
      sfx.brr();
    });
    tl.to({}, { duration: 1.2 });

    // he gets up, furious
    tl.call(() => {
      frog.setFace('angry', 'frown');
      frog.zIndex = Z.frogStanding;
    });
    hop(tl, 380, 1170, 90, 0.45);
    hop(tl, UNDER_WINDOW.x, UNDER_WINDOW.y, 40, 0.3);

    // big jump to SLAM the window
    tl.to(frog, { y: 790, duration: 0.4, ease: 'power2.out' });
    tl.call(() => {
      state.windowOpen = false;
      win.setOpen(false);
      stopWind();
      sfx.thud();
    });
    tl.to(win, { x: '+=6', duration: 0.04, yoyo: true, repeat: 5 });
    tl.to(frog, { y: UNDER_WINDOW.y, duration: 0.4, ease: 'power2.in' });
    tl.call(() => sfx.thud());
    squash(tl);

    // grab the blanket and stomp back to bed
    hop(tl, 470, 1180, 60, 0.4);
    tl.addLabel('backToBed');
    hop(tl, BED.x, BED.y, 140, 0.55);
    tl.to(blanket, { x: BLANKET_HOME.x, y: BLANKET_HOME.y, rotation: 0, duration: 0.55, ease: 'power2.inOut' }, 'backToBed');
    tl.to(blanket.scale, { x: BLANKET_SCALE, y: BLANKET_SCALE, duration: 0.55 }, 'backToBed');

    tl.call(() => {
      frog.zIndex = Z.frogInBed;
      frog.setCold(false); // warm again under the blanket
      complete('wind');
    });
  }

  // ---------- the feather ----------

  function blowFeatherIn() {
    state.featherInRoom = true;
    feather.visible = true;
    feather.position.set(160, 260);
    gsap.to(feather, {
      keyframes: [
        { x: 330, y: 520, rotation: 1.2, duration: 0.9 },
        { x: 180, y: 820, rotation: -0.5, duration: 0.9 },
        { x: 330, y: FEATHER_FLOOR_Y, rotation: 0.4, duration: 0.9 },
      ],
      ease: 'sine.inOut',
      onComplete: () => (state.featherReady = true),
    });
  }

  function dropFeather() {
    gsap.to(feather, { y: FEATHER_FLOOR_Y, rotation: 0.4, duration: 0.9, ease: 'sine.inOut' });
  }

  makeDraggable(app, feather, {
    canDrag: () => state.featherReady && !state.busy,
    onMove: () => {
      feather.rotation = Math.sin(Date.now() / 60) * 0.4; // wiggle
      const nearHead = Math.hypot(feather.x - frog.x, feather.y - (frog.y - 170)) < 130;
      if (!nearHead) return;

      state.tickle++;
      frog.setFace('sleepy', state.cranky ? 'frown' : 'smile');
      if (state.tickle >= TICKLES_NEEDED) {
        state.tickle = 0;
        if (state.cranky) sneezeSolution();
        else sleepyGiggle();
      }
    },
    onDrop: () => {
      if (state.busy) return; // an animation is already handling the feather
      state.tickle = 0;
      frog.setFace('sleepy', sleepyMouth());
      dropFeather();
    },
  });

  // NOT YET: he's in a good mood, so tickling only makes him giggle
  function sleepyGiggle() {
    state.busy = true;
    sfx.giggle();
    frog.setFace('sleepy', 'smile');
    dropFeather();
    const tl = gsap.timeline({ onComplete: goBackToSleep });
    tl.to(frog, { rotation: 0.08, duration: 0.08, yoyo: true, repeat: 5 });
    tl.add(frog.flip());
    tl.to({}, { duration: 0.4 });
  }

  // WIN #3: he's cranky, so the tickle makes him sneeze out of bed
  function sneezeSolution() {
    state.busy = true;
    const tl = gsap.timeline();
    tl.call(() => frog.setFace('sleepy', 'scream'));

    // "ah... ah..."
    for (let i = 0; i < 2; i++) {
      tl.call(() => sfx.sneezeBuildUp());
      tl.to(frog.scale, { x: FROG_SIZE * 0.92, y: FROG_SIZE * 1.15, duration: 0.35, ease: 'power1.out' });
      tl.to(frog.scale, { x: FROG_SIZE, y: FROG_SIZE, duration: 0.15 });
    }

    // "CHOO!"
    tl.call(() => {
      sfx.sneeze();
      frog.setFace('shocked', 'scream');
      frog.zIndex = Z.frogStanding;
      gsap.to(feather, { x: feather.x + 140, y: feather.y - 160, rotation: 4, duration: 0.4, ease: 'power2.out', onComplete: dropFeather });
    });
    tl.to(frog, { x: 380, y: 400, rotation: -Math.PI * 2, duration: 0.5, ease: 'power2.out' });
    tl.to(frog, { y: 1180, duration: 0.45, ease: 'power2.in' });
    tl.set(frog, { rotation: 0 });
    tl.call(() => sfx.thud());
    squash(tl);

    tl.call(() => {
      frog.setFace('angry', 'frown');
      sfx.grumble();
    });
    tl.to(frog, { x: '+=8', duration: 0.05, yoyo: true, repeat: 7 }); // fuming
    tl.to({}, { duration: 0.4 });
    tl.call(() => {
      state.cranky = false;
      frog.setCranky(false);
    });
    hop(tl, BED.x, BED.y, 140, 0.55);
    tl.call(() => {
      frog.zIndex = Z.frogInBed;
      complete('feather');
    });
  }

  // ---------- the boombox ----------

  let danceTween = null;

  function danceBoombox(beat) {
    stopDance();
    danceTween = gsap.fromTo(boombox.body, { rotation: -0.05 }, { rotation: 0.05, duration: beat, yoyo: true, repeat: -1, ease: 'sine.inOut' });
  }

  function stopDance() {
    if (danceTween) danceTween.kill();
    boombox.body.rotation = 0;
  }

  boombox.on('pointertap', () => {
    if (state.busy) return;
    state.volume = Math.min(state.volume + 1, 3);
    boombox.setVolume(state.volume);
    sfx.pop();
    gsap.fromTo(boombox.body.scale, { y: 0.85 }, { y: 1, duration: 0.3, ease: 'back.out(3)' });

    if (state.volume === 1) {
      playMusic('lullaby');
      danceBoombox(0.42);
      frog.setFace('sleepy', sleepyMouth()); // happy little smile
    } else if (state.volume === 2) {
      playMusic('pop');
      danceBoombox(0.24);
      grumbleAndRollOver();
    } else {
      playMusic('metal');
      danceBoombox(0.07);
      metalSolution();
    }
  });

  // WIN #1: heavy metal blasts him out of bed
  function metalSolution() {
    state.busy = true;
    frog.zIndex = Z.frogStanding;
    frog.setFace('shocked', 'scream');
    const tl = gsap.timeline();

    tl.to(frog, { y: 320, rotation: Math.PI * 2, duration: 0.5, ease: 'power3.out' });
    // he lands on the floor just BEHIND the boombox (it hides his feet)
    tl.call(() => (frog.zIndex = Z.items - 1));
    tl.to(frog, { x: BEHIND_BOOMBOX.x, y: BEHIND_BOOMBOX.y, duration: 0.5, ease: 'power2.in' });
    tl.set(frog, { rotation: 0 });
    tl.call(() => sfx.thud());
    squash(tl);
    tl.call(() => {
      frog.setFace('angry', 'frown');
      sfx.grumble();
    });
    tl.to({}, { duration: 0.3 });

    // hops up and STOMPS the boombox: it squashes right down under him
    tl.call(() => (frog.zIndex = Z.frogStanding));
    hop(tl, ON_BOOMBOX.x, ON_BOOMBOX.y, 90, 0.45);
    tl.call(() => {
      stopMusic();
      stopDance();
      sfx.squish();
      state.volume = 0;
      boombox.setVolume(0);
    });
    tl.addLabel('stomp');
    tl.to(boombox.body.scale, { y: 0.55, duration: 0.1, ease: 'power2.in' }, 'stomp');
    tl.to(frog, { y: ON_BOOMBOX.y + BOOMBOX_HEIGHT * 0.45, duration: 0.1, ease: 'power2.in' }, 'stomp'); // he sinks down with it
    tl.to({}, { duration: 0.25 });
    tl.addLabel('springBack');
    tl.to(boombox.body.scale, { y: 1, duration: 0.5, ease: 'elastic.out' }, 'springBack');
    tl.to(frog, { y: ON_BOOMBOX.y, duration: 0.5, ease: 'elastic.out' }, 'springBack');

    // back to bed, now CRANKY
    hop(tl, 340, 1180, 60, 0.35);
    hop(tl, BED.x, BED.y, 140, 0.55);
    tl.call(() => {
      frog.zIndex = Z.frogInBed;
      state.cranky = true;
      frog.setCranky(true);
      complete('music');
    });
  }

  // ---------- floating Z's ----------

  function spawnZ() {
    if (!state.busy && !state.finished) {
      const side = Math.sign(frog.puppet.scale.x);
      const z = new Text({
        text: 'z',
        style: { fontFamily: FONT, fontSize: 46, fill: 0xffffff, stroke: { color: COLORS.outline, width: 6 } },
      });
      z.anchor.set(0.5);
      z.position.set(frog.x + 90 * side, frog.y - 230);
      zzzLayer.addChild(z);
      const big = state.volume === 1 ? 1.6 : 1.1; // extra cosy during the lullaby
      gsap.fromTo(z.scale, { x: 0.4, y: 0.4 }, { x: big, y: big, duration: 2.2 });
      gsap.to(z, { x: z.x + 50 * side, y: z.y - 140, alpha: 0, duration: 2.2, ease: 'sine.out', onComplete: () => z.destroy() });
    }
    gsap.delayedCall(1.1, spawnZ);
  }
  spawnZ();

  // ---------- FINALE: all 3 done ----------

  function finale() {
    state.finished = true;
    state.busy = true;
    stopMusic();
    stopDance();

    const tl = gsap.timeline();
    tl.call(() => frog.setFace('open', 'frown'));
    tl.to({}, { duration: 0.5 });
    tl.call(() => {
      frog.setFace('angry', 'frown');
      frog.zIndex = Z.frogStanding;
      sfx.grumble();
    });
    // he gives up on sleeping and stomps out of bed...
    hop(tl, 360, 1190, 120, 0.6);
    // ...and his own little rain cloud follows him
    tl.call(() => frog.startRain());
    for (let i = 0; i < 3; i++) {
      tl.to(frog.scale, { y: FROG_SIZE * 0.85, duration: 0.1 });
      tl.to(frog.scale, { y: FROG_SIZE, duration: 0.18 });
      tl.call(() => sfx.splash());
    }
    tl.call(() => {
      sfx.win();
      onWin();
    });
  }

  return scene;
}
