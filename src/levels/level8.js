import { Container, Graphics, Text } from 'pixi.js';
import gsap from 'gsap';
import { Frog } from '../frog.js';
import { sfx, playMusic, stopMusic } from '../audio.js';
import { makeDraggable } from '../drag.js';
import { createLevelKit, bounce, shake } from './kit.js';
import { FONT, COLORS } from '../config.js';
import { art } from '../art/art.js';
import {
  drawBackdrop, drawShelf, drawRadio, drawTub, drawBubbles, drawFaucet, drawDucky, drawShowerCapProp,
  drawSnowflake, drawMusicNoteSmall, drawCurtain,
} from '../art/props.js';

// ============================================================
// LEVEL 8 — The Bubble Bath Ambush
//
// Goal: ruin his spa day, 3 ways.
// His eyes are shut, so he only notices things BY SOUND.
// While his radio plays, he doesn't notice you at all.
//
//  🚿 take his shower cap   (while the radio is on)
//  ❄️ turn on the cold tap  (while the radio is on) → same freezing look as Level 1
//  📻 turn off the radio    (LAST) → he opens his eyes and sees everything
//
//  The catch: when the radio goes off, he reaches out and turns it back on...
//  ...unless you've pulled the shower curtain closed around him first!
//
//  Wrong moves: popping bubbles (just pops a few),
//               taking his rubber ducky (he grabs it right back, angry).
// ============================================================

const FROG_SIZE = 1.1;
const FROG_POS = { x: 430, y: 905 }; // sitting in the foam, in front of the bunched-up curtain
const TUB = { x: 387, y: 1041 }; // the raised end (with the taps) on the left, running off the right
const TUB_SIZE = 1.35;
const DUCKY_HOME = { x: 210, y: 832 }; // floating in the foam
const RADIO_SPOT = { x: 170, y: 505 }; // on the little shelf
// The curtain: your drawing is the open (bunched-up) curtain = 1.
// Closing pulls it out to the left over the tub (but not over the radio).
const CURTAIN_OPEN = 1;
const CURTAIN_CLOSED = 1.56;

