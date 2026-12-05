import { Container, Graphics } from 'pixi.js';
import gsap from 'gsap';
import { Frog } from '../frog.js';
import { sfx, playMusic, stopMusic } from '../audio.js';
import { makeDraggable } from '../drag.js';
import { createWindow } from '../art/room.js';
import { createButton } from '../ui/button.js';
import { createLevelKit, bounce } from './kit.js';
import { art } from '../art/art.js';
import {
  drawBackdrop, drawShelf, drawRadio, drawBird, drawVase, drawFlower, drawBowl,
  drawSoupPuddle, drawTableTop, drawTableLeg,
} from '../art/props.js';

// ============================================================
// LEVEL 2 — Breakfast Hostage
//
// Goal: ruin his soup, 3 different ways.
// Swipe (or tilt the phone) to tilt the table.
//
//  While he's WATCHING:   slow tilt → he holds the bowl and glares
//                         fast tilt → he catches the bowl
//  While he LOOKS AWAY:   the bowl slides off!
//
//  📻 radio  (long distraction)   → bowl flips onto his head
//  🐦 bird   (short distraction)  → soup in his lap
//  🌷 flower (medium distraction) → soup spills on the floor
// ============================================================

const FROG_SIZE = 1.25;
const TABLE_SCALE = 1.3;
const TABLE = { x: 360, y: 890 };
const TABLE_EDGE = 215; // how far the bowl can slide before it falls off
const MAX_TILT = 0.4;
const FAST_TILT = 1.2; // radians per second that counts as "too fast"
const VASE_X = 150; // vase position on the table

