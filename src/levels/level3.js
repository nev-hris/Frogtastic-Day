import { Container, Graphics, Rectangle } from 'pixi.js';
import gsap from 'gsap';
import { Frog } from '../frog.js';
import { sfx } from '../audio.js';
import { makeDraggable } from '../drag.js';
import { createLevelKit, shake, bounce } from './kit.js';
import { makeDrop } from '../art/art.js';
import {
  drawBackdrop, drawUmbrellaTop, drawUmbrellaHandle, drawRainCloud, drawPuddle, drawScrewIcon,
} from '../art/props.js';

// ============================================================
// LEVEL 3 — The Umbrella Trap
//
// Goal: get him completely soaked, 3 different ways.
//
//  🔩 tap the umbrella handle 5× → it unscrews, the top drops
//     next to the puddle and he goes over to fix it
//  ☁️ drag the rain cloud under his umbrella → rain from below
//  💧 tap the puddle WHILE he's fixing the umbrella next to it → SPLASH
//
//  Wrong move: grabbing the umbrella — he pulls it right back.
// ============================================================

const FROG_SIZE = 1.1;
const UMBRELLA_SIZE = 1.3;
const HAND = { x: 90, y: -340 }; // where the umbrella sits, compared to his feet
const HOME = { x: 250, y: 1120 };
const FIX_SPOT = { x: 420, y: 1130 };
const PUDDLE = { x: 580, y: 1175 };
const CLOUD_HOME = { x: 600, y: 330 }; // the one cloud you can drag: far up on the right, among the others
const TAPS_TO_UNSCREW = 5;

