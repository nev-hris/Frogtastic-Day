import { Container, Graphics, Sprite, Text } from 'pixi.js';
import gsap from 'gsap';
import { FONT, COLORS } from '../config.js';
import { sfx } from '../audio.js';
import { art } from '../art/art.js';

// A rounded crayon-style button.
// createButton('play again', { width: 220, color: 0x8cc66b, onTap: () => {} })
export function createButton(label, { width = 220, height = 60, color = 0x8cc66b, fontSize = 34, onTap } = {}) {
  const button = new Container();

  let bg;
  if (art['ui/button']) {
    // your white paint blob, coloured in with a tint
    bg = new Sprite(art['ui/button']);
    bg.anchor.set(0.5);
    bg.width = width * 1.12;
    bg.height = height * 1.5;
    bg.tint = color;
  } else {
    bg = new Graphics()
      .roundRect(-width / 2 + 3, -height / 2 + 5, width, height, height / 2).fill({ color: 0x000000, alpha: 0.2 })
      .roundRect(-width / 2, -height / 2, width, height, height / 2).fill(color).stroke({ width: 5, color: COLORS.outline });
  }

  const text = new Text({ text: label, style: { fontFamily: FONT, fontSize, fill: COLORS.outline } });
  text.anchor.set(0.5);

  button.addChild(bg, text);
  button.eventMode = 'static';
  button.cursor = 'pointer';
  button.on('pointertap', () => {
    sfx.pop();
    gsap.fromTo(button.scale, { x: 0.9, y: 0.9 }, { x: 1, y: 1, duration: 0.25, ease: 'back.out(3)' });
    if (onTap) onTap();
  });
  return button;
}
