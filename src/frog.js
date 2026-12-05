import { Container, Graphics, Text, Sprite, ColorMatrixFilter } from 'pixi.js';
import gsap from 'gsap';
import { COLORS, FONT } from './config.js';
import { art, makeDrop } from './art/art.js';

// ------------------------------------------------------------
// The frog "paper puppet".
//
//   frog (moves around, squashes and stretches)
//   ├── puppet (breathes, flips left/right)
//   │   ├── body
//   │   ├── eyes slot    → sleepy / open / angry / shocked / happy
//   │   ├── mouth slot   → snore / smile / frown / scream / happy
//   │   ├── accessories  → beret, moustache, shower cap, socks, soot, bowl, soup, icicles
//   │   └── cloud        → grumpy cloud above his head
//   └── speech bubble text (frog.say)
//
// All parts are placeholder shapes for now. When your drawings are ready,
// replace a Graphics part with a Sprite, for example:
//   eyes.angry = Sprite.from('assets/frog/eyes-angry.png');
// Keep the same names and setFace() / wear() keep working.
//
// (0, 0) is the bottom middle of the frog, so he squashes from his feet.
// His eyes are at y = -130 and his mouth at y = -78 (before scaling).
// ------------------------------------------------------------

const LINE = { width: 6, color: COLORS.outline, cap: 'round', join: 'round' };

// Your 600×600 frog drawings are shown at this size
const FROG_ART = 0.45;
// Where the frog's feet are in your 600×600 drawings (y pixel)
const FEET_Y = 586;

// Shared "visual language": the body is washed towards a colour
const COLD_WASH = washFilter(0.8, 0.91, 1, 0.5); // pale icy blue = freezing
const WET_WASH = washFilter(0.45, 0.55, 0.65, 0.3); // grey-blue = soaked

// Use your drawing if it exists, otherwise the placeholder.
// slotY: the drawing is moved up/down to cancel the slot's own position.
function part(name, placeholder, slotY = 0) {
  if (!art[name]) return placeholder();
  const sprite = new Sprite(art[name]);
  sprite.scale.set(FROG_ART);
  sprite.position.set(-300 * FROG_ART, -FEET_Y * FROG_ART - slotY);
  return sprite;
}

// A hat drawing (cropped prop), sitting on top of his head
function hat(name, placeholder, y) {
  if (!art[name]) return placeholder();
  const sprite = new Sprite(art[name]);
  sprite.anchor.set(0.5, 1);
  sprite.scale.set(FROG_ART);
  sprite.position.set(HAT_X, y);
  return sprite;
}

// Hats sit a little left of centre, over the middle of his head
const HAT_X = -14;

// Where hats sit (before the frog is scaled)
export function hatY() {
  return art.body ? -195 : -170;
}

export class Frog extends Container {
  constructor() {
    super();
    this.puppet = new Container();
    this.addChild(this.puppet);

    this.body = part('body', drawBody);
    this.puppet.addChild(this.body);

    // --- eyes slot ---
    this.eyesSlot = new Container();
    this.eyesSlot.y = -130;
    const eyeY = this.eyesSlot.y;
    this.eyes = {
      sleepy: part('eyes-sleepy', drawSleepyEyes, eyeY),
      open: part('eyes-open', drawOpenEyes, eyeY),
      angry: part('eyes-angry', drawAngryEyes, eyeY),
      shocked: part('eyes-shocked', drawShockedEyes, eyeY),
      happy: part('eyes-happy', drawHappyEyes, eyeY),
    };
    Object.values(this.eyes).forEach((part) => this.eyesSlot.addChild(part));
    this.puppet.addChild(this.eyesSlot);

    // --- mouth slot ---
    this.mouthSlot = new Container();
    this.mouthSlot.y = -78;
    const mouthY = this.mouthSlot.y;
    this.mouths = {
      snore: part('mouth-snore', () => new Graphics().ellipse(0, 0, 9, 11).fill(COLORS.outline), mouthY),
      smile: part('mouth-smile', () => new Graphics().moveTo(-30, -6).quadraticCurveTo(0, 20, 30, -6).stroke(LINE), mouthY),
      frown: part('mouth-frown', () => new Graphics().moveTo(-34, 10).quadraticCurveTo(0, -14, 34, 10).stroke(LINE), mouthY),
      scream: part('mouth-scream', drawScreamMouth, mouthY),
      happy: part('mouth-happy', drawHappyMouth, mouthY),
    };
    Object.values(this.mouths).forEach((part) => this.mouthSlot.addChild(part));
    this.puppet.addChild(this.mouthSlot);

    // --- accessories (all hidden until worn) ---
    this.accessories = {
      soupLap: part('soup-lap', drawSoupLap),
      socks: part('socks', drawSocks),
      soot: part('soot', drawSoot),
      icicles: part('icicles', drawIcicles),
      moustache: part('moustache', drawMoustache),
      beret: hat('beret', drawBeret, hatY()),
      showerCap: hat('shower-cap', drawShowerCap, hatY() + 15),
      bowl: part('bowl-hat', drawBowlHat),
    };
    Object.values(this.accessories).forEach((part) => {
      part.visible = false;
      this.puppet.addChild(part);
    });

    // --- drips (used when wet) ---
    this.drips = new Container();
    for (const x of [-70, -20, 40, 85]) {
      const drop = makeDrop(0.5);
      drop.x = x;
      this.drips.addChild(drop);
    }
    this.drips.visible = false;
    this.puppet.addChild(this.drips);

    // --- grumpy cloud (shown when he's cranky, rains at the end of Level 1) ---
    this.cloud = drawCloud();
    this.cloud.y = art.body ? -290 : -265;
    this.cloud.visible = false;
    this.puppet.addChild(this.cloud);

    this.eventMode = 'static';
    this.cursor = 'pointer';

    this.setFace('sleepy', 'snore');

    // Slow breathing
    gsap.to(this.puppet.scale, { y: 1.04, duration: 1.3, repeat: -1, yoyo: true, ease: 'sine.inOut' });
  }

