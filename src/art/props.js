import { Container, Graphics, Rectangle, Sprite, Text } from 'pixi.js';
import { COLORS, FONT } from '../config.js';
import { art, propSprite, fitProp, fit, background } from './art.js';

// ------------------------------------------------------------
// Placeholder drawings for props used in Levels 2–9.
// Each function returns a new Graphics/Container.
// Swap any of them for your own artwork later:
//   export function drawRadio() { return Sprite.from('assets/radio.png'); }
// ------------------------------------------------------------

export const LINE = { width: 6, color: COLORS.outline, cap: 'round', join: 'round' };
const THIN = { ...LINE, width: 4 };

// A wall + floor background
// A wall + floor background. If `image` is given and drawn, your background is used instead.
export function drawBackdrop({ wall = 0xf1d6ad, stripe = 0xe6c697, floor = 0xb07a52, floorY = 900, tiles = false, image }) {
  if (image && art[image]) return background(image);
  const g = new Graphics();
  g.rect(0, 0, 720, floorY).fill(wall);
  if (tiles) {
    for (let x = 0; x < 720; x += 60) for (let y = 0; y < floorY; y += 60) g.rect(x + 2, y + 2, 56, 56).fill({ color: stripe, alpha: 0.5 });
  } else {
    for (let x = 30; x < 720; x += 70) g.rect(x, 0, 22, floorY).fill({ color: stripe, alpha: 0.6 });
  }
  g.rect(0, floorY, 720, 1280 - floorY).fill(floor);
  for (let y = floorY + 60; y < 1280; y += 70) g.moveTo(0, y).lineTo(720, y).stroke({ width: 3, color: 0x000000, alpha: 0.12 });
  g.rect(0, floorY - 10, 720, 20).fill(0x8a5a3b);
  return g;
}

export function drawRadio() {
  if (art['shared/radio']) {
    const c = new Container();
    c.addChild(fit('shared/radio', { width: 150 }));
    c.hitArea = new Rectangle(-85, -140, 170, 150);
    return c;
  }
  const c = new Container();
  const g = new Graphics()
    .moveTo(30, -100).lineTo(60, -150).stroke(THIN)
    .roundRect(-70, -100, 140, 90, 16).fill(0x6fa8a0).stroke(LINE)
    .circle(-30, -55, 26).fill(COLORS.outline).circle(-30, -55, 12).fill(0x50605e)
    .roundRect(10, -80, 45, 22, 5).fill(0xf6e7b0).stroke(THIN)
    .circle(22, -38, 7).circle(44, -38, 7).fill(COLORS.outline);
  c.addChild(g);
  c.hitArea = new Rectangle(-85, -160, 170, 170);
  return c;
}

export function drawBird() {
  if (art['level2/bird']) return fit('level2/bird', { width: 70, ay: 0.5 });
  return new Graphics()
    .ellipse(0, 0, 30, 24).fill(0x5d9be0).stroke(LINE)
    .ellipse(-6, 4, 16, 10).fill(0x3f7cc4)
    .circle(22, -16, 16).fill(0x5d9be0).stroke(LINE)
    .circle(27, -19, 3).fill(COLORS.outline)
    .poly([36, -16, 50, -12, 36, -8]).fill(0xf2b84b)
    .moveTo(-6, 22).lineTo(-6, 34).moveTo(6, 22).lineTo(6, 34).stroke(THIN);
}

export function drawVase() {
  if (art['shared/vase']) return fit('shared/vase', { width: 40 });
  return new Graphics()
    .moveTo(-26, 0).quadraticCurveTo(-40, -40, -14, -70).lineTo(14, -70).quadraticCurveTo(40, -40, 26, 0).closePath()
    .fill(0x9cc7e8).stroke(LINE);
}

export function drawFlower() {
  if (art['shared/flower']) {
    // pinned at the bottom of the stem (in your drawing it's near the right edge),
    // so (0, 0) can go straight into a vase
    const c = new Container();
    c.addChild(fit('shared/flower', { width: 60, ax: 0.966 }));
    c.hitArea = new Rectangle(-70, -145, 85, 150);
    return c;
  }
  const c = new Container();
  const g = new Graphics().moveTo(0, 0).quadraticCurveTo(-8, -40, 0, -80).stroke({ ...LINE, color: 0x4f8a3c });
  g.ellipse(-12, -40, 12, 6).fill(0x6fbf5a);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    g.circle(Math.cos(a) * 14, -92 + Math.sin(a) * 14, 11).fill(0xf28aa0).stroke(THIN);
  }
  g.circle(0, -92, 9).fill(0xffd84a);
  c.addChild(g);
  c.hitArea = new Rectangle(-40, -130, 80, 135);
  return c;
}

export function drawBowl() {
  if (art.bowl) return fitProp('bowl', 115);
  return new Graphics()
    .ellipse(0, -36, 52, 12).fill(0xe8a33d)
    .moveTo(-56, -36).quadraticCurveTo(0, 30, 56, -36).closePath().fill(0xf4efe4).stroke(LINE)
    .rect(-40, -18, 80, 8).fill(0x9cc7e8);
}

export function drawSoupPuddle() {
  if (art['level2/soup-puddle']) return fit('level2/soup-puddle', { width: 170, ay: 0.5 });
  return new Graphics().ellipse(0, 0, 80, 18).fill({ color: 0xe8a33d, alpha: 0.85 }).ellipse(-50, 8, 22, 8).fill({ color: 0xe8a33d, alpha: 0.85 });
}

export function drawTableTop() {
  if (art['level2/table-top']) return fit('level2/table-top', { width: 470, ay: 0.3, y: -10 });
  return new Graphics().roundRect(-230, -18, 460, 30, 10).fill(0xd2584a).stroke(LINE)
    .rect(-226, -10, 452, 6).fill({ color: 0xffffff, alpha: 0.4 });
}

