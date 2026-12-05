import { Container, Graphics, Rectangle, Sprite, Texture } from 'pixi.js';
import { COLORS } from '../config.js';
import { art, fit, background } from './art.js';

// Drawings for the bedroom in Level 1 (plus the window, wind and boombox,
// which other levels use too). Each one uses your art if it exists,
// otherwise a placeholder shape.

const LINE = { width: 6, color: COLORS.outline, cap: 'round', join: 'round' };
const SHADOW = { color: 0x000000, alpha: 0.18 };

export function drawRoom() {
  if (art['level1/bg']) return background('level1/bg');
  const g = new Graphics();
  // wall + soft stripes
  g.rect(0, 0, 720, 900).fill(0xf1d6ad);
  for (let x = 30; x < 720; x += 70) g.rect(x, 0, 22, 900).fill({ color: 0xe6c697, alpha: 0.6 });
  // floor + boards
  g.rect(0, 880, 720, 400).fill(0xb07a52);
  for (let y = 940; y < 1280; y += 70) g.moveTo(0, y).lineTo(720, y).stroke({ width: 3, color: 0x8e5f3e, alpha: 0.6 });
  // skirting board
  g.rect(0, 870, 720, 22).fill(0x8a5a3b);
  return g;
}

// Headboard and pillow (behind the frog)
export function drawBedBack() {
  if (art['level1/bed-back']) return fit('level1/bed-back', { width: 430, x: 380, y: 800 });
  const g = new Graphics();
  g.roundRect(178, 608, 420, 210, 40).fill(SHADOW);
  g.roundRect(170, 600, 420, 210, 40).fill(0x8a5a3b).stroke(LINE);
  g.roundRect(200, 630, 360, 40, 16).fill(0x9f6b48);
  g.ellipse(380, 735, 130, 44).fill(0xf6eedf).stroke(LINE);
  return g;
}

// Mattress front + legs (in front of the frog's feet)
export function drawBedFront() {
  if (art['level1/bed-front']) return fit('level1/bed-front', { width: 490, x: 380, y: 935 });
  const g = new Graphics();
  g.ellipse(390, 935, 270, 26).fill(SHADOW);
  g.rect(160, 880, 26, 50).fill(0x6e452c).stroke(LINE);
  g.rect(574, 880, 26, 50).fill(0x6e452c).stroke(LINE);
  g.roundRect(140, 775, 480, 125, 22).fill(0xefe3cc).stroke(LINE);
  return g;
}

export function createBlanket() {
  const blanket = new Container();
  if (art['level1/blanket']) {
    blanket.addChild(fit('level1/blanket', { width: 470, ay: 0, y: -25 }));
    blanket.hitArea = new Rectangle(-240, -30, 480, 220);
    return blanket;
  }
  const g = new Graphics();
  g.roundRect(-226, 6, 452, 150, 32).fill(SHADOW);
  g.roundRect(-230, 0, 460, 150, 32).fill(0x7aa2c9).stroke(LINE);
  // patchwork squares
  for (let i = 0; i < 4; i++) {
    g.rect(-190 + i * 100, 30, 70, 70).fill({ color: i % 2 ? 0xf2c66d : 0xe98f8f, alpha: 0.75 });
  }
  g.moveTo(-225, 20).lineTo(225, 20).stroke({ width: 4, color: 0xffffff, alpha: 0.5 });
  blanket.addChild(g);
  // a bigger touch area so it's easy to grab with a finger
  blanket.hitArea = new Rectangle(-240, -20, 480, 190);
  return blanket;
}