export function createLevel8(app, { onWin }) {
  const kit = createLevelKit(app, {
    onWin,
    hints: [
      { key: 'cap', icon: drawShowerCapProp() },
      { key: 'cold', icon: drawSnowflake() },
      { key: 'radio', icon: drawRadio() },
    ],
  });
  const { scene, state, add, tap } = kit;

  const game = {
    radioOn: true,
    capOn: true,
    curtainClosed: false,
  };

  // ---------- the bathroom ----------
  add(drawBackdrop({ wall: 0xcfe6ee, stripe: 0xb9d7e2, floor: 0xe9e2d6, floorY: 1000, tiles: true, image: 'level8/bg' }), 0);

  const shelf = add(drawShelf(260), 1);
  shelf.position.set(RADIO_SPOT.x, RADIO_SPOT.y);
  shelf.scale.set(0.92);
  const radio = add(drawRadio(), 2);
  radio.position.set(RADIO_SPOT.x, RADIO_SPOT.y);
  radio.scale.set(1.27);

  const frog = add(new Frog(), 4);
  frog.size = FROG_SIZE;
  frog.scale.set(FROG_SIZE);
  frog.position.set(FROG_POS.x, FROG_POS.y);
  frog.setFace('happy', 'smile'); // eyes squinted shut, pure bliss

  // shower curtain, hanging from off the top, bunched up on the right
  const curtain = add(drawCurtain(), 9); // in front of the tub
  curtain.position.set(curtain.isArt ? 840 : 790, -20);
  curtain.amount = curtain.isArt ? CURTAIN_OPEN : 0.3;
  if (!curtain.isArt) curtain.scale.y = 1.45; // the placeholder is shorter than your drawing

  const tub = add(drawTub(), 5);
  tub.position.set(TUB.x, TUB.y);
  tub.scale.set(TUB_SIZE);

  // the tap is at the LEFT end, pouring into the tub.
  // The spout rises from behind the tub's rim; the two taps and the water are in front.
  const faucet = add(drawFaucet(), 4.5);
  faucet.position.set(95, 845);
  const taps = add(new Container(), 6);
  taps.position.copyFrom(faucet.position);
  if (art['level8/faucet']) {
    faucet.coldHandle.position.set(-43, -8); // on the front of the rim
    faucet.hot.position.set(36 + 36, -34 + 100); // just right of the spout (minus the drawing's own offset)
  }
  taps.addChild(faucet.hot, faucet.coldHandle, faucet.stream);

  // his beloved rubber ducky, bobbing in the bath
  const ducky = add(drawDucky(), 4.6); // in the tub, so the foam hides its bottom
  ducky.position.set(DUCKY_HOME.x, DUCKY_HOME.y);
  const bob = () => {
    ducky.zIndex = 4.6; // back in the foam
    return gsap.fromTo(ducky, { y: DUCKY_HOME.y }, { y: DUCKY_HOME.y - 8, duration: 0.9, repeat: -1, yoyo: true, ease: 'sine.inOut' });
  };
  bob();

  const bubbles = add(drawBubbles(), 7);
  bubbles.position.set(TUB.x - 30, TUB.y - 15);
  bubbles.scale.set(1.1);

  // the shower cap sits on his head as a separate piece so you can grab it
  const cap = add(drawShowerCapProp(), 8);
  cap.scale.set(FROG_SIZE);
  let capDragging = false;

  kit.onFrame(() => {
    if (game.capOn && !capDragging) {
      const spot = frog.hatSpot();
      cap.position.set(spot.x, spot.y + 12);
    }
    cap.visible = !(game.capOn && game.curtainClosed); // hidden behind the curtain
  });

  // relaxing music + floating notes
  playMusic('chill');
  kit.every(1.2, () => {
    if (!game.radioOn) return;
    const note = add(drawMusicNoteSmall(), 3);
    note.scale.set(0.8);
    note.position.set(RADIO_SPOT.x + 50, RADIO_SPOT.y - 140);
    gsap.to(note, { x: RADIO_SPOT.x + 130, y: RADIO_SPOT.y - 240, alpha: 0, duration: 1.8, onComplete: () => note.destroy() });
  });

  // He can talk from behind the curtain too
  function shout(text) {
    if (!game.curtainClosed) return frog.say(text);
    const word = add(new Text({ text, style: { fontFamily: FONT, fontSize: 52, fill: 0xffffff, stroke: { color: COLORS.outline, width: 8 } } }), 30);
    word.anchor.set(0.5);
    word.position.set(FROG_POS.x, FROG_POS.y - 380);
    gsap.fromTo(word.scale, { x: 0, y: 0 }, { x: 1, y: 1, duration: 0.3, ease: 'back.out(3)' });
    gsap.to(word, { y: word.y - 50, alpha: 0, delay: 1.2, duration: 0.4, onComplete: () => word.destroy() });
  }

  // ---------- the shower curtain ----------
  tap(curtain, () => {
    if (state.busy) return;
    game.curtainClosed ? openCurtain() : closeCurtain();
  });

  function closeCurtain() {
    game.curtainClosed = true;
    sfx.whoosh();
    gsap.to(curtain, { amount: CURTAIN_CLOSED, duration: 0.5, ease: 'power2.out' });
    if (radioTimer) radioTimer.kill(); // he can't get out to the radio now
  }

  function openCurtain() {
    game.curtainClosed = false;
    sfx.whoosh();
    gsap.to(curtain, { amount: CURTAIN_OPEN, duration: 0.5, ease: 'power2.out' });
    // if his music is off, now he can reach it again
    if (!game.radioOn) radioBackOn(1.2);
  }

  // ---------- wrong moves ----------
  tap(bubbles, (e) => {
    const p = bubbles.toLocal(e.global);
    bubbles.children
      .filter((b) => b.visible && Math.hypot(b.x - p.x, b.y - p.y) < 90)
      .slice(0, 2)
      .forEach((b) => {
        sfx.pop();
        b.visible = false;
        gsap.delayedCall(3, () => (b.visible = true));
      });
  });

  // taking his ducky: he grabs it right back (angry, not shocked)
  makeDraggable(app, ducky, {
    canDrag: () => !state.busy && !game.curtainClosed,
    onMove: () => {
      gsap.killTweensOf(ducky);
      ducky.zIndex = 8; // lifted out of the bath, in front of everything
    },
    onDrop: () => {
      if (Math.hypot(ducky.x - DUCKY_HOME.x, ducky.y - DUCKY_HOME.y) < 60) return bob();
      state.busy = true;
      sfx.grumble();
      frog.setFace('angry', 'frown');
      frog.say('MINE');
      const tl = gsap.timeline();
      tl.to(frog, { x: (FROG_POS.x + ducky.x) / 2, rotation: Math.sign(ducky.x - FROG_POS.x) * 0.3, duration: 0.2 }); // lunges for it
      tl.to(ducky, { x: DUCKY_HOME.x, y: DUCKY_HOME.y, rotation: 0, duration: 0.35, ease: 'back.out(2)' });
      tl.call(() => sfx.squish());
      tl.to(frog, { x: FROG_POS.x, rotation: 0, duration: 0.3 });
      tl.to({}, { duration: 0.6 });
      tl.call(() => {
        bob();
        relaxedFace();
        state.busy = false;
      });
    },
  });

  function relaxedFace() {
    if (game.radioOn) frog.setFace('happy', frog.cold ? 'frown' : 'smile');
    else frog.setFace('open', 'frown');
  }

  // ---------- 🚿 the shower cap ----------
  tap(cap, () => {
    if (game.capOn && !game.radioOn) {
      sfx.grumble();
      frog.say('hey!'); // he's alert: holds on to it
    }
  });
  makeDraggable(app, cap, {
    canDrag: () => game.capOn && game.radioOn && !game.curtainClosed && !state.busy,
    onMove: () => (capDragging = true),
    onDrop: () => {
      capDragging = false;
      const nearHead = Math.hypot(cap.x - frog.hatSpot().x, cap.y - frog.hatSpot().y) < 110;
      if (nearHead || !game.capOn) return;
      game.capOn = false;
      cap.zIndex = 3;
      gsap.to(cap, { y: 1250, rotation: 0.4, duration: 0.5, ease: 'power2.in' });
      // his head gets all bubbly — but he doesn't notice
      for (let i = 0; i < 5; i++) {
        const b = new Graphics().circle(0, 0, 14 + Math.random() * 10).fill({ color: 0xffffff, alpha: 0.9 }).stroke({ width: 2, color: 0xb9dcff });
        b.position.set(-80 + i * 40, -215 - Math.random() * 20);
        frog.puppet.addChild(b);
      }
      sfx.squish();
      frog.say('♪~');
      kit.complete('cap');
    },
  });

  // ---------- ❄️ the cold tap ----------
  tap(faucet.coldHandle, () => {
    if (state.busy || kit.isDone('cold') || game.curtainClosed) return;
    sfx.screw();
    if (!game.radioOn) {
      // he hears it and turns it right back
      frog.say('hey!');
      gsap.fromTo(faucet.coldHandle, { rotation: 1.5 }, { rotation: 0, duration: 0.4 });
      return;
    }
    state.busy = true;
    const tl = gsap.timeline();
    tl.to(faucet.coldHandle, { rotation: 1.5, duration: 0.3 });
    tl.call(() => {
      faucet.stream.visible = true;
      sfx.splash();
    });
    tl.to({}, { duration: 1.2 });
    tl.call(() => {
      frog.setCold(true); // the same freezing look as Level 1
      frog.setFace('happy', 'frown');
      sfx.brr();
    });
    tl.to({}, { duration: 1 });
    tl.call(() => (faucet.stream.visible = false));
    tl.to(faucet.coldHandle, { rotation: 0, duration: 0.3 });
    tl.call(() => {
      kit.complete('cold');
      state.busy = false;
    });
  });

  // ---------- 📻 the radio ----------
  tap(radio, () => {
    if (state.busy || !game.radioOn) return;
    bounce(radio);
    game.radioOn = false;
    stopMusic();
    sfx.pop();
    frog.setFace('open', 'frown');
    shout('?');

    if (game.curtainClosed) {
      // he tries to reach the radio, but the curtain is in the way!
      gsap.delayedCall(0.8, () => {
        shake(curtain, 14);
        shout('hey?!');
        if (kit.isDone('cap') && kit.isDone('cold')) gsap.delayedCall(1, finale);
      });
      return;
    }
    radioBackOn(2.5);
  });

  let radioTimer = null;
  function radioBackOn(seconds) {
    if (radioTimer) radioTimer.kill();
    radioTimer = gsap.delayedCall(seconds, () => {
      if (state.finished || game.radioOn || game.curtainClosed) return;
      // he jumps out to the radio, turns it back on, and jumps back in
      state.busy = true;
      frog.say('hmph');
      frog.face(-1);
      const tl = gsap.timeline();
      tl.call(() => (frog.zIndex = 10)); // out of the tub, in front of everything
      tl.to(frog, { x: RADIO_SPOT.x + 90, duration: 0.45, ease: 'none' });
      tl.to(frog, { y: RADIO_SPOT.y + 120, duration: 0.45, ease: 'power2.out' }, '<');
      tl.call(() => {
        game.radioOn = true;
        playMusic('chill');
        bounce(radio);
      });
      tl.to(frog, { x: FROG_POS.x, duration: 0.5, ease: 'none' });
      tl.to(frog, { y: FROG_POS.y, duration: 0.5, ease: 'power2.in' }, '<');
      tl.call(() => {
        frog.zIndex = 4;
        frog.face(1);
        sfx.splash();
        relaxedFace();
        state.busy = false;
      });
    });
  }

  // ---------- he yanks the curtain open and sees everything ----------
  function finale() {
    state.busy = true;
    kit.complete('radio');
    const tl = gsap.timeline();
    tl.call(() => {
      game.curtainClosed = false;
      sfx.whoosh();
    });
    tl.to(curtain, { amount: CURTAIN_OPEN, duration: 0.3, ease: 'power3.out' });
    tl.call(() => {
      frog.setFace('shocked', 'scream');
      frog.say('!!');
    });
    tl.to(frog, { y: FROG_POS.y - 60, duration: 0.2, yoyo: true, repeat: 1 });
    tl.call(() => {
      frog.setFace('angry', 'frown');
      sfx.grumble();
    });
    tl.to({}, { duration: 1.2 });
    tl.call(() => kit.win());
  }

  return scene;
}