export function drawTableLeg() {
  if (art['level2/table-base']) return fit('level2/table-base', { width: 150, ay: 0, y: -15 });
  return new Graphics().rect(-14, 0, 28, 160).fill(0x8a5a3b).stroke(LINE).roundRect(-60, 150, 120, 20, 8).fill(0x8a5a3b).stroke(LINE);
}

export function drawUmbrellaTop() {
  // (0, 0) is where the handle's top goes: the canopy sits down over the shaft,
  // so the top bit of the handle is hidden under the fabric
  if (art['shared/umbrella-top']) return fit('shared/umbrella-top', { width: 310, ay: 0.45, x: -8 });
  const g = new Graphics()
    .moveTo(-150, 0).quadraticCurveTo(0, -150, 150, 0)
    .quadraticCurveTo(125, -18, 100, 0).quadraticCurveTo(75, -18, 50, 0).quadraticCurveTo(25, -18, 0, 0)
    .quadraticCurveTo(-25, -18, -50, 0).quadraticCurveTo(-75, -18, -100, 0).quadraticCurveTo(-125, -18, -150, 0)
    .closePath().fill(0xe86f6f).stroke(LINE);
  g.moveTo(0, -75).lineTo(0, -95).stroke(LINE);
  g.moveTo(-60, -50).quadraticCurveTo(-40, -30, -50, 0).moveTo(60, -50).quadraticCurveTo(40, -30, 50, 0).stroke({ ...THIN, alpha: 0.4 });
  return g;
}

export function drawUmbrellaHandle() {
  if (art['shared/umbrella-handle']) return fit('shared/umbrella-handle', { height: 215, ax: 0.25, ay: 0 });
  return new Graphics()
    .moveTo(0, 0).lineTo(0, 170).stroke({ ...LINE, width: 8 })
    .moveTo(0, 170).quadraticCurveTo(0, 200, -22, 198).stroke({ ...LINE, width: 10, color: 0x8a5a3b });
}

export function drawRainCloud() {
  if (art['shared/rain-cloud']) {
    const c = new Container();
    c.addChild(fit('shared/rain-cloud', { width: 200, ay: 0.5 }));
    c.hitArea = new Rectangle(-100, -70, 200, 130);
    return c;
  }
  const c = new Container();
  const g = new Graphics()
    .circle(-50, 10, 36).circle(0, -12, 48).circle(52, 8, 36).fill(0x6f7a90).stroke(LINE)
    .rect(-70, 10, 140, 34).fill(0x6f7a90)
    .moveTo(-86, 44).lineTo(86, 44).stroke(LINE);
  c.addChild(g);
  c.hitArea = new Rectangle(-100, -70, 200, 130);
  return c;
}

export function drawPuddle() {
  if (art['level3/puddle']) {
    const c = new Container();
    c.addChild(fit('level3/puddle', { width: 240, ay: 0.5 }));
    c.hitArea = new Rectangle(-120, -40, 240, 70);
    return c;
  }
  const c = new Container();
  c.addChild(new Graphics().ellipse(0, 0, 110, 24).fill(0x7fb9e6).stroke(THIN).ellipse(-30, -4, 34, 6).fill({ color: 0xffffff, alpha: 0.5 }));
  c.hitArea = new Rectangle(-120, -40, 240, 70);
  return c;
}

export function drawRouter() {
  if (art['shared/router']) {
    const c = new Container();
    const s = 150 / art['shared/router'].width;
    c.addChild(fit('shared/router', { width: 150 }));
    c.lights = [];
    if (art['shared/router-light']) {
      // your three little lights, tinted green (on) or red (off)
      // the dots in router-light.png are spaced exactly like the 3 rings on the router (centre 245, 325)
      const light = fit('shared/router-light', { width: art['shared/router-light'].width * s, ay: 0.5, x: (245 - 242) * s, y: -(385 - 325) * s });
      light.tint = 0x6fdc6f;
      c.addChild(light);
      c.lights.push(light);
    }
    c.waves = art['shared/wifi-waves'] ? fit('shared/wifi-waves', { width: 110, y: -125 }) : new Graphics();
    c.addChild(c.waves);
    c.hitArea = new Rectangle(-90, -190, 180, 200);
    return c;
  }
  const c = new Container();
  const g = new Graphics()
    .moveTo(-40, -50).lineTo(-50, -100).moveTo(40, -50).lineTo(50, -100).stroke(LINE)
    .roundRect(-70, -55, 140, 55, 12).fill(0xf4efe4).stroke(LINE);
  c.addChild(g);
  c.lights = [];
  for (let i = 0; i < 3; i++) {
    const light = new Graphics().circle(-30 + i * 30, -27, 7).fill(0xffffff);
    light.tint = 0x6fdc6f;
    c.addChild(light);
    c.lights.push(light);
  }
  c.waves = new Graphics()
    .arc(0, -110, 30, -Math.PI * 0.8, -Math.PI * 0.2).stroke(THIN)
    .arc(0, -110, 50, -Math.PI * 0.8, -Math.PI * 0.2).stroke(THIN);
  c.addChild(c.waves);
  c.hitArea = new Rectangle(-90, -160, 180, 170);
  return c;
}

export function drawPhone() {
  if (art['level4/phone-base']) {
    const c = new Container();
    c.addChild(fit('level4/phone-base', { width: 130 }));
    c.receiver = new Container(); // rests at (0, 0) so it can be lifted and put back
    if (art['level4/phone-receiver']) c.receiver.addChild(fit('level4/phone-receiver', { width: 145, y: -88 }));
    c.addChild(c.receiver);
    c.hitArea = new Rectangle(-80, -130, 160, 140);
    return c;
  }
  const c = new Container();
  const g = new Graphics()
    .roundRect(-60, -60, 120, 60, 14).fill(0xd2584a).stroke(LINE)
    .circle(0, -32, 18).fill(0xf4efe4).stroke(THIN);
  c.addChild(g);
  c.receiver = new Graphics().roundRect(-70, -90, 140, 28, 14).fill(0xd2584a).stroke(LINE);
  c.addChild(c.receiver);
  c.hitArea = new Rectangle(-80, -110, 160, 120);
  return c;
}