export function createLevel3(app, { onWin }) {
  const kit = createLevelKit(app, {
    onWin,
    hints: [
      { key: 'handle', icon: drawScrewIcon() },
      { key: 'cloud', icon: drawRainCloud() },
      { key: 'puddle', icon: drawPuddle() },
    ],
  });
  const { scene, state, add, tap } = kit;

  const game = {
    screwTaps: 0,
    canopyOn: true,
    fixing: false, // he's standing next to the puddle, fixing the umbrella
  };

  // ---------- outside in the rain ----------
  add(drawBackdrop({ wall: 0x9fb0c4, stripe: 0x93a5ba, floor: 0x7ea86b, floorY: 960, image: 'level3/bg' }), 0);

  // background clouds drifting by (just decoration)
  // each one is flipped left/right at random, so they don't all look the same
  [[90, 290, 1], [330, 250, 1.3], [250, 420, 0.8], [470, 440, 0.9]].forEach(([x, y, size], i) => {
    const c = add(drawRainCloud(), 1);
    c.eventMode = 'none';
    c.position.set(x, y);
    const flip = Math.random() < 0.5 ? -1 : 1;
    c.scale.set(size * flip, size);
    c.alpha = 0.85;
    gsap.to(c, { x: x + 30, duration: 4 + i, repeat: -1, yoyo: true, ease: 'sine.inOut' });
  });

  const puddle = add(drawPuddle(), 2);
  puddle.position.set(PUDDLE.x, PUDDLE.y);
  puddle.scale.set(1.3);

  const frog = add(new Frog(), 5);
  frog.size = FROG_SIZE;
  frog.scale.set(FROG_SIZE);
  frog.position.set(HOME.x, HOME.y);
  frog.setFace('happy', 'smile'); // proud of his umbrella

  // umbrella = canopy on top of a handle; it follows his hand
  const umbrella = add(new Container(), 6);
  umbrella.scale.set(UMBRELLA_SIZE);
  const handle = drawUmbrellaHandle();
  const handleHit = new Container();
  handleHit.hitArea = new Rectangle(-40, 90, 80, 130);
  umbrella.addChild(handle, handleHit);
  const canopy = drawUmbrellaTop();
  umbrella.addChild(canopy);

  const cloud = add(drawRainCloud(), 9);
  cloud.position.set(CLOUD_HOME.x, CLOUD_HOME.y);
  cloud.scale.set(1.1);
  // the draggable cloud bobs gently so it stands out
  function bobCloud() {
    gsap.fromTo(cloud, { y: CLOUD_HOME.y }, { y: CLOUD_HOME.y - 12, duration: 1.5, repeat: -1, yoyo: true, ease: 'sine.inOut' });
  }
  bobCloud();

  // falling rain (one Graphics redrawn each frame)
  const rain = add(new Graphics(), 8);
  rain.eventMode = 'none'; // decoration only: never catch taps
  const drops = [];

  kit.onFrame((dt) => {
    // umbrella stays in his hand
    umbrella.position.set(frog.x + HAND.x, frog.y + HAND.y);

    // spawn and move rain
    for (let i = 0; i < 3; i++) drops.push({ x: Math.random() * 760 - 20, y: 200 + Math.random() * 40 });
    rain.clear();
    for (let i = drops.length - 1; i >= 0; i--) {
      const d = drops[i];
      d.y += 950 * dt;
      d.x -= 60 * dt;
      const underCanopy = game.canopyOn && Math.abs(d.x - umbrella.x) < 150 * UMBRELLA_SIZE && d.y > umbrella.y - 70 * UMBRELLA_SIZE;
      if (underCanopy || d.y > 1240) {
        drops.splice(i, 1);
        continue;
      }
      rain.moveTo(d.x, d.y).lineTo(d.x - 4, d.y + 20);
    }
    rain.stroke({ width: 3, color: 0x5d86ad, alpha: 0.7 });
  });

  // ---------- wrong move: grab the umbrella ----------
  tap(canopy, () => {
    if (state.busy || !game.canopyOn) return;
    sfx.grumble();
    frog.setFace('angry', 'frown');
    frog.say('mine!');
    shake(umbrella, 14);
    gsap.delayedCall(1, () => !state.busy && frog.setFace('happy', 'smile'));
  });

  // ---------- 🔩 unscrew the handle ----------
  tap(handleHit, () => {
    if (state.busy || !game.canopyOn) return;
    game.screwTaps++;
    sfx.screw();
    gsap.fromTo(handle, { rotation: 0.15 }, { rotation: 0, duration: 0.3, ease: 'elastic.out' });
    canopy.y = -game.screwTaps * 3; // wobbles loose
    if (game.screwTaps >= TAPS_TO_UNSCREW) canopyFallsOff();
  });

  function canopyFallsOff() {
    state.busy = true;
    game.canopyOn = false;
    game.screwTaps = 0;

    // move the canopy out of the umbrella so it can fall
    const start = scene.toLocal(canopy.getGlobalPosition());
    umbrella.removeChild(canopy);
    canopy.position.set(start.x, start.y);
    canopy.scale.set(UMBRELLA_SIZE);
    canopy.zIndex = 4;
    scene.addChild(canopy);

    const tl = gsap.timeline();
    tl.to(canopy, { x: FIX_SPOT.x - 130, y: 1190, rotation: 2.6, duration: 0.7, ease: 'power2.in' }); // lands away from the puddle
    tl.call(() => {
      sfx.thud();
      frog.setFace('shocked', 'scream');
      frog.say('!');
      frog.setWet(true);
    }, null, '<0.2');
    tl.to({}, { duration: 0.8 });
    tl.call(() => frog.setFace('angry', 'frown'));
    kit.walk(tl, frog, FIX_SPOT.x, FIX_SPOT.y, { steps: 2 });
    tl.call(() => {
      kit.complete('handle');
      startFixing();
    });
  }

  // He kneels by the puddle and fixes the umbrella for a few seconds
  function startFixing() {
    game.fixing = true;
    state.busy = false;
    frog.say('grr');
    const fiddle = gsap.to(frog.puppet, { rotation: 0.06, duration: 0.15, repeat: -1, yoyo: true });
    const tl = gsap.timeline({ delay: 5 });
    game.fixTimeline = tl;
    game.fiddle = fiddle;
    tl.call(() => {
      if (state.finished) return;
      game.fixing = false;
      state.busy = true;
      fiddle.kill();
      frog.puppet.rotation = 0;
    });
    // screws the top back on and walks home
    tl.to(canopy, { x: () => frog.x + HAND.x, y: () => frog.y + HAND.y, rotation: 0, duration: 0.4 });
    tl.call(() => {
      if (state.finished) return;
      scene.removeChild(canopy);
      canopy.position.set(0, 0);
      canopy.scale.set(1);
      umbrella.addChild(canopy);
      game.canopyOn = true;
      sfx.screw();
    });
    kit.walk(tl, frog, HOME.x, HOME.y, { steps: 2 });
    tl.call(() => {
      if (state.finished) return;
      frog.setFace('happy', 'smile');
      state.busy = false;
    });
  }

  // ---------- 💧 splash the puddle ----------
  tap(puddle, () => {
    if (state.finished) return;
    bounce(puddle);
    sfx.splash();
    splashDrops(PUDDLE.x, PUDDLE.y, game.fixing ? 1 : 0.4);
    if (!game.fixing) return; // he's too far away to get splashed
    frog.setWet(true);
    frog.setFace('shocked', 'scream');
    frog.say('!!');
    gsap.delayedCall(0.8, () => frog.setFace('angry', 'frown'));
    if (kit.complete('puddle')) finale();
  });

  function splashDrops(x, y, power) {
    for (let i = 0; i < 10; i++) {
      const drop = add(makeDrop(0.8), 10);
      drop.position.set(x, y);
      gsap.to(drop, { x: x - 220 * power + Math.random() * 120, duration: 0.6, ease: 'none' });
      gsap.to(drop, { y: y - (160 + Math.random() * 160) * power, duration: 0.3, ease: 'power2.out' });
      gsap.to(drop, { y: y + 10, alpha: 0, duration: 0.3, delay: 0.3, ease: 'power2.in', onComplete: () => drop.destroy() });
    }
  }

  // ---------- ☁️ rain cloud under the umbrella ----------
  makeDraggable(app, cloud, {
    canDrag: () => !state.busy,
    onMove: () => gsap.killTweensOf(cloud), // stop bobbing while you hold it
    onDrop: () => {
      if (state.busy) return;
      const underUmbrella = Math.abs(cloud.x - frog.x) < 180 && cloud.y > 780 && cloud.y < 1160;
      if (!underUmbrella) {
        gsap.killTweensOf(cloud);
        gsap.to(cloud, { x: CLOUD_HOME.x, y: CLOUD_HOME.y, duration: 0.8, ease: 'sine.inOut', onComplete: bobCloud });
        return;
      }
      cloudSoaksHim();
    },
  });

  function cloudSoaksHim() {
    state.busy = true;
    const tl = gsap.timeline();
    gsap.killTweensOf(cloud);
    tl.to(cloud, { x: frog.x, y: frog.y - 215, duration: 0.3 });
    tl.to(cloud.scale, { x: 0.7, y: 0.7, duration: 0.3 }, '<');
    tl.call(() => {
      sfx.splash();
      frog.setWet(true);
      frog.setFace('shocked', 'scream');
      frog.say('?!');
    });
    // a little shower right on his head
    for (let i = 0; i < 6; i++) {
      tl.call(() => {
        const d = add(makeDrop(), 10);
        d.position.set(frog.x - 50 + Math.random() * 100, frog.y - 180);
        gsap.to(d, { y: frog.y - 30, alpha: 0, duration: 0.4, onComplete: () => d.destroy() });
      });
      tl.to({}, { duration: 0.2 });
    }
    tl.call(() => frog.setFace('angry', 'frown'));
    tl.to(cloud, { x: CLOUD_HOME.x, y: CLOUD_HOME.y, duration: 1, ease: 'sine.inOut', onComplete: bobCloud });
    tl.to(cloud.scale, { x: 1.1, y: 1.1, duration: 1 }, '<');
    tl.call(() => {
      if (kit.complete('cloud')) return finale();
      state.busy = false;
      if (!game.fixing) frog.setFace('happy', 'smile');
    });
  }

  // ---------- all 3 done: the umbrella top floats away for good ----------
  function finale() {
    state.busy = true;
    state.finished = true;
    if (game.fixTimeline) game.fixTimeline.kill();
    if (game.fiddle) game.fiddle.kill();
    frog.puppet.rotation = 0;
    game.fixing = false;
    const tl = gsap.timeline({ delay: 0.6 });
    tl.call(() => {
      game.canopyOn = false;
      const start = scene.toLocal(canopy.getGlobalPosition());
      canopy.parent.removeChild(canopy);
      canopy.position.set(start.x, start.y);
      canopy.scale.set(UMBRELLA_SIZE);
      canopy.zIndex = 9;
      scene.addChild(canopy);
      sfx.whoosh();
      frog.setFace('shocked', 'frown');
    });
    tl.to(canopy, { x: 900, y: 300, rotation: -3, duration: 2, ease: 'power1.in' });
    tl.call(() => {
      frog.setFace('angry', 'frown');
      frog.say('...');
      sfx.grumble();
    }, null, '<0.8');
    tl.to({}, { duration: 1 });
    tl.call(() => {
      state.finished = false;
      kit.win();
    });
  }

  return scene;
}
