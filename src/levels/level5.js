import { Container, Graphics, Rectangle } from 'pixi.js';
import gsap from 'gsap';
import { Frog } from '../frog.js';
import { sfx, playMusic, stopMusic } from '../audio.js';
import { makeDraggable } from '../drag.js';
import { createWindow, createBoombox } from '../art/room.js';
import { createLevelKit, bounce, shake } from './kit.js';
import {
  drawBackdrop, drawShelf, drawTree, drawGift, drawJackInBox, drawJackFace, drawCoal, drawSocksProp,
  drawLightBulb, drawSnowflake, drawMusicNoteSmall, drawHeart,
} from '../art/props.js';

// ============================================================
// LEVEL 5 — The Gift That Bites Back
//
// Goal: swap his gift for a decoy, 3 times.
// He slowly unties the bow. Distract him, then drag the matching
// decoy (it wiggles) from under the tree onto the gift.
//
//  💡 tree lights off → he can't see    → 🤡 jack-in-the-box
//  🌬️ open the window → he goes to it   → ⚫ lump of coal
//  🎵 holiday music   → he dances       → 🧦 ugly socks
//
//  If he opens the REAL gift he just enjoys it, and a new one appears.
// ============================================================

const FROG_SIZE = 1.05;
const GIFT = { x: 440, y: 1150 };
const FROG_SPOT = { x: 610, y: 1160 };
const BY_WINDOW = { x: 600, y: 1160 };
const UNTIE_SECONDS = 8;