export function drawSmallTable() {
  if (art['shared/small-table']) return fit('shared/small-table', { width: 170, ay: 0.06 });
  return new Graphics().roundRect(-80, 0, 160, 20, 6).fill(0x9f6b48).stroke(LINE).rect(-60, 20, 16, 110).rect(44, 20, 16, 110).fill(0x8a5a3b);
}

export function drawDoor() {
  if (art['shared/door']) {
    const c = new Container();
    const height = 440;
    const width = (height * art['shared/door'].width) / art['shared/door'].height;
    c.addChild(fit('shared/door-frame', { height, ax: 0, ay: 0, x: -35, y: -10 }));
    // the door swings from its left edge (hinge)
    c.panel = new Container();
    c.panel.position.set(-35, -10);
    c.panel.addChild(fit('shared/door', { height, ax: 0, ay: 0 }));
    c.addChild(c.panel);
    c.hitArea = new Rectangle(-35, -10, width, height);
    return c;
  }
  const c = new Container();
  c.addChild(new Graphics().rect(-10, -10, 190, 440).fill(0x6e452c)); // dark doorway behind
  c.panel = new Graphics()
    .rect(0, 0, 170, 420).fill(0xa06a45).stroke(LINE)
    .roundRect(20, 25, 130, 150, 8).roundRect(20, 210, 130, 180, 8).stroke({ ...THIN, alpha: 0.5 })
    .circle(145, 220, 10).fill(0xf2c66d).stroke(THIN);
  c.addChild(c.panel);
  c.hitArea = new Rectangle(0, 0, 170, 420);
  return c;
}

export function drawBox() {
  if (art['level4/box']) return fit('level4/box', { width: 160 });
  return new Graphics()
    .rect(-70, -100, 140, 100).fill(0xc9935a).stroke(LINE)
    .rect(-70, -100, 140, 20).fill(0xb07a42).stroke(THIN)
    .rect(-12, -100, 24, 100).fill({ color: 0xf2dd8c, alpha: 0.8 });
}

export function drawBubbleWrap() {
  if (art['level4/bubble-wrap']) return fit('level4/bubble-wrap', { width: 120, ay: 0.5 });
  const g = new Graphics().roundRect(-60, -40, 120, 80, 8).fill({ color: 0xe8f6ff, alpha: 0.9 }).stroke(THIN);
  for (let x = -45; x <= 45; x += 22) for (let y = -25; y <= 25; y += 22) g.circle(x, y, 8).stroke({ width: 2, color: 0x7fb9e6 });
  return g;
}

export function drawHandheld() {
  if (art['level4/handheld']) {
    const c = new Container();
    const width = 125;
    const s = width / art['level4/handheld'].width;
    c.addChild(fit('level4/handheld', { width, ay: 0.5 }));
    if (art['level4/handheld-blankscreen']) {
      // the dead screen, shown when the Wi-Fi goes off
      c.blank = fit('level4/handheld-blankscreen', { width: art['level4/handheld-blankscreen'].width * s, ay: 0.5, x: (325 - 302) * s, y: (233 - 254) * s });
      c.blank.visible = false;
      c.addChild(c.blank);
    }
    return c;
  }
  return new Graphics()
    .roundRect(-55, -32, 110, 64, 14).fill(0x8a7fd0).stroke(LINE)
    .roundRect(-28, -22, 56, 40, 6).fill(0x9ff0b8).stroke(THIN)
    .circle(-42, 0, 6).circle(42, -6, 5).circle(42, 8, 5).fill(COLORS.outline);
}

export function drawStool() {
  if (art['level4/stool']) return fit('level4/stool', { width: 170, ay: 0.06, y: -20 });
  return new Graphics()
    .roundRect(-80, -20, 160, 24, 10).fill(0xd2584a).stroke(LINE)
    .moveTo(-60, 4).lineTo(-70, 120).moveTo(60, 4).lineTo(70, 120).stroke({ ...LINE, width: 10 });
}

export function drawShelf(width = 200) {
  if (art['shared/shelf']) return fit('shared/shelf', { width: width * 1.1, ay: 0.08 });
  return new Graphics().rect(-width / 2, 0, width, 18).fill(0x9f6b48).stroke(LINE);
}

export function drawTree() {
  if (art['shared/tree']) {
    const c = new Container();
    const height = 400;
    const width = (height * art['shared/tree'].width) / art['shared/tree'].height;
    c.addChild(fit('shared/tree', { height, y: 35 }));
    c.lights = [];
    if (art['shared/tree-light']) {
      // your string of lights, laid over the tree
      // lined up so each strand starts and ends on the edges of the branches
      // (measured on your drawings: the lights' top-left corner sits at 192, 440 on the tree,
      // and they're 94% of their own size compared to the tree)
      const tw = art['shared/tree'].width;
      const th = art['shared/tree'].height;
      const lights = fit('shared/tree-light', {
        width: (art['shared/tree-light'].width * 0.94 * width) / tw,
        ax: 0,
        ay: 0,
        x: -width / 2 + (192 / tw) * width,
        y: 35 - height + (440 / th) * height,
      });
      lights.tint = 0xfff1a8;
      c.addChild(lights);
      c.lights.push(lights);
    }
    c.hitArea = new Rectangle(-width / 2, -height + 35, width, height);
    return c;
  }
  const c = new Container();
  const g = new Graphics()
    .rect(-20, -20, 40, 50).fill(0x7a4e2d).stroke(LINE)
    .poly([0, -330, 110, -170, -110, -170]).poly([0, -260, 140, -80, -140, -80]).poly([0, -180, 160, -10, -160, -10])
    .fill(0x4f8a3c).stroke(LINE)
    .poly([0, -370, 12, -340, 44, -340, 18, -322, 28, -292, 0, -310, -28, -292, -18, -322, -44, -340, -12, -340]).fill(0xffd84a).stroke(THIN);
  c.addChild(g);
  c.lights = [];
  const spots = [[-40, -200], [40, -230], [-70, -120], [10, -150], [80, -110], [-100, -40], [-20, -60], [60, -40], [120, -30], [0, -280]];
  const colors = [0xff6b6b, 0xffd84a, 0x6fdc6f, 0x7fb9e6];
  spots.forEach(([x, y], i) => {
    const light = new Graphics().circle(x, y, 10).fill(0xffffff).stroke({ width: 3, color: COLORS.outline });
    light.tint = colors[i % colors.length];
    c.addChild(light);
    c.lights.push(light);
  });
  c.hitArea = new Rectangle(-170, -380, 340, 420);
  return c;
}