  // Show one eye drawing and one mouth drawing, hide the rest
  setFace(eyes, mouth) {
    for (const [name, part] of Object.entries(this.eyes)) part.visible = name === eyes;
    for (const [name, part] of Object.entries(this.mouths)) part.visible = name === mouth;
  }

  // Put on / take off an accessory: frog.wear('beret') or frog.wear('beret', false)
  wear(name, on = true) {
    this.accessories[name].visible = on;
  }

  isWearing(name) {
    return this.accessories[name].visible;
  }

  // Turn to face the other way
  flip() {
    // Always flip to a full -1 or 1. (Flipping from the *current* size used to
    // shrink him when you tapped fast: a half-finished flip is very thin!)
    this.facing = -this.facingNow();
    gsap.killTweensOf(this.puppet.scale, 'x');
    return gsap.to(this.puppet.scale, { x: this.facing, duration: 0.3, ease: 'back.inOut' });
  }

  // Which way he is facing (or turning to): 1 = right, -1 = left
  facingNow() {
    return this.facing || Math.sign(this.puppet.scale.x) || 1;
  }

  // Where a hat sits on his head, in the same space as the frog's own x/y
  hatSpot() {
    const facing = this.facingNow();
    return { x: this.x + HAT_X * facing * this.scale.x, y: this.y + hatY() * this.scale.y };
  }

  // Look to the side without turning: -1 = left, 0 = straight, 1 = right
  look(direction) {
    gsap.to(this.eyesSlot, { x: direction * 18, duration: 0.2 });
    gsap.to(this.mouthSlot, { x: direction * 8, duration: 0.2 });
  }

  // Face left (-1) or right (1)
  face(direction) {
    if (this.facingNow() !== direction) this.flip();
  }

  // A little speech bubble word above his head ("!", "?", "brr", "hmph"...)
  say(text, duration = 1.2) {
    const word = new Text({
      text,
      style: { fontFamily: FONT, fontSize: 52, fill: 0xffffff, stroke: { color: COLORS.outline, width: 8 } },
    });
    word.anchor.set(0.5);
    word.position.set(0, -250);
    this.addChild(word);
    gsap.fromTo(word.scale, { x: 0, y: 0 }, { x: 1, y: 1, duration: 0.3, ease: 'back.out(3)' });
    gsap.to(word, { y: -300, alpha: 0, delay: duration, duration: 0.4, onComplete: () => word.destroy() });
  }

  setCranky(isCranky) {
    this.cloud.visible = isCranky;
    this.cloud.rain.visible = false;
    if (isCranky) gsap.fromTo(this.cloud.scale, { x: 0, y: 0 }, { x: 1, y: 1, duration: 0.4, ease: 'back.out' });
  }

  startRain() {
    this.cloud.visible = true;
    this.cloud.rain.visible = true;
    this.cloud.rain.children.forEach((drop, i) => {
      gsap.fromTo(drop, { y: 20, alpha: 1 }, { y: 150, alpha: 0, duration: 0.6, repeat: -1, delay: i * 0.12, ease: 'power1.in' });
    });
  }

  // Cold beats wet; no wash when he's neither
  updateWash() {
    this.body.filters = this.cold ? [COLD_WASH] : this.wet ? [WET_WASH] : [];
  }

