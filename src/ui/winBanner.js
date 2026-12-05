import { Container, Graphics, Text } from 'pixi.js';
import gsap from 'gsap';
import { DESIGN_WIDTH, FONT, COLORS } from '../config.js';
import { createButton } from './button.js';
import { paperPanel } from '../art/art.js';

// "Level won!" banner shown when a level is finished.
// onNext is optional: leave it out when there's no next level to play.
export function showWinBanner(parent, { levelNumber, title = 'Level won!', subtitle, onReplay, onMenu, onNext }) {
  const banner = new Container();
  banner.position.set(DESIGN_WIDTH / 2, 340);

  let card = paperPanel('ui/options-panel', 640, 270);
  if (card) {
    card.position.set(-320, -120);
  } else {
    card = new Graphics()
      .roundRect(-305, -105, 620, 250, 24).fill({ color: 0x000000, alpha: 0.2 })
      .roundRect(-310, -110, 620, 250, 24).fill(COLORS.paper).stroke({ width: 6, color: COLORS.outline });
  }
  banner.addChild(card);

  const heading = new Text({
    text: title,
    style: { fontFamily: FONT, fontSize: 88, fill: 0x8cc66b, stroke: { color: COLORS.outline, width: 8 } },
  });
  heading.anchor.set(0.5);
  heading.y = -45;

  const sub = new Text({
    text: subtitle || `Level ${levelNumber} complete`,
    style: { fontFamily: FONT, fontSize: 34, fill: COLORS.outline },
  });
  sub.anchor.set(0.5);
  sub.y = 22;
  banner.addChild(heading, sub);

  // buttons in a row
  const buttons = [
    createButton('again', { width: 170, color: 0xf2c66d, onTap: onReplay }),
    createButton('levels', { width: 170, color: 0x9cc7e8, onTap: onMenu }),
  ];
  if (onNext) buttons.push(createButton('next', { width: 170, onTap: onNext }));
  buttons.forEach((b, i) => {
    b.position.set((i - (buttons.length - 1) / 2) * 190, 88);
    banner.addChild(b);
  });

  parent.addChild(banner);

  banner.scale.set(0);
  banner.rotation = -0.3;
  gsap.to(banner.scale, { x: 1, y: 1, duration: 0.7, ease: 'back.out(2)' });
  gsap.to(banner, { rotation: -0.03, duration: 0.7, ease: 'back.out(2)' });
  return banner;
}