export function drawGift() {
  if (art['level5/gift']) return fit('level5/gift', { width: 130 });
  return new Graphics()
    .rect(-70, -110, 140, 110).fill(0x9cc7e8).stroke(LINE)
    .rect(-12, -110, 24, 110).rect(-70, -66, 140, 22).fill(0xd2453a)
    .ellipse(-24, -122, 24, 14).ellipse(24, -122, 24, 14).fill(0xd2453a).stroke(THIN)
    .circle(0, -118, 9).fill(0xd2453a).stroke(THIN);
}

export function drawJackInBox() {
  if (art['level5/jack-in-box']) return fit('level5/jack-in-box', { width: 95 });
  return new Graphics()
    .rect(-40, -70, 80, 70).fill(0xf2c66d).stroke(LINE)
    .poly([-40, -70, -20, -90, 60, -90, 40, -70]).fill(0xe0a83a).stroke(THIN)
    .circle(-18, -38, 10).fill(0xd2453a).circle(16, -24, 8).fill(0x7fb9e6);
}

export function drawJackFace() {
  if (art['level5/jack-pop']) return fit('level5/jack-pop', { height: 220 });
  return new Graphics()
    .moveTo(0, 0).lineTo(-14, -30).lineTo(14, -60).lineTo(-14, -90).lineTo(0, -110).stroke({ ...LINE, width: 5 })
    .circle(0, -140, 34).fill(0xffffff).stroke(LINE)
    .circle(-12, -146, 5).circle(12, -146, 5).fill(COLORS.outline)
    .circle(0, -132, 8).fill(0xd2453a)
    .poly([-34, -164, 0, -210, 34, -164]).fill(0xd2453a).stroke(THIN);
}

export function drawCoal() {
  if (art['level5/coal']) return fit('level5/coal', { width: 85 });
  return new Graphics().poly([-30, 0, -36, -26, -12, -44, 22, -40, 38, -18, 30, 0]).fill(0x333333).stroke(LINE)
    .ellipse(-8, -26, 8, 4).fill({ color: 0xffffff, alpha: 0.3 });
}

export function drawSocksProp() {
  if (art['level5/socks-gift']) return fit('level5/socks-gift', { width: 90 });
  const g = new Graphics();
  for (const dx of [-20, 20]) {
    g.moveTo(dx - 14, -60).lineTo(dx + 14, -60).lineTo(dx + 14, -16).quadraticCurveTo(dx + 14, 0, dx + 34, 0)
      .lineTo(dx + 34, 0).quadraticCurveTo(dx + 34, 18, dx, 16).lineTo(dx - 14, 10).closePath().fill(0x7fbf7f).stroke(THIN);
    g.rect(dx - 14, -52, 28, 8).fill(0xd2453a);
  }
  return g;
}

// Where the blank canvas is on your easel drawing (in easel pixels)
export const EASEL_CANVAS = { x: 427, y: 463, width: 639, height: 722 };

export function drawEasel() {
  // your easel: pinned at the top middle; its blank canvas is where the painting goes
  if (art['level6/easel']) {
    // sized so its blank canvas is about as big as the painting (300 wide)
    const scale = 312 / EASEL_CANVAS.width;
    const easel = fit('level6/easel', { width: art['level6/easel'].width * scale, ay: 0 });
    // where the middle of the canvas ends up, measured from the easel's top middle
    easel.canvasCentre = {
      x: (EASEL_CANVAS.x - art['level6/easel'].width / 2) * scale,
      y: EASEL_CANVAS.y * scale,
    };
    return easel;
  }
  return new Graphics()
    .moveTo(0, -20).lineTo(-110, 420).moveTo(0, -20).lineTo(110, 420).moveTo(0, -20).lineTo(0, 420).stroke({ ...LINE, width: 12, color: 0x8a5a3b });
}


// The painting: container with a pristine landscape + layers for the ruined versions
export function drawPainting() {
  if (art['level6/painting']) {
    // your painting + the three ways it gets ruined (all centred, 300 wide)
    const c = new Container();
    c.base = fit('level6/painting', { width: 300, ay: 0.5 });
    c.addChild(c.base);
    c.smear = art['level6/painting-smear'] ? fit('level6/painting-smear', { width: 292, ay: 0.5 }) : new Graphics();
    c.drips = art['level6/painting-drips'] ? fit('level6/painting-drips', { width: 302, ay: 0.5 }) : new Graphics();
    // the sad scribble goes straight onto the easel's own blank canvas
    // (the level hides the nice painting while the scribble is showing)
    c.scribble = new Container();
    if (art['level6/painting-scribble']) c.scribble.addChild(fit('level6/painting-scribble', { width: 268, ay: 0.5 }));
    [c.smear, c.drips, c.scribble].forEach((layer) => {
      layer.visible = false;
      c.addChild(layer);
    });
    return c;
  }
  const c = new Container();
  c.addChild(new Graphics().rect(-150, -120, 300, 240).fill(0xfdf6e3).stroke({ ...LINE, width: 8, color: 0x8a5a3b }));
  c.addChild(
    new Graphics()
      .rect(-140, -110, 280, 140).fill(0xa8d8f0)
      .circle(80, -60, 26).fill(0xffd84a)
      .moveTo(-140, 40).quadraticCurveTo(-70, -40, 0, 30).quadraticCurveTo(70, -30, 140, 30).lineTo(140, 110).lineTo(-140, 110).closePath().fill(0x7ec26b)
      .rect(-70, 20, 8, 40).fill(0x7a4e2d).circle(-66, 10, 22).fill(0x4f8a3c),
  );
  c.smear = new Graphics()
    .moveTo(-40, -20).quadraticCurveTo(10, 30, 60, -10).quadraticCurveTo(80, 40, 20, 60).quadraticCurveTo(-40, 50, -40, -20)
    .fill({ color: 0x7a4e9a, alpha: 0.75 })
    .circle(10, 10, 10).fill(0xd2453a).circle(6, 8, 3).fill(COLORS.outline);
  c.drips = new Graphics();
  [[-110, 0x7ec26b], [-60, 0xa8d8f0], [-10, 0xffd84a], [40, 0x7ec26b], [90, 0xa8d8f0]].forEach(([x, color]) => {
    c.drips.roundRect(x, -80, 18, 200, 9).fill({ color, alpha: 0.85 });
  });
  c.scribble = new Graphics()
    .rect(-140, -110, 280, 220).fill(0xfdf6e3)
    .moveTo(-90, 40).lineTo(-40, -30).lineTo(0, 30).lineTo(50, -40).lineTo(90, 20).stroke({ ...LINE, color: 0x6d6875 })
    .circle(-60, -60, 14).stroke({ ...THIN, color: 0x6d6875 });
  [c.smear, c.drips, c.scribble].forEach((layer) => {
    layer.visible = false;
    c.addChild(layer);
  });
  return c;
}