  // FREEZING look (shared by every cold moment in the game):
  // pale blue skin, icicles, shivering and a "brr".
  setCold(isCold) {
    this.cold = isCold;
    this.wear('icicles', isCold);
    this.updateWash();
    if (this.shiverTween) this.shiverTween.kill();
    this.puppet.x = 0;
    if (isCold) {
      this.shiverTween = gsap.to(this.puppet, { x: 4, duration: 0.05, repeat: -1, yoyo: true });
      this.say('brr');
    }
  }

  // SOAKED look: grey-blue skin with drips falling off him
  setWet(isWet) {
    this.wet = isWet;
    this.updateWash();
    this.drips.visible = isWet;
    this.drips.children.forEach((drop, i) => {
      gsap.killTweensOf(drop);
      if (isWet) gsap.fromTo(drop, { y: -60, alpha: 1 }, { y: 20, alpha: 0, duration: 0.8, repeat: -1, delay: i * 0.2, ease: 'power1.in' });
    });
  }
}

// ---------- placeholder drawings ----------

function drawBody() {
  const g = new Graphics();
  // feet
  g.ellipse(-62, -8, 30, 14).fill(COLORS.frogSkin).stroke(LINE);
  g.ellipse(62, -8, 30, 14).fill(COLORS.frogSkin).stroke(LINE);
  // round body
  g.ellipse(0, -95, 112, 95).fill(COLORS.frogSkin).stroke(LINE);
  // belly
  g.ellipse(0, -52, 70, 44).fill(COLORS.frogBelly);
  // little arms
  g.ellipse(-80, -48, 16, 24).fill(COLORS.frogSkin).stroke(LINE);
  g.ellipse(80, -48, 16, 24).fill(COLORS.frogSkin).stroke(LINE);
  // crayon spots
  g.circle(-60, -140, 7).fill({ color: 0x9c7445, alpha: 0.6 });
  g.circle(52, -150, 5).fill({ color: 0x9c7445, alpha: 0.6 });
  g.circle(70, -110, 6).fill({ color: 0x9c7445, alpha: 0.6 });
  return g;
}

function drawSleepyEyes() {
  return new Graphics()
    .moveTo(-66, 0).quadraticCurveTo(-45, 16, -24, 0).stroke(LINE)
    .moveTo(24, 0).quadraticCurveTo(45, 16, 66, 0).stroke(LINE);
}

function drawHappyEyes() {
  return new Graphics()
    .moveTo(-66, 8).quadraticCurveTo(-45, -16, -24, 8).stroke(LINE)
    .moveTo(24, 8).quadraticCurveTo(45, -16, 66, 8).stroke(LINE);
}

function drawOpenEyes() {
  const g = new Graphics();
  for (const x of [-45, 45]) {
    g.circle(x, 0, 22).fill(COLORS.outline);
    g.circle(x - 7, -8, 6).fill(0xffffff);
  }
  return g;
}

function drawAngryEyes() {
  const g = new Graphics();
  g.circle(-45, 4, 20).fill(COLORS.outline);
  g.circle(45, 4, 20).fill(COLORS.outline);
  // heavy eyelids slanting down towards the middle
  g.poly([-72, -30, -16, -30, -16, 4, -72, -14]).fill(COLORS.frogSkin);
  g.poly([16, -30, 72, -30, 72, -14, 16, 4]).fill(COLORS.frogSkin);
  g.moveTo(-72, -14).lineTo(-16, 4).stroke({ ...LINE, width: 8 });
  g.moveTo(16, 4).lineTo(72, -14).stroke({ ...LINE, width: 8 });
  return g;
}

function drawShockedEyes() {
  const g = new Graphics();
  for (const x of [-46, 46]) {
    g.circle(x, -4, 30).fill(0xffffff).stroke(LINE);
    g.circle(x, -4, 8).fill(COLORS.outline);
  }
  return g;
}

function drawScreamMouth() {
  return new Graphics()
    .ellipse(0, 6, 30, 36).fill(COLORS.outline)
    .ellipse(0, 26, 16, 10).fill(0xe0727a);
}

function drawHappyMouth() {
  return new Graphics()
    .moveTo(-38, -8).quadraticCurveTo(0, 46, 38, -8).closePath().fill(COLORS.outline).stroke(LINE)
    .ellipse(0, 16, 14, 7).fill(0xe0727a);
}

