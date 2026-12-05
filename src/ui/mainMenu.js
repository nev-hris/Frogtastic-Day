import { Container, Graphics, Text } from 'pixi.js';
import gsap from 'gsap';
import { DESIGN_WIDTH, DESIGN_HEIGHT, FONT, COLORS } from '../config.js';
import { Frog } from '../frog.js';
import { createButton } from './button.js';
import { setVolume, getVolume, sfx } from '../audio.js';
import { saveVolume } from '../progress.js';
import { art, fit, background, paperPanel } from '../art/art.js';

// The main menu: logo at the top, then Play / Level Select / Options.
export function createMainMenu({ onPlay, onLevelSelect }) {
  const screen = new Container();

  // background: warm striped wall
  let bg = background('ui/menu-bg');
  if (!bg) {
    bg = new Graphics().rect(0, 0, DESIGN_WIDTH, DESIGN_HEIGHT).fill(0xf1d6ad);
    for (let x = 30; x < DESIGN_WIDTH; x += 70) bg.rect(x, 0, 22, DESIGN_HEIGHT).fill({ color: 0xe6c697, alpha: 0.6 });
    bg.rect(0, 1080, DESIGN_WIDTH, 200).fill(0xb07a52);
  }
  screen.addChild(bg);

  // ---------- logo ----------
  if (art['ui/logo']) {
    // your logo already has the frog in it! tap him for a grumble
    const logo = fit('ui/logo', { width: 600, ay: 0.5, x: DESIGN_WIDTH / 2, y: 330 });
    const logoSize = logo.scale.y;
    logo.eventMode = 'static';
    logo.cursor = 'pointer';
    logo.on('pointertap', () => {
      sfx.grumble();
      // always squash from its normal size (tapping fast used to squash an already-squashed logo)
      gsap.killTweensOf(logo.scale);
      gsap.fromTo(logo.scale, { y: logoSize * 0.93 }, { y: logoSize, duration: 0.4, ease: 'back.out(3)' });
    });
    screen.addChild(logo);
    gsap.fromTo(logo, { rotation: -0.03 }, { rotation: 0.02, duration: 2.2, repeat: -1, yoyo: true, ease: 'sine.inOut' });
  } else {
    const logo = new Text({
      text: 'Frogtastic\nDay',
      style: {
        fontFamily: FONT,
        fontSize: 120,
        fill: 0xffe9b8,
        align: 'center',
        lineHeight: 110,
        stroke: { color: COLORS.outline, width: 12 },
        dropShadow: { color: 0x000000, alpha: 0.3, distance: 6, blur: 2 },
      },
    });
    logo.anchor.set(0.5);
    logo.position.set(DESIGN_WIDTH / 2, 230);
    logo.rotation = -0.04;
    screen.addChild(logo);
    gsap.to(logo, { rotation: 0.02, duration: 2.2, repeat: -1, yoyo: true, ease: 'sine.inOut' });

    // the grumpy star of the show
    const frog = new Frog();
    frog.position.set(DESIGN_WIDTH / 2, 590);
    frog.setFace('angry', 'frown');
    frog.eventMode = 'static';
    frog.on('pointertap', () => {
      sfx.grumble();
      frog.say('hmph');
    });
    screen.addChild(frog);
  }

  // ---------- buttons ----------
  const play = createButton('Play', { width: 360, height: 100, fontSize: 60, onTap: onPlay });
  play.position.set(DESIGN_WIDTH / 2, 720);

  const levels = createButton('Level Select', { width: 360, height: 84, fontSize: 44, color: 0xf2c66d, onTap: onLevelSelect });
  levels.position.set(DESIGN_WIDTH / 2, 850);

  const options = createButton('Options', { width: 360, height: 84, fontSize: 44, color: 0x9cc7e8, onTap: () => openOptions(screen) });
  options.position.set(DESIGN_WIDTH / 2, 965);

  screen.addChild(play, levels, options);

  [play, levels, options].forEach((b, i) => {
    b.scale.set(0);
    gsap.to(b.scale, { x: 1, y: 1, duration: 0.45, delay: 0.15 + i * 0.1, ease: 'back.out(2)' });
  });

  return screen;
}

// ---------- Options pop-up (volume) ----------
function openOptions(parent) {
  const panel = new Container();

  const dim = new Graphics().rect(0, 0, DESIGN_WIDTH, DESIGN_HEIGHT).fill({ color: 0x2e2420, alpha: 0.7 });
  dim.eventMode = 'static'; // blocks taps on the menu behind
  panel.addChild(dim);

  const card = new Container();
  card.position.set(DESIGN_WIDTH / 2, 620);
  let paper = paperPanel('ui/options-panel', 580, 420);
  if (paper) {
    paper.position.set(-290, -210);
  } else {
    paper = new Graphics()
      .roundRect(-275, -195, 560, 400, 26).fill({ color: 0x000000, alpha: 0.2 })
      .roundRect(-280, -200, 560, 400, 26).fill(COLORS.paper).stroke({ width: 6, color: COLORS.outline });
  }
  card.addChild(paper);

  // matches the logo: all caps, in the logo's dark green
  const title = new Text({ text: 'OPTIONS', style: { fontFamily: FONT, fontSize: 64, fill: 0x1f3214 } });
  title.anchor.set(0.5);
  title.y = -140;

  const label = new Text({ text: 'Volume', style: { fontFamily: FONT, fontSize: 40, fill: COLORS.outline } });
  label.anchor.set(0.5);
  label.y = -60;
  card.addChild(title, label);

  // 10 volume bars between a "-" and a "+" button
  const bars = [];
  for (let i = 0; i < 10; i++) {
    const bar = new Graphics().roundRect(-14, -(16 + i * 5), 28, 16 + i * 5, 6).fill(0xffffff);
    bar.position.set(-162 + i * 36, 50);
    card.addChild(bar);
    bars.push(bar);
  }

  function showVolume() {
    const level = Math.round(getVolume() * 10);
    bars.forEach((bar, i) => (bar.tint = i < level ? 0x8cc66b : 0xd8cbb5));
  }

  function changeVolume(step) {
    const value = Math.round(getVolume() * 10 + step) / 10;
    setVolume(value);
    saveVolume(getVolume());
    showVolume();
  }

  const minus = createButton('-', { width: 70, height: 70, fontSize: 50, color: 0xf2c66d, onTap: () => changeVolume(-1) });
  minus.position.set(-230, 20);
  const plus = createButton('+', { width: 70, height: 70, fontSize: 50, color: 0xf2c66d, onTap: () => changeVolume(1) });
  plus.position.set(230, 20);

  const done = createButton('done', { width: 200, onTap: () => panel.destroy({ children: true }) });
  done.y = 135;

  card.addChild(minus, plus, done);
  panel.addChild(card);
  parent.addChild(panel);
  showVolume();

  card.scale.set(0.6);
  gsap.to(card.scale, { x: 1, y: 1, duration: 0.35, ease: 'back.out(2)' });
}