// His paint palette, with a hidden "watery" layer for when you pour water in
export function drawPalette() {
  const c = new Container();
  if (art.palette) {
    c.addChild(fitProp('palette', 150));
  } else {
    c.addChild(
      new Graphics()
        .ellipse(0, -30, 90, 32).fill(0xd9a066).stroke(LINE)
        .ellipse(-50, -30, 12, 9).fill(0xb07a52)
        .circle(-10, -46, 11).fill(0xd2453a).circle(20, -44, 11).fill(0xffd84a)
        .circle(48, -32, 11).fill(0x5d9be0).circle(18, -18, 11).fill(0x7ec26b).circle(-14, -16, 10).fill(0x7a4e9a),
    );
  }
  c.water = new Graphics().ellipse(0, -30, 80, 26).fill({ color: 0x7fb9e6, alpha: 0.55 });
  c.water.visible = false;
  c.addChild(c.water);
  c.hitArea = new Rectangle(-100, -70, 200, 80);
  return c;
}

// Shower curtain, pinned at its TOP-RIGHT corner.
// Set curtain.amount to open/close it:
//   your drawing = 1 (bunched up, open). Bigger numbers pull it out to the left,
//   so the pleats unfold across the tub instead of being copied.
export function drawCurtain() {
  const c = new Container();
  const FULL = 680;
  if (art.curtain) {
    const height = 1250;
    const cloth = fit('level8/curtain', { height, ax: 1, ay: 0 });
    c.addChild(cloth);
    const width = cloth.width;
    let amount = 1;
    Object.defineProperty(c, 'amount', {
      get: () => amount,
      set: (value) => {
        amount = value;
        cloth.scale.x = value;
        c.hitArea = new Rectangle(-width * value, 0, width * value, height);
      },
    });
    c.isArt = true;
  } else {
    const g = new Graphics();
    for (let x = -FULL; x < 0; x += 68) {
      g.rect(x, 0, 68, 800).fill(Math.round(x / 68) % 2 ? 0xf2b8c6 : 0xf7d0da);
      g.moveTo(x, 0).lineTo(x, 800).stroke({ width: 2, color: 0xd99aaa });
    }
    g.rect(-FULL, 0, FULL, 800).stroke(LINE);
    for (let x = -660; x < 0; x += 68) g.circle(x + 14, 10, 8).stroke({ width: 4, color: 0x9a9aa5 });
    c.addChild(g);
    let amount = 1;
    Object.defineProperty(c, 'amount', {
      get: () => amount,
      set: (value) => {
        amount = value;
        g.scale.x = value;
        c.hitArea = new Rectangle(-FULL * value, 0, FULL * value, 820);
      },
    });
  }
  c.amount = art.curtain ? 1 : 0.3;
  return c;
}

export function drawDucky() {
  const c = new Container();
  if (art.ducky) {
    c.addChild(fitProp('ducky', 120));
  } else {
    c.addChild(
      new Graphics()
        .ellipse(0, -28, 46, 28).fill(0xffd84a).stroke(LINE)
        .circle(22, -66, 24).fill(0xffd84a).stroke(LINE)
        .poly([42, -66, 66, -60, 42, -54]).fill(0xf28a3d).stroke({ ...LINE, width: 3 })
        .circle(28, -72, 4).fill(COLORS.outline)
        .ellipse(-12, -32, 20, 10).fill(0xf2c235),
    );
  }
  c.hitArea = new Rectangle(-60, -100, 130, 105);
  return c;
}

export function drawLadybug() {
  if (art['level6/ladybug']) {
    const c = new Container();
    c.addChild(fit('level6/ladybug', { width: 52, ay: 0.5 }));
    c.hitArea = new Rectangle(-40, -40, 80, 80);
    return c;
  }
  const c = new Container();
  c.addChild(
    new Graphics()
      .circle(0, -16, 10).fill(COLORS.outline)
      .circle(0, 4, 18).fill(0xd2453a).stroke(THIN)
      .moveTo(0, -12).lineTo(0, 22).stroke(THIN)
      .circle(-8, 0, 4).circle(8, 6, 4).circle(-6, 14, 3).fill(COLORS.outline),
  );
  c.hitArea = new Rectangle(-40, -40, 80, 80);
  return c;
}

