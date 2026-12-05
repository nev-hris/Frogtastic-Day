import { Container, Graphics, Text } from 'pixi.js';
import gsap from 'gsap';
import { COLORS, FONT } from '../config.js';
import { drawCheck } from '../art/icons.js';
import { art, fit, paperPanel } from '../art/art.js';

// The little hand-drawn to-do note at the top of the screen.
// It only shows picture hints, never the actual answer.
//
// items: [{ key: 'music', icon: drawMusicNote() }, ...]
// columns: how many icons per row (default: all in one row)
export function createTodoList(items, { columns = items.length } = {}) {
  const list = new Container();
  list.rotation = -0.025;

  const slotGap = 110;
  const rows = Math.ceil(items.length / columns);
  const width = 134 + columns * slotGap;
  const height = 150 + (rows - 1) * 100;

  const drawnPaper = paperPanel('ui/todo-paper', width, height);
  if (drawnPaper) {
    list.addChild(drawnPaper);
    // your tape strip holding it to the wall
    // (a little lower than the top edge, so it really sticks onto the paper)
    if (art['ui/todo-tape']) list.addChild(fit('ui/todo-tape', { width: 120, ay: 0.5, x: width / 2, y: 10 }));
  } else {
    const paper = new Graphics()
      .roundRect(4, 6, width, height, 14).fill({ color: 0x000000, alpha: 0.18 }) // shadow
      .roundRect(0, 0, width, height, 14).fill(COLORS.paper).stroke({ width: 4, color: COLORS.outline });
    // tape on top
    paper.rect(width / 2 - 40, -14, 80, 28).fill({ color: 0xf2dd8c, alpha: 0.85 });
    list.addChild(paper);
  }

  const title = new Text({
    text: 'to do:',
    style: { fontFamily: FONT, fontSize: 36, fill: COLORS.outline },
  });
  title.position.set(34, 52);
  list.addChild(title);

  const checks = {};

  items.forEach((item, i) => {
    const slot = new Container();
    slot.position.set(164 + (i % columns) * slotGap, 78 + Math.floor(i / columns) * 100);

    const box = art['ui/todo-box']
      ? fit('ui/todo-box', { width: 90, ay: 0.5 })
      : new Graphics().roundRect(-42, -42, 84, 84, 10).stroke({ width: 4, color: COLORS.outline, alpha: 0.5 });

    // shrink/grow any drawing so it fits nicely in the box
    const bounds = item.icon.getLocalBounds();
    const iconScale = Math.min(66 / bounds.width, 66 / bounds.height, 1.6);
    item.icon.pivot.set(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2);
    item.icon.scale.set(iconScale);
    item.icon.position.set(0, 0);
    item.icon.rotation = 0;
    item.icon.visible = true;
    slot.addChild(box, item.icon);

    const check = drawCheck();
    check.visible = false;
    slot.addChild(check);
    checks[item.key] = { check, slot };

    list.addChild(slot);
  });

  // Tick off one item with a little "pop"
  list.tick = (key) => {
    const { check, slot } = checks[key];
    check.visible = true;
    gsap.fromTo(check.scale, { x: 0, y: 0 }, { x: 1, y: 1, duration: 0.4, ease: 'back.out(3)' });
    gsap.fromTo(slot.scale, { x: 1.3, y: 1.3 }, { x: 1, y: 1, duration: 0.5, ease: 'elastic.out' });

    // progress was made, so restart the hint timer (or stop it if everything is done)
    if (nextUnticked()) scheduleHint(firstHintDelay);
    else if (hintTimer) hintTimer.kill();
  };

  // ---------- hints ----------
  // If the player is stuck (no tick for a while), the next unticked icon wiggles.
  // After the first hint, it wiggles again more often.
  let hintTimer = null;
  let firstHintDelay = 30;
  const repeatHintDelay = 15;

  function nextUnticked() {
    return items.find((item) => !checks[item.key].check.visible);
  }

  function scheduleHint(seconds) {
    if (hintTimer) hintTimer.kill();
    hintTimer = gsap.delayedCall(seconds, () => {
      wiggleNextHint();
      scheduleHint(repeatHintDelay);
    });
  }

  function wiggleNextHint() {
    const next = nextUnticked();
    if (!next) return;
    const { slot } = checks[next.key];
    gsap.fromTo(slot, { rotation: -0.3 }, { rotation: 0, duration: 1.2, ease: 'elastic.out(1.2, 0.2)' });
    gsap.fromTo(slot.scale, { x: 1.25, y: 1.25 }, { x: 1, y: 1, duration: 0.8, ease: 'back.out(2)' });
  }

  // Call once when the level starts
  list.startHints = (seconds = 30) => {
    firstHintDelay = seconds;
    scheduleHint(firstHintDelay);
  };

  list.totalWidth = width;
  list.totalHeight = height;
  return list;
}