export function createLevel2(app, { onWin }) {
  const kit = createLevelKit(app, {
    onWin,
    hints: [
      { key: 'radio', icon: drawRadio() },
      { key: 'bird', icon: drawBird() },
      { key: 'flower', icon: drawFlower() },
    ],
  });
  const { scene, state, add, tap } = kit;

  const game = {
    tilt: 0, // current table angle
    targetTilt: 0, // where the player wants it
    bowlX: 0, // bowl position along the table
    bowlSpeed: 0,
    distraction: null, // 'radio' | 'bird' | 'flower' | null
    holding: false, // he's holding the bowl steady
    flowerInVase: true,
  };

  // ---------- the diner ----------
  add(drawBackdrop({ wall: 0xbfe0d0, stripe: 0xa9d3c0, floor: 0xd9c6a5, floorY: 880, image: 'level2/bg' }), 0);

  const win = add(createWindow(), 1);
  const WIN = { x: 360, y: -70, size: 1.9 }; // huge, running off the top and right edges
  win.position.set(WIN.x, WIN.y);
  win.scale.set(WIN.size);
  const BIRD_SPOT = { x: WIN.x + 120 * WIN.size, y: WIN.y + 262 * WIN.size }; // on the window sill

  const shelf = add(drawShelf(220), 1);
  shelf.position.set(130, 600);
  shelf.scale.set(1.2);
  const radio = add(drawRadio(), 2);
  radio.position.set(130, 600);
  radio.scale.set(1.3);

  const bird = add(drawBird(), 3);
  bird.scale.set(1.3);
  bird.position.set(900, 200);

  const frog = add(new Frog(), 5);
  frog.size = FROG_SIZE;
  frog.scale.set(FROG_SIZE);
  frog.position.set(TABLE.x, 885);
  frog.setFace('open', 'snore');

  const leg = add(drawTableLeg(), 6);
  leg.position.set(TABLE.x, 905);
  leg.scale.set(TABLE_SCALE);

  // The table top tilts; the bowl and vase ride on it
  const table = add(new Container(), 7);
  table.position.set(TABLE.x, TABLE.y);
  table.scale.set(TABLE_SCALE);
  table.addChild(drawTableTop());
  const vase = drawVase();
  vase.position.set(VASE_X, -16);
  table.addChild(vase);
  let bowl = newBowl();

  // the flower stands just behind the table top, so its stem disappears into the vase
  const FLOWER_Z = { inVase: 6.5, held: 8 };
  const flower = add(drawFlower(), FLOWER_Z.inVase);
  flower.scale.set(TABLE_SCALE);
  const puddle = add(drawSoupPuddle(), 4);
  puddle.position.set(TABLE.x + 200, 1160);
  puddle.scale.set(1.3);
  puddle.visible = false;

  function newBowl() {
    const b = drawBowl();
    b.position.set(0, -16);
    table.addChild(b);
    game.bowlX = 0;
    game.bowlSpeed = 0;
    const size = b.scale.x; // your drawing may be shown smaller than 1
    gsap.fromTo(b.scale, { x: 0, y: 0 }, { x: size, y: size, duration: 0.4, ease: 'back.out(2)' });
    return b;
  }

  // Where the top of the vase is right now (it moves when the table tilts)
  function vaseTop() {
    // (a little below the rim, so the stem sits inside the vase)
    return scene.toLocal(table.toGlobal({ x: VASE_X, y: art['shared/vase'] ? -62 : -50 }));
  }

  // ---------- tilting the table (swipe) ----------
  const swipeZone = add(new Graphics().rect(0, 870, 720, 410).fill({ color: 0xffffff, alpha: 0.001 }), 9);
  let swipe = null;
  swipeZone.eventMode = 'static';
  swipeZone.on('pointerdown', (e) => {
    if (state.busy) return;
    swipe = { startX: scene.toLocal(e.global).x, startTilt: game.targetTilt };
  });
  const onMove = (e) => {
    if (!swipe) return;
    const x = scene.toLocal(e.global).x;
    game.targetTilt = clamp(swipe.startTilt + (x - swipe.startX) * 0.0035, -MAX_TILT, MAX_TILT);
  };
  const onUp = () => {
    swipe = null;
    if (!usingPhoneTilt) game.targetTilt = 0; // table settles back
  };
  app.stage.on('globalpointermove', onMove);
  app.stage.on('pointerup', onUp);
  app.stage.on('pointerupoutside', onUp);
  kit.onCleanup(() => {
    app.stage.off('globalpointermove', onMove);
    app.stage.off('pointerup', onUp);
    app.stage.off('pointerupoutside', onUp);
  });

  // ---------- tilting the table (phone tilt, optional) ----------
  let usingPhoneTilt = false;
  const onOrientation = (e) => {
    if (!swipe) game.targetTilt = clamp((e.gamma || 0) * 0.015, -MAX_TILT, MAX_TILT);
  };
  const tiltButton = add(
    createButton('tilt phone', {
      width: 200, height: 54, fontSize: 28, color: 0x9cc7e8,
      onTap: async () => {
        try {
          // iPhones ask for permission first
          if (typeof DeviceOrientationEvent !== 'undefined' && DeviceOrientationEvent.requestPermission) {
            const answer = await DeviceOrientationEvent.requestPermission();
            if (answer !== 'granted') return;
          }
          window.addEventListener('deviceorientation', onOrientation);
          usingPhoneTilt = true;
          tiltButton.visible = false;
        } catch {
          // not available → swiping still works
        }
      },
    }),
    20,
  );
  tiltButton.position.set(360, 1215);
  kit.onCleanup(() => window.removeEventListener('deviceorientation', onOrientation));

  // ---------- every frame ----------
  kit.onFrame((dt) => {
    const before = game.tilt;
    game.tilt += (game.targetTilt - game.tilt) * Math.min(1, dt * 10);
    const tiltSpeed = Math.abs(game.tilt - before) / dt;
    table.rotation = game.tilt;

    if (game.flowerInVase && !flowerDrag) {
      const top = vaseTop();
      flower.position.set(top.x, top.y);
      flower.rotation = game.tilt;
    }

    if (state.busy || !bowl) return;

    if (!game.distraction) {
      // He's watching you...
      if (tiltSpeed > FAST_TILT && Math.abs(game.tilt) > 0.08) catchBowl();
      else if (Math.abs(game.tilt) > 0.06) holdBowl(true);
      else holdBowl(false);
    } else {
      // He's looking away: physics!
      game.bowlSpeed += Math.sin(game.tilt) * 1400 * dt;
      game.bowlSpeed *= 0.985;
      game.bowlX += game.bowlSpeed * dt;
      bowl.x = game.bowlX;
      if (Math.abs(game.bowlX) > TABLE_EDGE) bowlFallsOff(Math.sign(game.bowlX));
    }
  });

  // ---------- he's watching: wrong moves ----------

  function holdBowl(on) {
    if (on === game.holding) return;
    game.holding = on;
    if (on) {
      frog.setFace('angry', 'frown');
      frog.say('hmph');
    } else {
      frog.setFace('open', 'snore');
    }
  }

  function catchBowl() {
    state.busy = true;
    swipe = null;
    game.targetTilt = 0;
    sfx.pop();
    frog.setFace('shocked', 'frown');
    frog.say('!');
    const tl = gsap.timeline({
      onComplete: () => {
        frog.setFace('open', 'snore');
        game.holding = false;
        state.busy = false;
      },
    });
    tl.to(frog, { y: 860, duration: 0.1 });
    tl.to(game, { bowlX: 0, duration: 0.15, onUpdate: () => (bowl.x = game.bowlX) }, '<');
    tl.call(() => frog.setFace('angry', 'frown'));
    tl.to(frog, { y: 885, duration: 0.2 });
    tl.to({}, { duration: 1 }); // glare
  }

  // ---------- distractions ----------

  function startDistraction(kind, seconds, lookDirection, onEnd) {
    game.distraction = kind;
    game.holding = false;
    frog.look(lookDirection);
    distractionTimer = gsap.delayedCall(seconds, () => endDistraction(onEnd));
  }
  let distractionTimer = null;

  function endDistraction(onEnd) {
    if (distractionTimer) distractionTimer.kill();
    distractionTimer = null;
    const kind = game.distraction;
    game.distraction = null;
    frog.look(0);
    gsap.killTweensOf(frog.puppet, 'rotation');
    frog.puppet.rotation = 0;
    if (onEnd) onEnd(kind);
    if (!state.busy && bowl) {
      // he notices the bowl moved and pushes it back
      frog.setFace('open', 'snore');
      gsap.to(game, { bowlX: 0, bowlSpeed: 0, duration: 0.4, onUpdate: () => bowl && (bowl.x = game.bowlX) });
    }
  }

  // 📻 radio
  tap(radio, () => {
    if (state.busy || game.distraction) return;
    bounce(radio);
    playMusic('pop');
    frog.setFace('happy', 'smile');
    frog.say('♪');
    gsap.to(frog.puppet, { rotation: 0.08, duration: 0.24, repeat: -1, yoyo: true }); // head bob
    const dance = gsap.to(radio, { rotation: 0.05, duration: 0.24, repeat: -1, yoyo: true });
    startDistraction('radio', 4.5, -1, () => {
      stopMusic();
      dance.kill();
      radio.rotation = 0;
    });
  });

  // 🐦 bird
  tap(win, () => {
    if (state.busy || game.distraction) return;
    sfx.thud();
    gsap.fromTo(bird, { x: 820, y: 280 }, { x: BIRD_SPOT.x, y: BIRD_SPOT.y - 20, duration: 0.5, ease: 'power2.out', onComplete: () => sfx.chirp() });
    frog.setFace('open', 'smile');
    frog.say('aww');
    startDistraction('bird', 2.2, 1, () => {
      sfx.chirp();
      gsap.to(bird, { x: 900, y: 200, duration: 0.6, ease: 'power2.in' });
    });
  });

  // 🌷 flower: pull it out of the vase, he puts it back
  let flowerDrag = false;
  makeDraggable(app, flower, {
    canDrag: () => !state.busy && !game.distraction && game.flowerInVase,
    onMove: () => {
      flowerDrag = true;
      flower.zIndex = FLOWER_Z.held; // in front of everything while you hold it
    },
    onDrop: () => {
      flowerDrag = false;
      if (state.busy || game.distraction) return;
      const top = vaseTop();
      if (Math.hypot(flower.x - top.x, flower.y - top.y) < 70) {
        flower.zIndex = FLOWER_Z.inVase; // not pulled far enough, it drops back in
        return;
      }
      game.flowerInVase = false;
      frog.setFace('angry', 'frown');
      frog.say('hey!');
      // he carefully puts it back (takes a while)
      gsap.to(flower, { x: () => vaseTop().x, y: () => vaseTop().y, rotation: 0, duration: 3, ease: 'sine.inOut', delay: 0.3 });
      startDistraction('flower', 3.3, Math.sign(flower.x - frog.x) || 1, () => {
        game.flowerInVase = true;
        flower.zIndex = FLOWER_Z.inVase;
      });
    },
  });

  // ---------- the bowl falls! ----------

  function bowlFallsOff(direction) {
    state.busy = true;
    const kind = game.distraction;
    endDistraction(null);
    // the distraction's own clean-up (music etc.)
    stopMusic();
    gsap.killTweensOf(radio);
    radio.rotation = 0;
    if (kind === 'bird') gsap.to(bird, { x: 900, y: 200, duration: 0.6, delay: 0.3 });
    if (kind === 'flower') {
      game.flowerInVase = true;
      flower.zIndex = FLOWER_Z.inVase;
    }

    // move the bowl from the table into the scene so it can fly around
    const start = scene.toLocal(bowl.getGlobalPosition());
    bowl.destroy();
    bowl = null;
    const flying = add(drawBowl(), 12);
    flying.scale.set(flying.scale.x * TABLE_SCALE);
    flying.position.set(start.x, start.y);

    const head = frog.hatSpot();
    const tl = gsap.timeline({ onComplete: () => afterSpill(kind, flying) });

    if (kind === 'radio') {
      // flips up and lands on his head like a hat
      tl.to(flying, { x: head.x, duration: 0.6, ease: 'none' });
      tl.to(flying, { y: head.y - 200, rotation: Math.PI * 2 + Math.PI, duration: 0.3, ease: 'power2.out' }, '<');
      tl.to(flying, { y: head.y, duration: 0.3, ease: 'power2.in' }, '>');
      tl.call(() => {
        flying.visible = false;
        frog.wear('bowl');
        frog.setFace('shocked', 'scream');
        sfx.squish();
      });
    } else if (kind === 'bird') {
      // tips right into his lap
      tl.to(flying, { x: frog.x + 30, y: frog.y - 60, rotation: direction * 2.5, duration: 0.35, ease: 'power2.in' });
      tl.call(() => {
        frog.wear('soupLap');
        frog.setFace('shocked', 'scream');
        sfx.splash();
      });
      tl.to(flying, { x: frog.x + 160 * direction, y: 1170, rotation: direction * 3.2, duration: 0.4, ease: 'power2.in' });
    } else {
      // slides off and spills on the floor
      tl.to(flying, { x: start.x + 80 * direction, y: 1160, rotation: direction * 2.6, duration: 0.5, ease: 'power2.in' });
      tl.call(() => {
        puddle.position.set(start.x + 80 * direction, 1170);
        puddle.visible = true;
        gsap.fromTo(puddle.scale, { x: 0.2, y: 0.2 }, { x: 1, y: 1, duration: 0.3, ease: 'back.out(2)' });
        frog.setFace('shocked', 'scream');
        sfx.splash();
      });
    }
  }

  function afterSpill(kind, flyingBowl) {
    game.targetTilt = 0;
    swipe = null;
    const tl = gsap.timeline();
    tl.to({}, { duration: 0.6 });
    tl.call(() => {
      frog.setFace('angry', 'frown');
      sfx.grumble();
    });
    tl.to({}, { duration: 1 });
    tl.call(() => {
      if (kit.complete(kind)) {
        kit.win();
        return;
      }
      // grumpily clean up and serve a new bowl
      frog.say('hmph');
      frog.wear('bowl', false);
      frog.wear('soupLap', false);
      gsap.to([flyingBowl, puddle], { alpha: 0, duration: 0.5, onComplete: () => {
        flyingBowl.destroy();
        puddle.visible = false;
        puddle.alpha = 1;
      } });
      bowl = newBowl();
      frog.setFace('open', 'snore');
      game.holding = false;
      state.busy = false;
    });
  }

  return scene;
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}