export function drawWaterGlass() {
  if (art['level6/water-glass']) {
    const c = new Container();
    c.addChild(fit('level6/water-glass', { width: 62 }));
    c.hitArea = new Rectangle(-50, -110, 100, 120);
    return c;
  }
  const c = new Container();
  c.addChild(
    new Graphics()
      .poly([-30, -90, 30, -90, 24, 0, -24, 0]).fill({ color: 0xe8f6ff, alpha: 0.8 }).stroke(LINE)
      .poly([-27, -55, 27, -55, 24, -4, -24, -4]).fill({ color: 0x7fb9e6, alpha: 0.8 }),
  );
  c.hitArea = new Rectangle(-50, -110, 100, 120);
  return c;
}

export function drawBrush() {
  if (art['level6/brush']) {
    const c = new Container();
    c.addChild(fit('level6/brush', { height: 140 }));
    c.hitArea = new Rectangle(-30, -140, 60, 150);
    return c;
  }
  const c = new Container();
  c.addChild(
    new Graphics()
      .moveTo(0, 0).lineTo(0, -90).stroke({ ...LINE, width: 10, color: 0x8a5a3b })
      .rect(-7, -110, 14, 22).fill(0xc0c0c0).stroke(THIN)
      .poly([-7, -110, 7, -110, 0, -134]).fill(0x7a4e9a).stroke(THIN),
  );
  c.hitArea = new Rectangle(-30, -140, 60, 150);
  return c;
}

// Beret and shower cap: pinned at their bottom middle (where they sit on his head)
export function drawBeretProp() {
  const c = new Container();
  if (art.beret) c.addChild(propSprite('beret', 0.45));
  else c.addChild(new Graphics().ellipse(0, -22, 70, 22).fill(0xc0392b).stroke(LINE).circle(0, -48, 8).fill(0xc0392b).stroke(THIN));
  c.hitArea = new Rectangle(-90, -70, 180, 80);
  return c;
}

export function drawPotPlant() {
  if (art['level9/pot-plant']) return fit('level9/pot-plant', { width: 115 });
  return new Graphics()
    .ellipse(0, -110, 50, 40).ellipse(-40, -80, 36, 28).ellipse(40, -80, 36, 28).fill(0x4f8a3c).stroke(LINE)
    .poly([-50, -60, 50, -60, 38, 0, -38, 0]).fill(0xd2803d).stroke(LINE);
}

export function drawCat() {
  if (art['level7/cat']) {
    const c = new Container();
    const s = 260 / art['level7/cat'].width;
    c.body = fit('level7/cat', { width: 260, x: 10, y: 5 });
    // eyes sit in the empty space on your cat's face
    const eye = { x: 10 + (425 - art['level7/cat'].width / 2) * s, y: 5 - (art['level7/cat'].height - 445) * s };
    c.sleepEyes = art['level7/cat-eyes-sleep'] ? fit('level7/cat-eyes-sleep', { width: art['level7/cat-eyes-sleep'].width * s, ay: 0.5, ...eye }) : new Graphics();
    c.awakeEyes = art['level7/cat-eyes-awake'] ? fit('level7/cat-eyes-awake', { width: art['level7/cat-eyes-awake'].width * s, ay: 0.5, ...eye }) : new Graphics();
    c.awakeEyes.visible = false;
    c.addChild(c.body, c.sleepEyes, c.awakeEyes);
    return c;
  }
  const c = new Container();
  c.body = new Graphics()
    .ellipse(0, -40, 90, 45).fill(0x9a9aa5).stroke(LINE)
    .moveTo(80, -20).quadraticCurveTo(130, -10, 110, -60).stroke({ ...LINE, width: 14, color: 0x9a9aa5 })
    .circle(-70, -60, 38).fill(0x9a9aa5).stroke(LINE)
    .poly([-100, -84, -96, -120, -76, -94]).poly([-62, -96, -46, -124, -40, -86]).fill(0x9a9aa5).stroke(THIN);
  c.sleepEyes = new Graphics().moveTo(-90, -62).quadraticCurveTo(-82, -54, -74, -62).moveTo(-62, -64).quadraticCurveTo(-54, -56, -46, -64).stroke(THIN);
  c.awakeEyes = new Graphics().circle(-82, -64, 9).circle(-54, -66, 9).fill(0xf2e34b).stroke(THIN).rect(-84, -72, 4, 16).rect(-56, -74, 4, 16).fill(COLORS.outline);
  c.awakeEyes.visible = false;
  c.addChild(c.body, c.sleepEyes, c.awakeEyes);
  return c;
}

export function drawCushion() {
  if (art['level7/cushion']) return fit('level7/cushion', { width: 285, ay: 0.55 });
  return new Graphics().ellipse(0, 0, 130, 30).fill(0xd9826b).stroke(LINE);
}

export function drawMixer() {
  if (art['level7/mixer']) {
    const c = new Container();
    const s = 160 / art['level7/mixer'].height;
    c.addChild(fit('level7/mixer', { height: 160 }));
    // the light goes over the round white knob on the mixer's head (at 478, 110 in your drawing)
    c.light = art['level7/mixer-light']
      ? fit('level7/mixer-light', { width: art['level7/mixer-light'].width * s, ay: 0.5, x: (478 - art['level7/mixer'].width / 2) * s, y: (110 - art['level7/mixer'].height) * s })
      : new Graphics();
    c.light.tint = 0x555555;
    c.addChild(c.light);
    c.hitArea = new Rectangle(-75, -165, 150, 175);
    return c;
  }
  const c = new Container();
  c.addChild(
    new Graphics()
      .roundRect(-50, -20, 100, 20, 6).fill(0x7fb9e6).stroke(LINE)
      .rect(-40, -140, 26, 120).fill(0x7fb9e6).stroke(LINE)
      .roundRect(-40, -150, 100, 50, 18).fill(0x7fb9e6).stroke(LINE)
      .moveTo(30, -100).lineTo(30, -60).stroke({ ...LINE, width: 5 })
      .poly([10, -60, 50, -60, 40, -20, 20, -20]).fill(0xd0d0d8).stroke(THIN),
  );
  c.light = new Graphics().circle(-27, -60, 7).fill(0xffffff);
  c.light.tint = 0x555555;
  c.addChild(c.light);
  c.hitArea = new Rectangle(-60, -160, 130, 170);
  return c;
}

