import { Container, Graphics, Sprite, Text } from 'pixi.js';
import { art, fit, background } from '../art/art.js';
import gsap from 'gsap';
import { DESIGN_WIDTH, FONT, COLORS } from '../config.js';
import { LEVELS } from '../levels/index.js';
import { isBeaten, isUnlocked, resetProgress } from '../progress.js';
import { drawCheck } from '../art/icons.js';
import { sfx } from '../audio.js';
import { createButton } from './button.js';

// The level select screen: a 3×3 grid of paper cards.
// onPick(levelNumber) is called when a playable level is tapped.
export function createLevelSelect({ onPick, onReset, onBack }) {
  const screen = new Container();

  // background: the same warm wall as the bedroom
  let bg = background('ui/menu-bg');
  if (!bg) {
    bg = new Graphics().rect(0, 0, 720, 1280).fill(0xf1d6ad);
    for (let x = 30; x < 720; x += 70) bg.rect(x, 0, 22, 1280).fill({ color: 0xe6c697, alpha: 0.6 });
  }
  screen.addChild(bg);

  // the screen's heading
  const title = new Text({ text: 'pick a day to ruin', style: { fontFamily: FONT, fontSize: 64, fill: COLORS.outline } });
  title.anchor.set(0.5);
  title.position.set(DESIGN_WIDTH / 2, 180);
  title.rotation = -0.03;
  screen.addChild(title);

  const back = createButton('back', { width: 120, height: 56, fontSize: 30, color: 0xf2c66d, onTap: onBack });
  back.position.set(72, 50);
  screen.addChild(back);

  // 3 columns × 3 rows
  const CARD = 190;
  const GAP = 30;
  const startX = (DESIGN_WIDTH - (CARD * 3 + GAP * 2)) / 2;

  LEVELS.forEach((level, i) => {
    const card = createCard(level);
    card.position.set(startX + (i % 3) * (CARD + GAP) + CARD / 2, 330 + Math.floor(i / 3) * (CARD + GAP + 40) + CARD / 2);
    card.rotation = [-0.03, 0.02, -0.01, 0.03, -0.02, 0.01, 0.02, -0.03, 0.01][i]; // a bit hand-placed
    screen.addChild(card);

    // cards pop in one after another
    card.scale.set(0);
    gsap.to(card.scale, { x: 1, y: 1, duration: 0.4, delay: 0.05 * i, ease: 'back.out(2)' });
  });

  // small "reset progress" link at the bottom (handy for testing)
  const reset = new Text({ text: 'reset progress', style: { fontFamily: FONT, fontSize: 28, fill: COLORS.outline } });
  reset.alpha = 0.5;
  reset.anchor.set(0.5);
  reset.position.set(DESIGN_WIDTH / 2, 1210);
  reset.eventMode = 'static';
  reset.cursor = 'pointer';
  reset.on('pointertap', () => {
    resetProgress();
    onReset();
  });
  screen.addChild(reset);

  function createCard(level) {
    const unlocked = isUnlocked(level.number);
    const built = level.create !== null;
    const beaten = isBeaten(level.number);
    const playable = unlocked && built;

    const card = new Container();
    let g;
    if (art['ui/level-card']) {
      g = new Sprite(art['ui/level-card']);
      g.anchor.set(0.5);
      g.width = CARD + 14;
      g.height = CARD + 10;
      if (!playable) g.tint = 0xb8ab98; // locked cards look a bit greyed out
    } else {
      g = new Graphics()
        .roundRect(-CARD / 2 + 4, -CARD / 2 + 7, CARD, CARD, 18).fill({ color: 0x000000, alpha: 0.18 })
        .roundRect(-CARD / 2, -CARD / 2, CARD, CARD, 18)
        .fill(playable ? COLORS.paper : 0xd8cbb5)
        .stroke({ width: 5, color: COLORS.outline });
    }
    card.addChild(g);

    const number = new Text({
      text: String(level.number),
      style: { fontFamily: FONT, fontSize: 80, fill: playable ? COLORS.outline : 0x4a3a2e }, // locked: dimmer, but still easy to read
    });
    number.anchor.set(0.5);
    number.y = -32;

    const name = new Text({
      text: level.title,
      style: { fontFamily: FONT, fontSize: 24, fill: COLORS.outline, align: 'center', wordWrap: true, wordWrapWidth: CARD - 24, lineHeight: 24 },
    });
    name.anchor.set(0.5);
    name.y = 48;
    name.alpha = playable ? 1 : 0.7;
    card.addChild(number, name);

    if (!unlocked) card.addChild(drawLock());
    else if (!built) card.addChild(label('soon'));
    if (beaten) {
      const check = drawCheck();
      check.position.set(58, -58);
      card.addChild(check);
    }

    card.eventMode = 'static';
    card.cursor = playable ? 'pointer' : 'default';
    card.on('pointertap', () => {
      if (playable) {
        sfx.pop();
        gsap.to(card.scale, { x: 1.1, y: 1.1, duration: 0.12, yoyo: true, repeat: 1, onComplete: () => onPick(level.number) });
      } else {
        // locked: a little "nope" shake
        sfx.grumble();
        gsap.fromTo(card, { x: card.x - 8 }, { x: card.x, duration: 0.3, ease: 'elastic.out(1, 0.3)' });
      }
    });
    return card;
  }

  return screen;
}

function drawLock() {
  const lock = new Container();
  if (art['ui/lock']) {
    lock.addChild(fit('ui/lock', { height: 70, ay: 0.5 }));
    lock.position.set(58, -58);
    return lock;
  }
  const g = new Graphics()
    .roundRect(-22, -38, 44, 50, 20).stroke({ width: 8, color: COLORS.outline }) // shackle
    .roundRect(-32, -14, 64, 50, 10).fill(0xe0a83a).stroke({ width: 5, color: COLORS.outline })
    .circle(0, 8, 6).fill(COLORS.outline);
  lock.addChild(g);
  lock.position.set(58, -58);
  lock.scale.set(0.8);
  return lock;
}

function label(text) {
  const t = new Text({ text, style: { fontFamily: FONT, fontSize: 26, fill: COLORS.crayonRed } });
  t.anchor.set(0.5);
  t.position.set(52, -66);
  t.rotation = 0.2;
  return t;
}