export function createWindow() {
  const win = new Container();
  win.eventMode = 'static';
  win.cursor = 'pointer';
  win.hitArea = new Rectangle(-70, -10, 390, 310);

  if (art['shared/window-closed']) {
    // your two drawings, swapped when it opens (bottom of the sill at y = 292)
    const closed = fit('shared/window-closed', { width: 260, x: 125, y: 292 });
    const open = fit('shared/window-open', { width: 260, x: 125, y: 292 });
    open.visible = false;
    win.addChild(closed, open);
    win.setOpen = (isOpen) => {
      closed.visible = !isOpen;
      open.visible = isOpen;
    };
    return win;
  }

  const frame = new Graphics();
  frame.roundRect(-14, 268, 278, 24, 6).fill(0x8a5a3b).stroke(LINE); // sill
  frame.roundRect(0, 0, 250, 280, 12).fill(0x8a5a3b).stroke(LINE);
  frame.rect(18, 18, 214, 244).fill(0x9fd3f0);
  // little clouds and sun outside
  frame.circle(190, 60, 26).fill(0xffe27a);
  frame.ellipse(80, 90, 40, 18).ellipse(110, 80, 30, 20).fill(0xffffff);

  const closed = new Graphics();
  closed.rect(18, 18, 214, 244).fill({ color: 0xffffff, alpha: 0.25 });
  closed.rect(117, 18, 16, 244).fill(0x8a5a3b);
  closed.rect(18, 132, 214, 16).fill(0x8a5a3b);
  closed.moveTo(40, 60).lineTo(80, 30).stroke({ width: 5, color: 0xffffff, alpha: 0.7 });

  const open = new Graphics();
  // window panes swung outwards
  open.poly([0, 0, -64, 26, -64, 254, 0, 280]).fill(0xbfe3f6).stroke(LINE);
  open.poly([250, 0, 314, 26, 314, 254, 250, 280]).fill(0xbfe3f6).stroke(LINE);
  open.visible = false;

  win.addChild(frame, closed, open);
  win.setOpen = (isOpen) => {
    closed.visible = !isOpen;
    open.visible = isOpen;
  };
  return win;
}

// Wavy lines that blow out of the open window
export function createWindLines() {
  const wind = new Container();
  for (let i = 0; i < 3; i++) {
    const line = art['shared/wind-line']
      ? fit('shared/wind-line', { width: 150, ax: 0, ay: 0.5 })
      : new Graphics()
          .moveTo(0, 0).quadraticCurveTo(40, -18, 80, 0).quadraticCurveTo(120, 18, 160, 0)
          .stroke({ width: 5, color: 0xffffff, cap: 'round' });
    line.y = i * 70;
    line.alpha = 0;
    wind.addChild(line);
  }
  return wind;
}

export function createBoombox() {
  const box = new Container(); // (0, 0) = bottom middle

  const body = new Container();
  box.bars = [];

  if (art['shared/boombox']) {
    // your boombox, with the volume-bar drawing cut into 3 bars over its little squares
    const width = 190;
    const s = width / art['shared/boombox'].width;
    body.addChild(fit('shared/boombox', { width }));
    const barsArt = art['shared/volume-bar'];
    if (barsArt) {
      const third = barsArt.width / 3;
      const barScale = (138 * s) / barsArt.width;
      for (let i = 0; i < 3; i++) {
        const tex = new Texture({ source: barsArt.source, frame: new Rectangle(barsArt.frame.x + i * third, barsArt.frame.y, third, barsArt.height) });
        const bar = new Sprite(tex);
        bar.anchor.set(0.5);
        bar.scale.set(barScale);
        bar.position.set((344 - 326) * s + (i - 1) * third * barScale, -(453 - 126.5) * s);
        bar.tint = 0x5a4a40;
        body.addChild(bar);
        box.bars.push(bar);
      }
    }
  } else {
    drawBoomboxPlaceholder(body, box);
  }

  box.body = body;
  box.addChild(body);

  box.setVolume = (level) => {
    box.bars.forEach((bar, i) => (bar.tint = i < level ? 0x9be36b : 0x5a4a40));
  };

  box.eventMode = 'static';
  box.cursor = 'pointer';
  box.hitArea = new Rectangle(-110, -150, 220, 170);
  return box;
}

function drawBoomboxPlaceholder(body, box) {
  const g = new Graphics();
  g.roundRect(-52, -128, 104, 34, 14).stroke({ width: 9, color: COLORS.outline }); // handle
  g.roundRect(-88, -104, 176, 104, 18).fill(0xd2584a).stroke(LINE);
  for (const x of [-50, 50]) {
    g.circle(x, -50, 32).fill(COLORS.outline);
    g.circle(x, -50, 15).fill(0x6b5a50);
  }
  body.addChild(g);

  // three volume bars in the middle
  for (let i = 0; i < 3; i++) {
    const bar = new Graphics().roundRect(-10, -26 - i * 22, 20, 16, 4).fill(0xffffff);
    bar.tint = 0x5a4a40;
    body.addChild(bar);
    box.bars.push(bar);
  }
}