function drawCloud() {
  const cloud = new Container();
  if (art['cranky-cloud']) {
    const sprite = new Sprite(art['cranky-cloud']);
    sprite.anchor.set(0.5);
    sprite.scale.set(FROG_ART);
    cloud.addChild(sprite);
    cloud.rain = new Container();
    for (const x of [-50, -20, 10, 40, -35, 25]) {
      const drop = makeDrop(0.6);
      drop.x = x;
      cloud.rain.addChild(drop);
    }
    cloud.rain.visible = false;
    cloud.addChildAt(cloud.rain, 0);
    return cloud;
  }
  const g = new Graphics();
  g.circle(-40, 10, 30).circle(0, -8, 40).circle(42, 8, 30).fill(0x6d6875).stroke({ ...LINE, width: 5 });
  g.rect(-55, 10, 110, 30).fill(0x6d6875);
  g.moveTo(-70, 40).lineTo(70, 40).stroke({ ...LINE, width: 5 });
  // tiny lightning bolt
  g.poly([4, 40, -10, 70, 2, 70, -8, 96, 20, 62, 8, 62, 16, 40]).fill(0xffd84a).stroke({ ...LINE, width: 3 });
  cloud.addChild(g);

  // rain drops (only used in the Level 1 finale)
  cloud.rain = new Container();
  for (const x of [-50, -20, 10, 40, -35, 25]) {
    cloud.rain.addChild(new Graphics().ellipse(x, 0, 5, 10).fill(0x7fb9e6));
  }
  cloud.rain.visible = false;
  cloud.addChildAt(cloud.rain, 0);
  return cloud;
}

// ---------- accessories ----------

function drawBeret() {
  return new Graphics()
    .ellipse(14, -186, 78, 26).fill(0xc0392b).stroke(LINE)
    .circle(14, -214, 8).fill(0xc0392b).stroke({ ...LINE, width: 4 });
}

function drawMoustache() {
  const thin = { width: 4, color: COLORS.outline, cap: 'round' };
  return new Graphics()
    .moveTo(0, -94).quadraticCurveTo(-30, -104, -46, -92).quadraticCurveTo(-58, -82, -50, -76).stroke(thin)
    .moveTo(0, -94).quadraticCurveTo(30, -104, 46, -92).quadraticCurveTo(58, -82, 50, -76).stroke(thin);
}

function drawShowerCap() {
  const g = new Graphics().ellipse(0, -172, 108, 44).fill(0xf6b8d1).stroke(LINE);
  for (let x = -96; x <= 96; x += 24) g.circle(x, -140, 10).fill(0xf6b8d1).stroke({ ...LINE, width: 3 });
  g.ellipse(-30, -186, 18, 8).fill({ color: 0xffffff, alpha: 0.6 });
  return g;
}

function drawSocks() {
  const g = new Graphics();
  for (const x of [-62, 62]) {
    g.roundRect(x - 30, -34, 60, 32, 12).fill(0x7fbf7f).stroke({ ...LINE, width: 4 });
    g.rect(x - 28, -26, 56, 6).fill(0xd2453a);
  }
  return g;
}

function drawSoot() {
  const g = new Graphics();
  for (const [x, y, r] of [[-50, -110, 18], [30, -125, 22], [55, -90, 14], [-20, -150, 16], [0, -60, 12]]) {
    g.circle(x, y, r).fill({ color: 0x2b2b2b, alpha: 0.55 });
  }
  return g;
}

function drawBowlHat() {
  return new Graphics()
    .moveTo(-80, -175).quadraticCurveTo(0, -270, 80, -175).closePath().fill(0xf4efe4).stroke(LINE)
    .rect(-60, -205, 120, 10).fill(0x9cc7e8)
    .ellipse(-50, -160, 8, 16).ellipse(40, -150, 7, 14).ellipse(70, -170, 6, 12).fill(0xe8a33d);
}

function drawSoupLap() {
  return new Graphics()
    .ellipse(0, -48, 66, 30).fill({ color: 0xe8a33d, alpha: 0.85 })
    .ellipse(-50, -24, 10, 16).ellipse(45, -20, 9, 14).fill({ color: 0xe8a33d, alpha: 0.85 });
}

function drawIcicles() {
  const g = new Graphics();
  for (const [x, y, len] of [[-50, -44, 26], [-20, -40, 34], [10, -40, 22], [40, -44, 30], [-90, -30, 22], [86, -30, 22]]) {
    g.poly([x - 8, y, x + 8, y, x, y + len]).fill(0xe3f6ff).stroke({ ...LINE, width: 3 });
  }
  // frosty sparkle on the head
  g.ellipse(-30, -175, 34, 10).ellipse(35, -180, 24, 8).fill({ color: 0xffffff, alpha: 0.8 });
  return g;
}

// Mixes every colour part of the way towards (r, g, b). amount 0–1.
function washFilter(r, g, b, amount) {
  const f = new ColorMatrixFilter();
  const keep = 1 - amount;
  // prettier-ignore
  f.matrix = [
    keep, 0, 0, 0, r * amount,
    0, keep, 0, 0, g * amount,
    0, 0, keep, 0, b * amount,
    0, 0, 0, 1, 0,
  ];
  return f;
}
