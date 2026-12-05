import { Graphics } from 'pixi.js';
import gsap from 'gsap';
import { Frog } from '../frog.js';
import { sfx } from '../audio.js';
import { createLevelKit, bounce } from './kit.js';
import {
  drawBackdrop, drawShelf, drawRouter, drawPhone, drawSmallTable, drawDoor, drawBox, drawBubbleWrap,
  drawHandheld, drawStool, drawWifiIcon, drawDoorIcon,
} from '../art/props.js';

// ============================================================
// LEVEL 4 — The Wi-Fi Rage
//
// Goal: stop him playing his game, 3 steps.
// He's TOO FOCUSED to notice things in the wrong order.
//
//  📶 tap the router  → Wi-Fi dies, he looks up          (step 1)
//  ☎️ ring the phone  → he gets up to answer, nobody there (needs step 1)
//  🚪 tap the door    → a knock, a box of BUBBLE WRAP     (needs step 2)
//
//  Wrong move: tapping him or his game — he hugs it and turns away.
// ============================================================

const FROG_SIZE = 1.1;
const STOOL = { x: 320, y: 1104 }; // where he sits (the middle of the seat, which is drawn with depth)
const BY_PHONE = { x: 470, y: 1205 };
const BY_DOOR = { x: 250, y: 1205 };