export function drawCookieJar() {
  if (art['level7/cookie-jar']) return fit('level7/cookie-jar', { height: 135 });
  return new Graphics()
    .roundRect(-50, -110, 100, 110, 20).fill({ color: 0xe8f6ff, alpha: 0.8 }).stroke(LINE)
    .roundRect(-40, -130, 80, 24, 8).fill(0xd2803d).stroke(THIN)
    .circle(-15, -40, 18).circle(18, -55, 16).fill(0xc9935a).stroke(THIN);
}

export function drawCookie() {
  if (art['level7/cookie']) return fit('level7/cookie', { width: 32, ay: 0.5 });
  return new Graphics().circle(0, 0, 16).fill(0xc9935a).stroke(THIN).circle(-5, -4, 3).circle(6, 3, 3).fill(0x5a3b22);
}

export function drawBoard(loud = false) {
  const c = new Container();
  if (art['level7/board']) {
    // your plank, running front-to-back in perspective (70 wide = one of his steps)
    c.addChild(fit('level7/board', { width: 70, ay: 0.5 }));
    c.hitArea = new Rectangle(-40, -125, 80, 250);
  } else {
    c.addChild(new Graphics().roundRect(-48, -14, 96, 28, 6).fill(0xc08a5f).stroke(LINE).moveTo(-30, 0).lineTo(30, 0).stroke({ width: 2, color: 0x8e5f3e }));
    c.hitArea = new Rectangle(-55, -30, 110, 60);
  }
  c.loud = loud;
  c.isArt = !!art['level7/board'];
  return c;
}

export function drawCarpet() {
  const c = new Container();
  if (art['shared/carpet-flat']) {
    c.flat = fit('shared/carpet-flat', { width: 210, ay: 0.5 });
    c.folded = art['shared/carpet-folded'] ? fit('shared/carpet-folded', { width: 196, ay: 0.5, x: -7, y: -4 }) : new Graphics();
    c.isArt = true;
  } else {
    c.flat = new Graphics().roundRect(-90, -16, 180, 32, 8).fill(0x7aa2c9).stroke(LINE).rect(-70, -6, 140, 12).fill({ color: 0xf2c66d, alpha: 0.8 });
    c.folded = new Graphics()
      .roundRect(-90, -16, 120, 32, 8).fill(0x7aa2c9).stroke(LINE)
      .poly([30, -16, 90, -60, 100, -30, 30, 16]).fill(0x5d86ad).stroke(LINE);
  }
  c.folded.visible = false;
  c.addChild(c.flat, c.folded);
  c.hitArea = new Rectangle(-110, -70, 220, 100);
  return c;
}

export function drawTub() {
  if (art['level8/tub']) return fit('level8/tub', { width: 570, ay: 0, y: -195 });
  return new Graphics()
    .moveTo(-260, -150).lineTo(260, -150).quadraticCurveTo(250, 30, 180, 40).lineTo(-180, 40).quadraticCurveTo(-250, 30, -260, -150).closePath()
    .fill(0xf4efe4).stroke(LINE)
    .roundRect(-270, -165, 540, 26, 13).fill(0xffffff).stroke(LINE)
    .moveTo(-180, 40).lineTo(-200, 80).moveTo(180, 40).lineTo(200, 80).stroke({ ...LINE, width: 12, color: 0xd0a040 });
}

export function drawBubbles() {
  const c = new Container();
  const spots = [[-220, -170], [-170, -185], [-110, -175], [-60, -190], [60, -185], [120, -178], [175, -188], [225, -172], [-140, -205], [150, -210], [-200, -205], [200, -210]];
  // (with your tub drawing the foam is already there, so only a few loose bubbles sit on top)
  (art['level8/tub'] ? spots.filter((_, i) => i % 2 === 0) : spots).forEach(([x, y]) => {
    const size = 16 + Math.random() * 10; // little bubbles sitting on top of the foam
    const b = art['level8/bubble']
      ? fit('level8/bubble', { width: size * 2.2, ay: 0.5 })
      : new Graphics().circle(0, 0, size).fill({ color: 0xffffff, alpha: 0.9 }).stroke({ width: 3, color: 0xb9dcff });
    b.position.set(x, y);
    c.addChild(b);
  });
  c.hitArea = new Rectangle(-270, -240, 540, 100);
  return c;
}

export function drawFaucet() {
  const c = new Container();
  if (art['level8/faucet']) {
    // your spout (pipe on the left, pouring to the right) with the two taps beside it
    c.addChild(fit('level8/faucet', { height: 105, ax: 0.2 }));
    // taps stacked on the wall left of the pipe, above the bubbles
    c.hot = art['level8/tap-hot'] ? fit('level8/tap-hot', { width: 40, ay: 0.5, x: -36, y: -100 }) : new Graphics();
    c.coldHandle = new Container();
    if (art['level8/tap-cold']) c.coldHandle.addChild(fit('level8/tap-cold', { width: 44, ay: 0.5 }));
    c.coldHandle.position.set(-36, -52);
    c.coldHandle.hitArea = new Rectangle(-40, -40, 80, 80);
    c.addChild(c.hot, c.coldHandle);
    c.stream = art['level8/water-stream'] ? fit('level8/water-stream', { height: 120, ay: 0, x: 51, y: -84 }) : new Graphics();
    c.stream.visible = false;
    c.addChild(c.stream);
    return c;
  }
  c.addChild(new Graphics().roundRect(-14, -100, 28, 100, 8).fill(0xc0c0c8).stroke(LINE).roundRect(-14, -100, 70, 26, 10).fill(0xc0c0c8).stroke(LINE));
  c.hot = new Graphics().circle(-40, -110, 18).fill(0xd2453a).stroke(THIN);
  c.coldHandle = new Container();
  c.coldHandle.addChild(new Graphics().circle(0, 0, 18).fill(0x5d9be0).stroke(THIN).rect(-3, -14, 6, 28).fill(0xffffff));
  c.coldHandle.position.set(40, -130);
  c.coldHandle.hitArea = new Rectangle(-40, -40, 80, 80);
  c.addChild(c.hot, c.coldHandle);
  c.stream = new Graphics().rect(44, -74, 10, 90).fill({ color: 0x7fb9e6, alpha: 0.8 });
  c.stream.visible = false;
  c.addChild(c.stream);
  return c;
}

