import { BlurFilter, Sprite, Texture } from 'pixi.js';
import gsap from 'gsap';
import { Frog } from '../frog.js';
import { sfx } from '../audio.js';
import { makeDraggable } from '../drag.js';
import { createWindow } from '../art/room.js';
import { createLevelKit, bounce } from './kit.js';
import {
  drawBackdrop, drawEasel, drawPainting, drawLadybug, drawWaterGlass, drawBrush, drawBeretProp, drawPalette,
  drawSmallTable,
} from '../art/props.js';

// ============================================================
// LEVEL 6 — The Masterpiece
//
// Goal: ruin his painting, 3 different ways.
// He wears a beret and a moustache: looking French = artsy (he thinks).
// Every few seconds he steps back to admire his work.
//
//  🐞 tap the ladybug on the window → it lands in the wet paint, he smears it
//  💧 pour the glass of water into his palette → the painting melts
//  🎨 take his beret while he's admiring → no inspiration, sad scribble
//
//  Wrong move: dragging the spare brush to the painting — he blocks you.
// ============================================================

const FROG_SIZE = 1.1;
const PAINT_SPOT = { x: 230, y: 1150 };
const ADMIRE_SPOT = { x: 110, y: 1150 };
const PAINTING = { x: 480, y: 690 };
const PAINTING_SIZE = 1.3;
const GLASS_HOME = { x: 650, y: 1045 };
const PALETTE = { x: 450, y: 1215 };
const BRUSH_HOME = { x: 620, y: 1225 };