export function createLevel4(app, { onWin }) {
  const kit = createLevelKit(app, {
    onWin,
    hints: [
      { key: 'wifi', icon: drawWifiIcon() },
      { key: 'phone', icon: drawPhone() },
      { key: 'door', icon: drawDoorIcon() },
    ],
  });
  const { scene, state, add, tap } = kit;

  let step = 0; // 0 = gaming, 1 = Wi-Fi gone, 2 = up and about, 3 = done

  // ---------- the living room ----------
  add(drawBackdrop({ wall: 0xe9d6f0, stripe: 0xdcc5e6, floorY: 900, image: 'level4/bg' }), 0);

  const door = add(drawDoor(), 1);
  door.position.set(-90, 110); // big, partly off screen, reaching up behind the to-do note
  door.scale.set(1.9);

  const shelf = add(drawShelf(200), 1);
  shelf.position.set(530, 630);
  shelf.scale.set(1.2);
  const router = add(drawRouter(), 2);
  router.position.set(530, 639); // a bit lower than the shelf, so it stands in the middle of the shelf top
  router.scale.set(1.3);
  gsap.to(router.lights, { alpha: 0.4, duration: 0.3, repeat: -1, yoyo: true, stagger: 0.1 }); // blinking

  const table = add(drawSmallTable(), 2);
  table.position.set(625, 990); // a bit further back (higher up) = fake perspective
  table.scale.set(1.6);
  const phone = add(drawPhone(), 3);
  phone.position.set(625, 1000);
  phone.scale.set(1.3);

  const stool = add(drawStool(), 3);
  stool.position.set(STOOL.x, STOOL.y + 2);
  stool.scale.set(1.3);

  const frog = add(new Frog(), 5);
  frog.size = FROG_SIZE;
  frog.scale.set(FROG_SIZE);
  frog.position.set(STOOL.x, STOOL.y);
  frog.setFace('open', 'frown'); // concentrating

  const handheld = add(drawHandheld(), 6);
  handheld.position.set(STOOL.x, STOOL.y - 70);
  handheld.scale.set(1.3);
  gsap.to(handheld, { rotation: 0.06, duration: 0.18, repeat: -1, yoyo: true }); // button mashing

  const box = add(drawBox(), 4);
  box.scale.set(1.3);
  box.visible = false;
  const wrap = add(drawBubbleWrap(), 7);
  wrap.visible = false;

  // game beeps while he plays
  kit.every(1.4, () => {
    if (step === 0) frog.say(['pew', 'bip', 'yes!'][Math.floor(Math.random() * 3)], 0.5);
  });

  // ---------- wrong move: bother him while he plays ----------
  function hugGame() {
    if (state.busy || step !== 0) return;
    sfx.grumble();
    frog.say('mine');
    frog.flip();
    gsap.to(handheld, { x: STOOL.x - 25 * frog.facingNow(), duration: 0.2 });
  }
  tap(frog, hugGame);
  tap(handheld, hugGame);

  // ---------- 📶 the router ----------
  tap(router, () => {
    bounce(router);
    if (state.busy || step !== 0) return;
    state.busy = true;
    sfx.pop();
    gsap.killTweensOf(router.lights);
    router.lights.forEach((l) => {
      l.alpha = 1;
      l.tint = 0xd2453a;
    });
    router.waves.visible = false;
    if (handheld.blank) handheld.blank.visible = true; // his game screen goes dead

    gsap.killTweensOf(handheld);
    const tl = gsap.timeline();
    tl.call(() => {
      frog.setFace('shocked', 'scream');
      frog.say('?!');
    });
    tl.to(handheld, { y: '-=20', duration: 0.08, yoyo: true, repeat: 5 }); // shakes the game
    tl.call(() => {
      frog.setFace('angry', 'frown');
      frog.look(1);
      frog.say('wifi?!');
      sfx.grumble();
    });
    tl.to({}, { duration: 1 });
    tl.call(() => {
      step = 1;
      kit.complete('wifi');
      state.busy = false;
    });
  });

  // ---------- ☎️ the phone ----------
  tap(phone, () => {
    if (state.busy) return;
    sfx.ring();
    gsap.fromTo(phone.receiver, { y: -6 }, { y: 0, duration: 0.07, repeat: 7, yoyo: true });
    if (step === 0) {
      frog.say('...'); // too focused
      return;
    }
    if (step !== 1) return;
    state.busy = true;

    const tl = gsap.timeline();
    tl.to({}, { duration: 0.6 });
    tl.call(() => {
      frog.look(0);
      frog.setFace('open', 'frown');
    });
    // puts the game down on the stool (behind him from now on)
    tl.call(() => (handheld.zIndex = 4));
    tl.to(handheld, { x: STOOL.x + 70, y: STOOL.y - 10, rotation: 0.3, duration: 0.3 });
    kit.walk(tl, frog, BY_PHONE.x, BY_PHONE.y, { steps: 2 });
    tl.call(() => frog.face(1));
    tl.to(phone.receiver, { y: -60, x: -40, duration: 0.3 });
    tl.call(() => {
      sfx.hello();
      frog.say('hello?');
    });
    tl.to({}, { duration: 1.4 });
    tl.call(() => frog.say('...?'));
    tl.to({}, { duration: 1.2 });
    tl.to(phone.receiver, { y: 0, x: 0, duration: 0.3 });
    tl.call(() => {
      sfx.thud();
      frog.setFace('angry', 'frown');
      step = 2;
      kit.complete('phone');
      state.busy = false;
    });
  });

  // ---------- 🚪 the door ----------
  tap(door, () => {
    if (state.busy) return;
    sfx.knock();
    bounce(door.panel);
    if (step < 2) {
      if (step === 0) frog.say('...');
      return;
    }
    if (step !== 2) return;
    state.busy = true;
    step = 3;

    const tl = gsap.timeline();
    tl.to({}, { duration: 0.6 });
    tl.call(() => frog.say('?'));
    kit.walk(tl, frog, BY_DOOR.x, BY_DOOR.y, { steps: 2 });
    tl.call(() => sfx.pop());
    tl.to(door.panel.scale, { x: 0.15, duration: 0.4 }); // door swings open
    tl.call(() => {
      box.visible = true;
      box.position.set(90, 905);
      frog.face(-1);
      frog.setFace('open', 'snore');
      frog.say('a box?');
    });
    tl.to({}, { duration: 1 });
    // pulls the box over and opens it right there by the door
    tl.to(box, { x: 105, y: 1205, duration: 0.6, ease: 'power1.inOut' });
    tl.call(() => {
      sfx.squish();
      wrap.visible = true;
      wrap.position.set(BY_DOOR.x - 20, BY_DOOR.y - 90);
    });
    tl.fromTo(wrap.scale, { x: 0, y: 0 }, { x: 1.5, y: 1.5, duration: 0.4, ease: 'back.out(2)' });
    tl.call(() => {
      frog.setFace('happy', 'happy');
      frog.say('ooh!');
    });
    // pop pop pop — he forgets all about his game
    for (let i = 0; i < 8; i++) {
      tl.call(() => {
        sfx.pop();
        const dot = add(new Graphics().circle(0, 0, 8).fill(0xffffff), 8);
        dot.position.set(BY_DOOR.x - 80 + Math.random() * 120, BY_DOOR.y - 130 + Math.random() * 70);
        gsap.to(dot.scale, { x: 2.5, y: 2.5, duration: 0.25 });
        gsap.to(dot, { alpha: 0, duration: 0.25, onComplete: () => dot.destroy() });
      });
      tl.to({}, { duration: 0.25 });
    }
    tl.call(() => {
      kit.complete('door');
      kit.win();
    });
  });

  return scene;
}
