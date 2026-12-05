import { Container, Graphics, Rectangle, Text } from 'pixi.js';
import gsap from 'gsap';
import { Frog } from '../frog.js';
import { sfx } from '../audio.js';
import { makeDraggable } from '../drag.js';
import { createWindow, createWindLines, createBoombox } from '../art/room.js';
import { createLevelKit, shake } from './kit.js';
import { art, fit } from '../art/art.js';
import { FONT, COLORS } from '../config.js';
import {
  drawBackdrop, drawDoor, drawPotPlant, drawSign, drawKey, drawBlinds, drawVase, drawFlower, drawSmallTable,
  drawUmbrellaTop, drawUmbrellaHandle, drawShelf, drawRouter, drawTree, drawBeretProp, drawCarpet,
  drawShowerCapProp, drawWifiIcon, drawHeart, drawCookie, drawSocksProp, drawCoal, drawBox, drawGift,
} from '../art/props.js';

// ============================================================
// LEVEL 9 (FINALE) — Evicted
//
// He's locked himself in his room with everything ruined.
// This time: make peace with him!
//
//  First: find the key under the pot plant ("only for friends"),
//         drag it to the door.
//  Then fix 8 things (one from each level), in any order.
//  His face gets a little happier with every fix.
// ============================================================

const FROG_SIZE = 1.15;
const FROG_POS = { x: 440, y: 1115 };
const VASE_TOP = { x: 300, y: 745 };
const HANDLE_TOP = { x: 60, y: 900 };