export function drawDrainChain() {
  const c = new Container();
  const g = new Graphics();
  for (let i = 0; i < 6; i++) g.circle(0, i * 16, 6).stroke({ width: 3, color: 0x9a9aa5 });
  g.roundRect(-16, 92, 32, 22, 8).fill(0x3b3b3b).stroke(THIN);
  c.addChild(g);
  c.hitArea = new Rectangle(-40, -10, 80, 140);
  return c;
}

export function drawShowerCapProp() {
  const c = new Container();
  if (art['shower-cap']) {
    c.addChild(propSprite('shower-cap', 0.45));
  } else {
    const g = new Graphics().ellipse(0, -30, 70, 30).fill(0xf6b8d1).stroke(LINE);
    for (let x = -60; x <= 60; x += 20) g.circle(x, -8, 7).fill(0xf6b8d1).stroke({ width: 2, color: COLORS.outline });
    c.addChild(g);
  }
  c.hitArea = new Rectangle(-90, -80, 180, 90);
  return c;
}

export function drawKey() {
  if (art['level9/key']) {
    const c = new Container();
    c.addChild(fit('level9/key', { width: 62, ay: 0.5 })); // small enough to hide behind the pot
    c.hitArea = new Rectangle(-55, -30, 110, 60);
    return c;
  }
  const c = new Container();
  c.addChild(new Graphics().circle(-26, 0, 16).stroke({ ...LINE, color: 0xe0a83a, width: 8 }).rect(-10, -4, 56, 8).rect(34, 0, 8, 16).rect(22, 0, 8, 12).fill(0xe0a83a));
  c.hitArea = new Rectangle(-50, -30, 110, 60);
  return c;
}

export function drawSign(text) {
  const c = new Container();
  const drawn = { 'keep out!': 'level9/sign-keep-out', 'only for friends': 'level9/sign-friends' }[text];
  if (art[drawn]) {
    c.addChild(fit(drawn, { height: 170, ay: 0.35 }));
    return c;
  }
  c.addChild(new Graphics().moveTo(0, 0).lineTo(0, 50).stroke({ ...LINE, color: 0x8a5a3b }).roundRect(-90, -40, 180, 50, 8).fill(0xfdf6e3).stroke(LINE));
  const t = new Text({ text, style: { fontFamily: FONT, fontSize: 24, fill: COLORS.outline } });
  t.anchor.set(0.5);
  t.y = -15;
  c.addChild(t);
  return c;
}

export function drawBlinds() {
  const g = new Graphics();
  for (let y = 0; y < 260; y += 26) g.rect(0, y, 230, 24).fill(0xe6d3a8).stroke({ width: 2, color: 0x8a5a3b });
  return g;
}

export function drawMusicNoteSmall() {
  if (art['shared/music-note']) return fit('shared/music-note', { width: 42, ay: 0.5 });
  return new Graphics().ellipse(-10, 18, 14, 10).fill(COLORS.outline).moveTo(3, 16).lineTo(3, -26).stroke(LINE).moveTo(3, -26).quadraticCurveTo(22, -18, 18, -2).stroke(LINE);
}

export function drawSnowflake() {
  if (art['level5/snowflake']) return fit('level5/snowflake', { width: 60, ay: 0.5 });
  const g = new Graphics();
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI;
    g.moveTo(Math.cos(a) * -30, Math.sin(a) * -30).lineTo(Math.cos(a) * 30, Math.sin(a) * 30);
  }
  return g.stroke({ ...LINE, color: 0x5d9be0 });
}

export function drawHeart() {
  if (art['shared/heart']) return fit('shared/heart', { width: 34, ay: 0.5 });
  return new Graphics().moveTo(0, 12).bezierCurveTo(-30, -10, -16, -34, 0, -18).bezierCurveTo(16, -34, 30, -10, 0, 12).fill(0xe86f8a).stroke(THIN);
}

export function drawLightBulb() {
  if (art['level5/hint-lightbulb']) return fit('level5/hint-lightbulb', { width: 62, ay: 0.5 });
  return new Graphics().circle(0, -10, 22).fill(0xffd84a).stroke(LINE).rect(-10, 10, 20, 14).fill(0xa0a0a0).stroke(THIN);
}

export function drawWifiIcon() {
  if (art['shared/wifi-waves']) return fit('shared/wifi-waves', { width: 70, ay: 0.5 });
  return new Graphics()
    .arc(0, 20, 14, -Math.PI * 0.8, -Math.PI * 0.2).stroke(LINE)
    .arc(0, 20, 30, -Math.PI * 0.8, -Math.PI * 0.2).stroke(LINE)
    .arc(0, 20, 46, -Math.PI * 0.8, -Math.PI * 0.2).stroke(LINE)
    .circle(0, 20, 5).fill(COLORS.outline);
}

export function drawDoorIcon() {
  if (art['shared/door']) return fit('shared/door', { height: 80, ay: 0.5 });
  return new Graphics().rect(-24, -40, 48, 80).fill(0xa06a45).stroke(LINE).circle(14, 2, 4).fill(0xf2c66d);
}

export function drawScrewIcon() {
  if (art['level3/hint-screw']) return fit('level3/hint-screw', { height: 80, ay: 0.5 });
  return new Graphics()
    .moveTo(0, -40).lineTo(0, 20).stroke({ ...LINE, width: 8 })
    .moveTo(0, 20).quadraticCurveTo(0, 44, -20, 40).stroke({ ...LINE, width: 8, color: 0x8a5a3b })
    .moveTo(-14, -20).lineTo(14, -26).moveTo(-14, -6).lineTo(14, -12).stroke(THIN);
}