export function createLevel5(app, { onWin }) {
  const kit = createLevelKit(app, {
    onWin,
    hints: [
      { key: 'lights', icon: drawLightBulb() },
      { key: 'window', icon: drawSnowflake() },
      { key: 'music', icon: drawMusicNoteSmall() },
    ],
  });
  const { scene, state, add, tap } = kit;

  const game = {
    untie: 0, // 0 → 1, when it reaches 1 he opens the gift
    contents: 'real', // what's really inside the gift
    distraction: null, // 'lights' | 'window' | 'music' | null
    ready: false, // he's at the gift, untying
  };

  // ---------- the living room ----------
  add(drawBackdrop({ wall: 0xf3d9c4, stripe: 0xe8c9b0, floorY: 900, image: 'level5/bg' }), 0);
  const darkness = add(new Graphics().rect(0, 0, 720, 1280).fill(0x1b1530), 50);
  darkness.alpha = 0;
  darkness.eventMode = 'none'; // decoration only: never catch taps

  const win = add(createWindow(), 1);
  win.position.set(410, 20); // huge, running off the top and right edges
  win.scale.set(1.65);

  // a BIG tree filling most of the left side
  const tree = add(drawTree(), 2);
  tree.position.set(80, 1060); // runs off the left edge
  tree.scale.set(2.2);

  // the boombox sits on a shelf under the window
  const shelf = add(drawShelf(240), 2);
  shelf.position.set(590, 720);
  const boombox = add(createBoombox(), 3);
  boombox.position.set(590, 734); // resting on the shelf board
  boombox.scale.set(0.95);

  // decoys under the tree, each matched to one distraction
  const decoys = {
    lights: add(drawJackInBox(), 4),
    window: add(drawCoal(), 4),
    music: add(drawSocksProp(), 4),
  };
  const decoyHome = { lights: { x: 75, y: 1190 }, window: { x: 180, y: 1200 }, music: { x: 285, y: 1195 } };
  for (const [kind, decoy] of Object.entries(decoys)) {
    decoy.position.set(decoyHome[kind].x, decoyHome[kind].y);
    decoy.scale.set(1.3);
    decoy.hitArea = new Rectangle(-50, -100, 100, 110);
  }

  const gift = add(new Container(), 6);
  const giftBox = drawGift();
  gift.addChild(giftBox);
  gift.position.set(GIFT.x, GIFT.y);
  gift.scale.set(1.3);
  gift.hitArea = new Rectangle(-80, -140, 160, 145);

  const frog = add(new Frog(), 7);
  frog.size = FROG_SIZE;
  frog.scale.set(FROG_SIZE);
  frog.position.set(850, FROG_SPOT.y); // walks in from the right

  // ---------- intro: he walks up and inspects the gift ----------
  const intro = gsap.timeline({ delay: 0.5 });
  intro.call(() => frog.setFace('open', 'snore'));
  kit.walk(intro, frog, FROG_SPOT.x, FROG_SPOT.y, { steps: 4 });
  intro.call(() => {
    frog.face(-1);
    frog.say('hmm?');
  });
  intro.to({}, { duration: 1 });
  intro.call(startUntying);

  let fiddle = null;
  function startUntying() {
    game.ready = true;
    // once a decoy is inside, don't make the player wait: he's nearly done with the bow
    if (game.contents !== 'real') game.untie = Math.max(game.untie, 0.85);
    frog.face(-1);
    frog.look(0);
    frog.setFace('open', 'frown'); // suspicious
    if (fiddle) fiddle.kill();
    fiddle = gsap.to(frog.puppet, { rotation: -0.05, duration: 0.2, repeat: -1, yoyo: true });
  }

  function stopUntying() {
    game.ready = false;
    if (fiddle) fiddle.kill();
    frog.puppet.rotation = 0;
  }

  // the bow loosens while he unties it
  kit.onFrame((dt) => {
    if (!game.ready || game.distraction || state.busy) return;
    game.untie += dt / UNTIE_SECONDS;
    giftBox.rotation = Math.sin(game.untie * 40) * 0.02;
    if (game.untie >= 1) openGift();
  });

  // tapping the gift: he just opens it
  tap(gift, () => {
    if (!game.ready || game.distraction || state.busy) return;
    openGift();
  });

  // ---------- distractions ----------
  function startDistraction(kind) {
    game.distraction = kind;
    stopUntying();
    // the matching decoy wiggles: "use me now!"
    gsap.to(decoys[kind], { rotation: 0.15, duration: 0.15, repeat: -1, yoyo: true });
  }

  function endDistraction() {
    const kind = game.distraction;
    if (!kind) return;
    gsap.killTweensOf(decoys[kind], 'rotation');
    decoys[kind].rotation = 0;
    game.distraction = null;
  }

  // 💡 lights off — he's in the dark and can't see a thing
  tap(tree, () => {
    if (!game.ready || game.distraction || state.busy) return;
    sfx.pop();
    tree.lights.forEach((l) => (l.alpha = 0.2));
    gsap.to(darkness, { alpha: 0.45, duration: 0.3 });
    frog.setFace('shocked', 'scream');
    frog.say('eek!');
    startDistraction('lights');
    gsap.delayedCall(4.5, () => {
      if (game.distraction !== 'lights') return;
      tree.lights.forEach((l) => (l.alpha = 1));
      gsap.to(darkness, { alpha: 0, duration: 0.3 });
      sfx.chime();
      frog.say('phew');
      endDistraction();
      startUntying();
    });
  });

  // 🌬️ window — he goes to close it, back turned
  tap(win, () => {
    if (!game.ready || game.distraction || state.busy) return;
    win.setOpen(true);
    sfx.whoosh();
    snowfall();
    startDistraction('window');
    frog.setFace('shocked', 'frown');
    frog.say('brr');
    const tl = gsap.timeline();
    kit.walk(tl, frog, BY_WINDOW.x, BY_WINDOW.y, { steps: 1 });
    tl.call(() => {
      frog.face(1);
      frog.setFace('angry', 'frown');
    });
    tl.to(frog, { y: BY_WINDOW.y - 120, duration: 0.3, yoyo: true, repeat: 5, ease: 'power1.out' }); // jumping to reach it
    tl.call(() => {
      win.setOpen(false);
      sfx.thud();
    });
    kit.walk(tl, frog, FROG_SPOT.x, FROG_SPOT.y, { steps: 1 });
    tl.call(() => {
      endDistraction();
      startUntying();
    });
  });

  function snowfall() {
    for (let i = 0; i < 14; i++) {
      const flake = add(new Graphics().circle(0, 0, 5 + Math.random() * 4).fill(0xffffff), 30);
      flake.position.set(430 + Math.random() * 260, 150 + Math.random() * 300);
      gsap.to(flake, { x: flake.x - 200 - Math.random() * 200, y: 1000 + Math.random() * 150, alpha: 0, duration: 2 + Math.random(), onComplete: () => flake.destroy() });
    }
  }

  // 🎵 holiday music — he dances with his eyes closed
  tap(boombox, () => {
    if (!game.ready || game.distraction || state.busy) return;
    bounce(boombox.body);
    playMusic('jingle');
    boombox.setVolume(3);
    startDistraction('music');
    frog.face(1);
    frog.setFace('happy', 'smile');
    frog.say('♪');
    const dance = gsap.to(frog.puppet, { rotation: 0.12, duration: 0.22, repeat: -1, yoyo: true });
    gsap.delayedCall(5, () => {
      if (game.distraction !== 'music') return;
      stopMusic();
      boombox.setVolume(0);
      dance.kill();
      frog.puppet.rotation = 0;
      endDistraction();
      startUntying();
    });
  });

  // ---------- swapping in a decoy ----------
  for (const [kind, decoy] of Object.entries(decoys)) {
    makeDraggable(app, decoy, {
      canDrag: () => !state.busy,
      onDrop: () => {
        const home = decoyHome[kind];
        const onGift = Math.hypot(decoy.x - GIFT.x, decoy.y - GIFT.y) < 110;
        if (!onGift || game.distraction !== kind || game.contents !== 'real') {
          // wrong time (or wrong decoy) — back under the tree
          gsap.to(decoy, { x: home.x, y: home.y, duration: 0.4, ease: 'back.out' });
          if (onGift && game.distraction !== kind) shake(gift);
          return;
        }
        // swap! the decoy goes into the gift box
        game.contents = kind;
        sfx.squish();
        gsap.to(decoy.scale, { x: 0, y: 0, duration: 0.25, onComplete: () => (decoy.visible = false) });
        bounce(gift);
      },
    });
  }

  // ---------- opening the gift ----------
  function openGift() {
    state.busy = true;
    stopUntying();
    const kind = game.contents;
    const tl = gsap.timeline();
    tl.to(giftBox, { y: -20, duration: 0.15, yoyo: true, repeat: 1 });
    tl.call(() => sfx.pop());

    if (kind === 'real') {
      // a lovely present — he enjoys it
      tl.call(() => {
        frog.setFace('happy', 'happy');
        frog.say('yay!');
        sfx.chime();
        for (let i = 0; i < 4; i++) {
          const heart = add(drawHeart(), 40);
          heart.position.set(frog.x - 40 + i * 25, frog.y - 180);
          gsap.to(heart, { y: heart.y - 120, alpha: 0, duration: 1.4, delay: i * 0.15, onComplete: () => heart.destroy() });
        }
      });
      tl.to(gift, { alpha: 0, duration: 0.4 });
      tl.to({}, { duration: 1.4 });
      tl.call(newGift);
      return;
    }

    if (kind === 'lights') {
      // 🤡 jack-in-the-box springs in his face
      const jack = add(drawJackFace(), 8);
      jack.position.set(GIFT.x, GIFT.y - 130);
      jack.scale.set(0.2);
      tl.call(() => sfx.boing());
      tl.to(jack.scale, { x: 1.3, y: 1.3, duration: 0.35, ease: 'back.out(3)' });
      tl.to(jack, { rotation: 0.3, duration: 0.15, yoyo: true, repeat: 3 }, '<');
      tl.call(() => {
        frog.setFace('shocked', 'scream');
        frog.say('!!');
      }, null, '<');
      tl.to(frog, { rotation: 0.5, x: '+=40', duration: 0.2 }, '<');
      tl.to(frog, { rotation: 0, x: '-=40', duration: 0.4, delay: 0.6 });
      tl.call(() => jack.destroy());
    } else if (kind === 'window') {
      // ⚫ coal — a puff of soot right in his face
      tl.call(() => {
        sfx.thud();
        for (let i = 0; i < 10; i++) {
          const puff = add(new Graphics().circle(0, 0, 14 + Math.random() * 12).fill(0x333333), 9);
          puff.position.set(GIFT.x, GIFT.y - 130);
          gsap.to(puff, { x: frog.x - 60 + Math.random() * 120, y: frog.y - 120 - Math.random() * 80, alpha: 0, duration: 0.8, onComplete: () => puff.destroy() });
        }
        frog.wear('soot');
        frog.setFace('shocked', 'scream');
        frog.say('*cough*');
      });
    } else if (kind === 'music') {
      // 🧦 ugly socks — he puts them on, grumpily
      tl.call(() => {
        frog.setFace('open', 'frown');
        frog.say('...socks.');
      });
      tl.to({}, { duration: 1.2 });
      tl.call(() => {
        frog.wear('socks');
        sfx.squish();
      });
    }

    tl.to({}, { duration: 0.8 });
    tl.call(() => {
      frog.setFace('angry', 'frown');
      sfx.grumble();
    });
    tl.to(gift, { alpha: 0, duration: 0.4 });
    tl.to({}, { duration: 1 });
    tl.call(() => {
      if (kit.complete(kind)) return kit.win();
      // the decoy appears back under the tree for another go
      const decoy = decoys[kind];
      decoy.visible = true;
      decoy.position.set(decoyHome[kind].x, decoyHome[kind].y);
      gsap.to(decoy.scale, { x: 1.3, y: 1.3, duration: 0.3 });
      newGift();
    });
  }

  // a fresh gift drops in, and he starts again
  function newGift() {
    game.contents = 'real';
    game.untie = 0;
    gift.alpha = 1;
    giftBox.rotation = 0;
    gsap.fromTo(gift, { y: GIFT.y - 600 }, { y: GIFT.y, duration: 0.6, ease: 'bounce.out' });
    gsap.delayedCall(0.6, () => {
      sfx.thud();
      frog.say('hmm?');
      state.busy = false;
      startUntying();
    });
  }

  return scene;
}