export function createLevel9(app, { onWin }) {
  const kit = createLevelKit(app, {
    onWin,
    todoColumns: 4,
    hints: [
      { key: 'window', icon: createWindow() },
      { key: 'flower', icon: drawFlower() },
      { key: 'umbrella', icon: drawUmbrellaTop() },
      { key: 'wifi', icon: drawWifiIcon() },
      { key: 'tree', icon: drawTree() },
      { key: 'beret', icon: drawBeretProp() },
      { key: 'carpet', icon: drawCarpet() },
      { key: 'cap', icon: drawShowerCapProp() },
    ],
  });
  const { scene, state, add, tap } = kit;
  let fixes = 0;

  // ============ PART 1: outside his door ============
  // Things on his doorstep, each on its own "lane" (further back = higher up).
  // Slide them left/right to look underneath. The key is under the pot plant.
  const outside = add(new Container(), 1);
  outside.sortableChildren = true;
  outside.addChild(drawBackdrop({ wall: 0xd9b48f, stripe: 0xcda57d, floor: 0x7ea86b, floorY: 840, image: 'level9/bg-outside' }));

  const door = drawDoor();
  door.position.set(225, 60); // big, its top behind the to-do note, standing on the floor line
  door.scale.set(1.9);
  outside.addChild(door);
  const doorSign = drawSign('keep out!');
  // hung crookedly from one nail, left of the handle and below the to-do note.
  // The nail is at the top middle of sign-keep-out.png (half way across, 10% down).
  doorSign.pivot.set(0, -170 * (0.35 - 0.1)); // turn around the nail, not the middle
  doorSign.position.set(345, 392); // where the nail is on the door
  doorSign.rotation = -0.2;
  doorSign.scale.set(0.8);
  doorSign.eventMode = 'none';
  outside.addChild(doorSign);

  // [the thing, its lane's y, how big it is there, where it starts, what's hidden under it]
  const boombox = createBoombox();
  boombox.setVolume(0);
  const pot = new Container();
  pot.addChild(drawPotPlant());
  pot.hitArea = new Rectangle(-60, -170, 120, 175);
  const box = new Container();
  box.addChild(drawBox());
  box.hitArea = new Rectangle(-80, -110, 160, 115);
  const gift = new Container();
  gift.addChild(drawGift());
  gift.hitArea = new Rectangle(-80, -140, 160, 145);

  const key = drawKey();
  const lanes = [
    { thing: boombox, y: 905, size: 1.2, x: 560, hidden: drawCookie() },
    { thing: gift, y: 1005, size: 1.35, x: 150, hidden: drawCoal() },
    { thing: pot, y: 1105, size: 1.5, x: 450, hidden: key },
    { thing: box, y: 1225, size: 1.65, x: 250, hidden: drawSocksProp() },
  ];

  lanes.forEach((lane, i) => {
    // the hidden thing sits on the lane first, so it's underneath
    lane.hidden.position.set(lane.x, lane.y - 15);
    lane.hidden.scale.set(lane.hidden === key ? 1 : lane.size);
    lane.hidden.zIndex = i * 10 + 1;
    if (lane.hidden !== key) lane.hidden.eventMode = 'none';
    outside.addChild(lane.hidden);

    lane.thing.position.set(lane.x, lane.y);
    lane.thing.scale.set(lane.size);
    lane.thing.zIndex = i * 10 + 5;
    outside.addChild(lane.thing);
    makeDraggable(app, lane.thing, { axis: 'x', minX: 50, maxX: 670, onDrop: () => sfx.thud(), onMove: () => checkKeyFound() });
  });

  // once the key is uncovered, the sign pops up above it
  const potSign = drawSign('only for friends');
  potSign.eventMode = 'none';
  potSign.visible = false;
  potSign.zIndex = 100;
  outside.addChild(potSign);
  let keyFound = false;
  function checkKeyFound() {
    if (keyFound || Math.abs(pot.x - key.x) < 120) return;
    keyFound = true;
    potSign.position.set(key.x, key.y - 125); // above the key, so the key stays visible
    potSign.visible = true;
    sfx.chime();
    gsap.fromTo(potSign.scale, { x: 0, y: 0 }, { x: 0.7, y: 0.7, duration: 0.4, ease: 'back.out(3)' });
  }

  tap(door, () => {
    sfx.knock();
    shake(door, 6);
    sayAt(outside, 387, 335, ['go away!', 'locked!', 'hmph'][Math.floor(Math.random() * 3)]);
  });

  makeDraggable(app, key, {
    canDrag: () => keyFound,
    onMove: () => {
      key.zIndex = 200; // once you grab it, it comes to the front
      potSign.visible = false;
    },
    onDrop: () => {
      const onDoor = key.x > 225 && key.x < 550 && key.y > 40 && key.y < 840;
      if (!onDoor) return;
      key.eventMode = 'none';
      sfx.chime();
      gsap.timeline()
        .to(key, { x: 530, y: 530, rotation: 1.5, duration: 0.3 }) // into the keyhole
        .call(() => sfx.pop())
        .to(door.panel.scale, { x: 0.15, duration: 0.5 })
        .to(outside, { alpha: 0, duration: 0.6 })
        .call(() => {
          outside.destroy({ children: true });
          enterRoom();
        });
    },
  });

  // ============ PART 2: his room ============
  const room = add(new Container(), 0);
  room.sortableChildren = true;
  room.visible = false;

  const r = (thing, z = 0) => {
    thing.zIndex = z;
    room.addChild(thing);
    return thing;
  };

  r(drawBackdrop({ wall: 0xd8c8e8, stripe: 0xcbb8e0, floor: 0x9b6a45, floorY: 860, image: 'level9/bg-room' }));

  // 1 — the window is open (blinds half down) and he's freezing
  const win = r(createWindow(), 1);
  win.position.set(-120, 110); // huge, running off the top and left
  win.scale.set(2);
  win.setOpen(true);
  const blinds = r(drawBlinds(), 2);
  blinds.position.set(-120 + 13 * 2, 110 + 13 * 2);
  blinds.scale.set(2, 2 * 0.5); // half way down
  blinds.eventMode = 'none';
  if (art['shared/window-open']) blinds.visible = false; // your window drawing has its own curtains
  const wind = r(createWindLines(), 2);
  wind.position.set(500, 300);
  const windTweens = wind.children.map((line, i) =>
    gsap.fromTo(line, { x: 0, alpha: 0.7 }, { x: 160, alpha: 0, duration: 1.4, delay: i * 0.4, repeat: -1, ease: 'none' }),
  );

  // 2 — the flower is out of its vase (the vase is on a little table under the window)
  const table = r(drawSmallTable(), 1);
  table.position.set(300, 830);
  const vase = r(drawVase(), 2);
  vase.position.set(300, 830);
  vase.scale.set(1.2);
  const flower = r(drawFlower(), 7);
  flower.position.set(540, 1170);
  flower.rotation = 1.3;
  flower.scale.set(1.2);

  // 3 — the umbrella is in two pieces
  const handle = r(drawUmbrellaHandle(), 2);
  handle.position.set(HANDLE_TOP.x, HANDLE_TOP.y);
  handle.scale.set(1.2);
  const canopy = r(new Container(), 6);
  canopy.addChild(drawUmbrellaTop());
  canopy.position.set(600, 1245);
  canopy.rotation = 0.4;
  canopy.scale.set(0.8);
  canopy.hitArea = new Rectangle(-160, -110, 320, 130);

  // 4 — the Wi-Fi is off (router on a shelf on the wall, under the window)
  const shelf = r(drawShelf(200), 1);
  shelf.position.set(115, 770);
  shelf.scale.set(1.1);
  const router = r(drawRouter(), 2);
  router.position.set(115, 778); // a bit lower than the shelf, so it stands in the middle of the shelf top
  router.scale.set(1.1);
  router.lights.forEach((l) => (l.tint = 0xd2453a));
  router.waves.visible = false;

  // 5 — the tree lights are off
  const tree = r(drawTree(), 1);
  tree.position.set(650, 1000); // as big as in Level 5, running off the right
  tree.scale.set(2);
  // warm glow that appears when the tree lights come on
  const treeGlow = r(new Graphics(), 21);
  for (let radius = 420; radius > 40; radius -= 40) treeGlow.circle(0, 0, radius).fill({ color: 0xffd27a, alpha: 0.06 }); // soft edges
  treeGlow.position.set(620, 720);
  treeGlow.blendMode = 'add';
  treeGlow.alpha = 0;
  treeGlow.eventMode = 'none';
  tree.lights.forEach((l) => (l.alpha = 0.2));

  // 7 — the carpet is folded (the big rug from the other rooms)
  let carpet;
  if (art['shared/carpet-flat']) {
    const RUG_WIDTH = 880;
    const s = RUG_WIDTH / art['shared/carpet-flat'].width;
    const height = art['shared/carpet-flat'].height * s;
    carpet = r(new Container(), 3);
    carpet.flat = fit('shared/carpet-flat', { width: RUG_WIDTH });
    carpet.folded = art['shared/carpet-folded']
      ? fit('shared/carpet-folded', { width: art['shared/carpet-folded'].width * s, ax: 0, x: -RUG_WIDTH / 2 })
      : new Graphics();
    carpet.addChild(carpet.flat, carpet.folded);
    carpet.hitArea = new Rectangle(-RUG_WIDTH / 2, -height, RUG_WIDTH, height);
    carpet.position.set(360, 1290); // running off the bottom, like in the bedroom
  } else {
    carpet = r(drawCarpet(), 3);
    carpet.position.set(380, 1238);
    carpet.scale.set(1.8, 1.5);
  }
  carpet.flat.visible = false;
  carpet.folded.visible = true;

  // the frog, sulking
  const frog = r(new Frog(), 4);
  frog.size = FROG_SIZE;
  frog.scale.set(FROG_SIZE);
  frog.position.set(FROG_POS.x, FROG_POS.y);
  frog.setFace('angry', 'frown');
  frog.setCranky(true);
  frog.setCold(true); // until you close the window

  // 6 & 8 — his beret and shower cap are on the floor
  const beret = r(drawBeretProp(), 6);
  beret.position.set(160, 1160);
  const cap = r(drawShowerCapProp(), 6);
  cap.position.set(200, 1255);

  // the room is gloomy and gets brighter with every fix
  const gloom = r(new Graphics().rect(0, 0, 720, 1280).fill(0x1b1530), 20);
  gloom.alpha = 0.45;
  gloom.eventMode = 'none';

  function enterRoom() {
    room.visible = true;
    room.alpha = 0;
    gsap.to(room, { alpha: 1, duration: 0.6 });
    gsap.delayedCall(0.8, () => {
      frog.say('...you again?', 1.6);
      sfx.grumble();
    });
  }

  // ---------- every fix makes him a little happier ----------
  const FACES = [
    ['angry', 'frown'], ['angry', 'frown'], ['open', 'frown'], ['open', 'frown'],
    ['open', 'snore'], ['open', 'smile'], ['open', 'smile'], ['happy', 'smile'], ['happy', 'happy'],
  ];

  // the room gets lighter with every fix — and MUCH lighter once the tree is lit
  let treeLit = false;
  function brighten() {
    const target = Math.max(0, 0.45 - fixes * 0.03 - (treeLit ? 0.25 : 0));
    gsap.to(gloom, { alpha: target, duration: 0.6 });
  }

  function fixed(key) {
    if (kit.isDone(key)) return;
    fixes++;
    sfx.chime();
    const allDone = kit.complete(key);
    frog.setFace(...FACES[fixes]);
    if (fixes === 3) frog.setCranky(false); // the grumpy cloud clears up
    brighten();
    gsap.fromTo(frog.scale, { y: FROG_SIZE * 1.1 }, { y: FROG_SIZE, duration: 0.4, ease: 'back.out(3)' });
    if (allDone) finale();
  }

  // 1 — close the window
  tap(win, () => {
    if (kit.isDone('window')) return;
    win.setOpen(false);
    windTweens.forEach((t) => t.kill());
    wind.visible = false;
    frog.setCold(false); // warm at last
    sfx.thud();
    fixed('window');
  });

  // 2 — flower back in its vase
  makeDraggable(app, flower, {
    canDrag: () => !kit.isDone('flower'),
    onDrop: () => {
      if (Math.hypot(flower.x - VASE_TOP.x, flower.y - VASE_TOP.y) > 100) return;
      flower.eventMode = 'none';
      flower.zIndex = 1.5; // just behind the vase, so the stem goes inside it
      gsap.to(flower, { x: VASE_TOP.x, y: VASE_TOP.y, rotation: 0, duration: 0.3 });
      fixed('flower');
    },
  });

  // 3 — put the umbrella back together
  makeDraggable(app, canopy, {
    canDrag: () => !kit.isDone('umbrella'),
    onDrop: () => {
      if (Math.hypot(canopy.x - HANDLE_TOP.x, canopy.y - HANDLE_TOP.y) > 130) return;
      canopy.eventMode = 'none';
      sfx.screw();
      gsap.to(canopy, { x: HANDLE_TOP.x, y: HANDLE_TOP.y, rotation: 0, duration: 0.3 });
      gsap.to(canopy.scale, { x: 0.9, y: 0.9, duration: 0.3 });
      fixed('umbrella');
    },
  });

  // 4 — Wi-Fi back on
  tap(router, () => {
    if (kit.isDone('wifi')) return;
    router.lights.forEach((l) => (l.tint = 0x6fdc6f));
    router.waves.visible = true;
    fixed('wifi');
  });

  // 5 — light up the tree
  tap(tree, () => {
    if (kit.isDone('tree')) return;
    tree.lights.forEach((l) => (l.alpha = 1));
    gsap.to(tree.lights, { alpha: 0.6, duration: 0.6, repeat: -1, yoyo: true, stagger: 0.15 });
    treeLit = true;
    gsap.to(treeGlow, { alpha: 0.85, duration: 0.8 });
    fixed('tree');
  });

  // 6 & 8 — put his beret and shower cap back on his head
  function wearable(prop, key, accessory) {
    makeDraggable(app, prop, {
      canDrag: () => !kit.isDone(key),
      onDrop: () => {
        const head = frog.hatSpot();
        if (Math.hypot(prop.x - head.x, prop.y - head.y) > 130) return;
        prop.visible = false;
        frog.wear(accessory);
        sfx.pop();
        fixed(key);
      },
    });
  }
  wearable(beret, 'beret', 'beret');
  wearable(cap, 'cap', 'showerCap');

  // 7 — straighten the carpet
  tap(carpet, () => {
    if (kit.isDone('carpet')) return;
    carpet.flat.visible = true;
    carpet.folded.visible = false;
    sfx.pop();
    fixed('carpet');
  });

  // tapping him: a little grumble (less grumpy the more you fix)
  tap(frog, () => {
    if (state.busy) return;
    if (fixes < 4) {
      sfx.grumble();
      frog.say('hmph');
    } else {
      frog.say(':)');
    }
  });

  // ---------- friends! ----------
  // He hops right up to the screen, beaming, and hearts burst out all around him.
  function finale() {
    state.busy = true;
    const CLOSE = { x: 360, y: 1290, size: 2.4 }; // so close his feet are off the bottom
    const tl = gsap.timeline({ delay: 0.6 });
    tl.call(() => sfx.whoosh());
    tl.to(blinds.scale, { y: 0.08, duration: 0.8, ease: 'power2.out' }); // blinds up, light in
    tl.to(gloom, { alpha: 0, duration: 0.8 }, '<');
    tl.call(() => {
      frog.setFace('happy', 'happy');
      frog.say('...thanks.', 1.4);
    });
    tl.to({}, { duration: 1.2 });

    // a soft glow and one big heart behind him
    const glow = r(new Graphics(), 24);
    for (let radius = 520; radius > 40; radius -= 40) glow.circle(0, 0, radius).fill({ color: 0xffd6e0, alpha: 0.07 });
    glow.position.set(CLOSE.x, 600);
    glow.alpha = 0;
    glow.eventMode = 'none';
    const bigHeart = r(drawHeart(), 25);
    bigHeart.position.set(CLOSE.x, 560); // just above his head, behind him
    bigHeart.scale.set(0);
    bigHeart.eventMode = 'none';

    // hop, hop, HOP towards you, getting bigger each time
    tl.call(() => {
      frog.zIndex = 30; // in front of everything in the room
      frog.face(1);
    });
    const hops = [
      { x: 400, y: 1170, size: 1.5 },
      { x: 370, y: 1230, size: 1.9 },
      CLOSE,
    ];
    hops.forEach((h) => {
      tl.to(frog, { x: h.x, duration: 0.4, ease: 'none' });
      tl.to(frog, { y: () => Math.min(frog.y, h.y) - 90, duration: 0.2, ease: 'power2.out' }, '<');
      tl.to(frog, { y: h.y, duration: 0.2, ease: 'power2.in' }, '>');
      tl.to(frog.scale, { x: h.size, y: h.size, duration: 0.4 }, '<-0.2');
      tl.call(() => sfx.pop());
      tl.to(frog.scale, { x: h.size * 1.12, y: h.size * 0.86, duration: 0.08 });
      tl.to(frog.scale, { x: h.size, y: h.size, duration: 0.3, ease: 'back.out(3)' });
    });

    // BIG finish: the glow, the big heart, and a burst of little hearts
    tl.call(() => {
      sfx.win();
      sfx.chime();
      frog.say('friends!', 2);
    });
    tl.to(glow, { alpha: 1, duration: 0.5 }, '<');
    tl.to(bigHeart.scale, { x: 9, y: 9, duration: 0.6, ease: 'back.out(2.5)' }, '<');
    tl.call(() => {
      gsap.to(bigHeart.scale, { x: 10, y: 10, duration: 0.35, repeat: -1, yoyo: true, ease: 'sine.inOut' }); // heartbeat
      heartBurst(CLOSE.x, 600, 18);
    });
    tl.to({}, { duration: 0.9 });
    tl.call(() => heartBurst(CLOSE.x, 600, 14));
    tl.to({}, { duration: 1.6 });
    tl.call(() => kit.win());
  }

  // little hearts flying out in a ring, then floating up and fading
  function heartBurst(x, y, count) {
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + Math.random() * 0.3;
      const distance = 220 + Math.random() * 160;
      const heart = add(drawHeart(), 26);
      heart.eventMode = 'none';
      heart.position.set(x, y);
      const size = 1.1 + Math.random() * 1.2;
      heart.scale.set(0);
      heart.rotation = (Math.random() - 0.5) * 0.6;
      gsap.to(heart.scale, { x: size, y: size, duration: 0.3, ease: 'back.out(3)' });
      gsap.to(heart, { x: x + Math.cos(angle) * distance, y: y + Math.sin(angle) * distance, duration: 0.7, ease: 'power2.out' });
      gsap.to(heart, { y: `-=${120 + Math.random() * 80}`, alpha: 0, duration: 1.2, delay: 0.7, ease: 'sine.in', onComplete: () => heart.destroy() });
    }
  }

  return scene;
}

// A speech word coming from behind the door
function sayAt(parent, x, y, text) {
  const word = new Text({
    text,
    style: { fontFamily: FONT, fontSize: 48, fill: 0xffffff, stroke: { color: COLORS.outline, width: 8 } },
  });
  word.anchor.set(0.5);
  word.position.set(x, y);
  parent.addChild(word);
  gsap.fromTo(word.scale, { x: 0, y: 0 }, { x: 1, y: 1, duration: 0.3, ease: 'back.out(3)' });
  gsap.to(word, { y: y - 50, alpha: 0, delay: 1.2, duration: 0.4, onComplete: () => word.destroy() });
}