export function createLevel6(app, { onWin }) {
  const kit = createLevelKit(app, {
    onWin,
    hints: [
      { key: 'ladybug', icon: drawLadybug() },
      { key: 'water', icon: drawWaterGlass() },
      { key: 'beret', icon: drawBeretProp() },
    ],
  });
  const { scene, state, add, tap } = kit;

  const game = {
    admiring: false,
    beretOn: true,
  };

  // ---------- the studio ----------
  add(drawBackdrop({ wall: 0xf6ead0, stripe: 0xeedcb8, floor: 0xa98563, floorY: 920, image: 'level6/bg' }), 0);

  const win = add(createWindow(), 1);
  win.position.set(-90, -30); // huge, running off the top and left edges
  win.scale.set(1.8);
  win.eventMode = 'none'; // only the ladybug is tappable here

  // the ladybug crawls along the window sill, BEHIND the easel (the window is behind it),
  // so it keeps disappearing behind the painting. Once tapped, it flies out in front.
  const LADYBUG_Z = { idle: 1.5, flying: 8 };
  const ladybug = add(drawLadybug(), LADYBUG_Z.idle);
  ladybug.position.set(40, 470);
  ladybug.scale.set(1.3);
  const crawl = gsap.to(ladybug, { x: 330, duration: 4, repeat: -1, yoyo: true, ease: 'sine.inOut' });

  const easel = add(drawEasel(), 2);
  easel.scale.set(PAINTING_SIZE);
  if (easel.canvasCentre) {
    // line your easel's blank canvas up behind the painting
    easel.position.set(PAINTING.x - easel.canvasCentre.x * PAINTING_SIZE, PAINTING.y - easel.canvasCentre.y * PAINTING_SIZE);
  } else {
    easel.position.set(PAINTING.x, 570);
  }
  const painting = add(drawPainting(), 3);
  painting.position.set(PAINTING.x, PAINTING.y);
  painting.scale.set(PAINTING_SIZE);
  // a soft blur on the ruined layers smooths out their grainy brush texture,
  // so they read as runny wet paint and blend into the painting underneath
  painting.smear.filters = [new BlurFilter({ strength: 1.5, quality: 3 })];
  painting.drips.filters = [new BlurFilter({ strength: 0.8, quality: 3 })];

  const table = add(drawSmallTable(), 2);
  table.position.set(GLASS_HOME.x, GLASS_HOME.y + 2);
  table.scale.set(1.2);
  const glass = add(drawWaterGlass(), 6);
  glass.position.set(GLASS_HOME.x, GLASS_HOME.y);
  glass.scale.set(1.3);

  // his palette and a spare brush on the floor
  const palette = add(drawPalette(), 4);
  palette.position.set(PALETTE.x, PALETTE.y);
  palette.scale.set(1.2);
  const spareBrush = add(drawBrush(), 6);
  spareBrush.position.set(BRUSH_HOME.x, BRUSH_HOME.y);
  spareBrush.rotation = -1.3;
  spareBrush.scale.set(1.2);

  const frog = add(new Frog(), 5);
  frog.size = FROG_SIZE;
  frog.scale.set(FROG_SIZE);
  frog.position.set(PAINT_SPOT.x, PAINT_SPOT.y);
  frog.wear('moustache');
  frog.setFace('open', 'smile');

  // his own brush, held in his hand
  const brush = add(drawBrush(), 6);
  brush.eventMode = 'none';
  brush.scale.set(0.9);

  // the beret sits on his head as a separate piece so you can grab it
  const beret = add(drawBeretProp(), 7);
  beret.scale.set(FROG_SIZE);

  kit.onFrame(() => {
    // the scribble is on a fresh canvas, so the nice painting isn't there while it shows
    if (painting.base) painting.base.visible = !painting.scribble.visible;
    if (!game.brushDropped) brush.position.set(frog.x + 95 * Math.sign(frog.puppet.scale.x), frog.y - 40);
    if (game.beretOn && !beretDragging) {
      const spot = frog.hatSpot();
      beret.position.set(spot.x, spot.y);
    }
  });

  // ---------- wet paint spreading ----------
  // Shows a ruined layer with a soft-edged wipe instead of popping it in:
  //   'down'  → paint runs from the top of the canvas to the bottom (drips)
  //   'right' → paint is smeared across from left to right (smear)
  function paintIn(layer, direction, duration) {
    const across = direction === 'right';
    const mask = new Sprite(softEdge(across));
    // the mask is a big "solid → see-through" gradient that slides over the canvas
    const SIZE = 900;
    if (across) {
      mask.width = SIZE;
      mask.height = 340;
      mask.position.set(-170 - SIZE, -170);
    } else {
      mask.width = 340;
      mask.height = SIZE;
      mask.position.set(-170, -170 - SIZE);
    }
    painting.addChild(mask);
    layer.mask = mask;
    layer.visible = true;
    layer.alpha = 0;
    const tl = gsap.timeline({
      onComplete: () => {
        layer.mask = null;
        mask.destroy();
      },
    });
    tl.to(mask, { [across ? 'x' : 'y']: 170 - SIZE * 0.55, duration, ease: 'sine.inOut' });
    tl.to(layer, { alpha: 1, duration: duration * 0.6, ease: 'sine.out' }, 0);
    return tl;
  }

  // ---------- his painting routine ----------
  const dab = gsap.to(brush, { rotation: 0.5, duration: 0.25, repeat: -1, yoyo: true });

  // every few seconds he steps back to admire his work
  function scheduleAdmire(seconds) {
    if (game.nextAdmire) game.nextAdmire.kill();
    game.nextAdmire = gsap.delayedCall(seconds, admireLoop);
  }

  // something happened: stop admiring right away
  function stopAdmire() {
    if (game.admireTl) game.admireTl.kill();
    game.admiring = false;
    scheduleAdmire(6);
  }

  function admireLoop() {
    if (state.finished) return;
    if (state.busy || !game.beretOn) {
      scheduleAdmire(2);
      return;
    }
    const tl = gsap.timeline({ onComplete: () => scheduleAdmire(5) });
    game.admireTl = tl;
    kit.walk(tl, frog, ADMIRE_SPOT.x, ADMIRE_SPOT.y, { steps: 1 });
    tl.call(() => {
      if (state.busy) return;
      frog.face(1);
      game.admiring = true;
      frog.setFace('happy', 'smile');
      frog.say('magnifique');
    });
    tl.to({}, { duration: 2.8 });
    tl.call(() => {
      game.admiring = false;
    });
    kit.walk(tl, frog, PAINT_SPOT.x, PAINT_SPOT.y, { steps: 1 });
    tl.call(() => {
      frog.face(1);
      frog.setFace('open', 'smile');
    });
  }
  scheduleAdmire(4);

  // he fixes the painting after each disaster
  function repaint(delay = 2.5) {
    gsap.delayedCall(delay, () => {
      if (state.finished) return;
      frog.say('*sigh*');
      sfx.squish();
      [painting.smear, painting.drips, painting.scribble].forEach((layer) => {
        layer.visible = false;
        layer.alpha = 1;
      });
      palette.water.visible = false; // fresh paint
    });
  }

  // ---------- wrong move: the spare brush ----------
  makeDraggable(app, spareBrush, {
    canDrag: () => !state.busy,
    onDrop: () => {
      const onPainting = Math.hypot(spareBrush.x - PAINTING.x, spareBrush.y - PAINTING.y) < 220;
      if (onPainting && !state.busy) {
        // he jumps in front of his masterpiece
        sfx.grumble();
        frog.setFace('angry', 'frown');
        frog.say('non!');
        gsap.timeline()
          .to(frog, { x: PAINTING.x - 80, duration: 0.2 })
          .to({}, { duration: 0.8 })
          .to(frog, { x: game.admiring ? ADMIRE_SPOT.x : PAINT_SPOT.x, duration: 0.3 })
          .call(() => frog.setFace('open', 'smile'));
      }
      gsap.to(spareBrush, { x: BRUSH_HOME.x, y: BRUSH_HOME.y, rotation: -1.3, duration: 0.4 });
    },
  });

  // ---------- 🐞 the ladybug ----------
  tap(ladybug, () => {
    if (state.busy) return;
    state.busy = true;
    stopAdmire();
    crawl.pause();
    const from = { x: ladybug.x, y: ladybug.y };
    const tl = gsap.timeline();
    tl.call(() => {
      sfx.whoosh();
      ladybug.zIndex = LADYBUG_Z.flying;
    });
    tl.to(ladybug, { x: PAINTING.x, duration: 0.8, ease: 'none' });
    tl.to(ladybug, { y: PAINTING.y - 160, duration: 0.4, ease: 'power2.out' }, '<');
    tl.to(ladybug, { y: PAINTING.y, duration: 0.4, ease: 'power2.in' }, '>');
    tl.call(() => {
      sfx.squish();
      frog.setFace('shocked', 'scream');
      frog.say('!!');
    });
    tl.to({}, { duration: 0.5 });
    // in shock he smears it everywhere
    tl.to(frog, { x: PAINTING.x - 150, duration: 0.2 });
    tl.call(() => {
      sfx.splash();
      paintIn(painting.smear, 'right', 1.1);
    });
    tl.to(brush, { x: '+=40', duration: 0.12, yoyo: true, repeat: 7 }); // scrub, scrub, scrub
    tl.call(() => frog.setFace('angry', 'frown'));
    tl.to(ladybug, { x: from.x, y: from.y, duration: 1, ease: 'sine.inOut' });
    tl.to(frog, { x: PAINT_SPOT.x, duration: 0.3 }, '<');
    tl.call(() => {
      ladybug.zIndex = LADYBUG_Z.idle; // back on the sill, behind the easel
      crawl.resume();
      if (kit.complete('ladybug')) return finale();
      state.busy = false;
      repaint();
    });
  });

  // ---------- 💧 water into his palette ----------
  makeDraggable(app, glass, {
    canDrag: () => !state.busy,
    onDrop: () => {
      const onPalette = Math.hypot(glass.x - PALETTE.x, glass.y - PALETTE.y) < 140;
      if (!onPalette || state.busy) {
        gsap.to(glass, { x: GLASS_HOME.x, y: GLASS_HOME.y, rotation: 0, duration: 0.4 });
        return;
      }
      state.busy = true;
      stopAdmire();
      const tl = gsap.timeline();
      // pour it in
      tl.to(glass, { x: PALETTE.x + 70, y: PALETTE.y - 90, rotation: -2, duration: 0.3 });
      tl.call(() => {
        sfx.splash();
        palette.water.visible = true;
        gsap.fromTo(palette.water, { alpha: 0 }, { alpha: 1, duration: 0.5 });
      });
      tl.to(glass, { x: GLASS_HOME.x, y: GLASS_HOME.y, rotation: 0, duration: 0.5, delay: 0.3 });
      // he doesn't notice, dips his brush and carries on painting...
      tl.call(() => frog.say('hmm hmm ♪'));
      tl.to({}, { duration: 1 });
      // ...and the watery paint makes the whole painting melt
      tl.call(() => {
        sfx.squish();
        paintIn(painting.drips, 'down', 2.2);
      });
      tl.to({}, { duration: 2.2 });
      tl.call(() => {
        frog.setFace('shocked', 'scream');
        frog.say('mon dieu!');
      }, null, '-=1');
      tl.call(() => frog.setFace('angry', 'frown'));
      tl.to({}, { duration: 0.8 });
      tl.call(() => {
        if (kit.complete('water')) return finale();
        state.busy = false;
        repaint();
      });
    },
  });

  // ---------- 🎨 the beret ----------
  let beretDragging = false;
  tap(beret, () => {
    if (game.beretOn && !game.admiring && !state.busy) {
      sfx.grumble();
      frog.setFace('angry', 'frown');
      frog.say('non!'); // he holds on to it while painting
      gsap.delayedCall(0.8, () => !state.busy && frog.setFace('open', 'smile'));
    }
  });
  makeDraggable(app, beret, {
    canDrag: () => game.beretOn && game.admiring && !state.busy,
    onMove: () => (beretDragging = true),
    onDrop: () => {
      beretDragging = false;
      if (!game.beretOn) return;
      const nearHead = Math.hypot(beret.x - frog.hatSpot().x, beret.y - frog.hatSpot().y) < 120;
      if (nearHead) return; // back on his head
      // hidden! he loses all inspiration
      game.beretOn = false;
      stopAdmire();
      state.busy = true;
      beret.zIndex = 4;
      gsap.to(beret, { y: 1245, duration: 0.4, ease: 'power2.in' });
      const tl = gsap.timeline();
      tl.call(() => {
        frog.setFace('shocked', 'frown');
        frog.say('my beret?!');
      });
      tl.to({}, { duration: 1 });
      kit.walk(tl, frog, PAINT_SPOT.x, PAINT_SPOT.y, { steps: 1 });
      tl.call(() => {
        frog.face(1);
        frog.setFace('open', 'frown');
        frog.say('...meh');
        painting.scribble.visible = true;
        sfx.creak();
      });
      tl.to({}, { duration: 1.5 });
      tl.call(() => {
        if (kit.complete('beret')) return finale();
        // he finds his beret again, and his inspiration
        gsap.timeline()
          .to({}, { duration: 1 })
          .call(() => frog.say('aha!'))
          .to(beret, { x: () => frog.hatSpot().x, y: () => frog.hatSpot().y, duration: 0.6 })
          .call(() => {
            beret.zIndex = 7;
            game.beretOn = true;
            frog.setFace('open', 'smile');
            state.busy = false;
            repaint(0.5);
          });
      });
    },
  });

  // ---------- all 3 done ----------
  function finale() {
    state.busy = true;
    dab.kill();
    if (game.nextAdmire) game.nextAdmire.kill();
    game.brushDropped = true;
    const tl = gsap.timeline({ delay: 0.5 });
    tl.call(() => {
      [painting.smear, painting.drips].forEach((l) => {
        l.visible = true;
        l.alpha = 1;
      });
      frog.setFace('angry', 'frown');
      frog.say('...');
      sfx.grumble();
    });
    tl.to(brush, { y: '+=60', rotation: 1.5, duration: 0.4 }); // drops his brush
    tl.to(frog.scale, { y: FROG_SIZE * 0.85, duration: 0.6 }, '<'); // slumps
    tl.to({}, { duration: 1 });
    tl.call(() => kit.win());
  }

  return scene;
}

// A white gradient: solid on one side, fading to see-through on the other.
// Used as a soft mask, so paint spreads without a hard edge.
let softEdgeCache = {};
function softEdge(across) {
  const key = across ? 'across' : 'down';
  if (softEdgeCache[key]) return softEdgeCache[key];
  const canvas = document.createElement('canvas');
  canvas.width = across ? 256 : 4;
  canvas.height = across ? 4 : 256;
  const ctx = canvas.getContext('2d');
  const g = across ? ctx.createLinearGradient(0, 0, 256, 0) : ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.55, 'rgba(255,255,255,1)');
  g.addColorStop(0.8, 'rgba(255,255,255,0)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  softEdgeCache[key] = Texture.from(canvas);
  return softEdgeCache[key];
}
