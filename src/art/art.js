import { Assets, Container, NineSliceSprite, Sprite, Graphics } from 'pixi.js';

// ------------------------------------------------------------
// Loads your drawings from public/assets/.
//
// Every file is optional: if a file is missing, the game keeps using
// the placeholder shape for it.
//
// Each picture is stored under its path without the extension, e.g.
//   art['shared/radio']   → public/assets/shared/radio.png
//
// To keep the first load fast, only the drawings the menus need are loaded
// at the start (BASE_FILES). Each level's drawings are loaded when that
// level is opened (LEVEL_FILES).
// To add a new drawing: add its path to the right list, then use it in the code.
// ------------------------------------------------------------

// Loaded at the start: the frog, the menus and props many levels use
const BASE_FILES = [
  'frog/body.png',
  'frog/bowl-hat.png',
  'frog/cranky-cloud.png',
  'frog/eyes-angry.png',
  'frog/eyes-happy.png',
  'frog/eyes-open.png',
  'frog/eyes-shocked.png',
  'frog/eyes-sleepy.png',
  'frog/icicles.png',
  'frog/moustache.png',
  'frog/mouth-frown.png',
  'frog/mouth-happy.png',
  'frog/mouth-scream.png',
  'frog/mouth-smile.png',
  'frog/mouth-snore.png',
  'frog/raindrop.png',
  'frog/socks.png',
  'frog/soot.png',
  'frog/soup-lap.png',
  'shared/beret.png',
  'shared/boombox.png',
  'shared/carpet-flat.png',
  'shared/carpet-folded.png',
  'shared/door-frame.png',
  'shared/door.png',
  'shared/flower.png',
  'shared/heart.png',
  'shared/music-note.png',
  'shared/radio.png',
  'shared/rain-cloud.png',
  'shared/router-light.png',
  'shared/router.png',
  'shared/shelf.png',
  'shared/shower-cap.png',
  'shared/small-table.png',
  'shared/tree-light.png',
  'shared/tree.png',
  'shared/umbrella-handle.png',
  'shared/umbrella-top.png',
  'shared/vase.png',
  'shared/volume-bar.png',
  'shared/wifi-waves.png',
  'shared/wind-line.png',
  'shared/window-closed.png',
  'shared/window-open.png',
  'ui/button.png',
  'ui/check.png',
  'ui/level-card.png',
  'ui/lock.png',
  'ui/logo.png',
  'ui/menu-bg.jpg',
  'ui/options-panel.png',
  'ui/todo-box.png',
  'ui/todo-paper.png',
  'ui/todo-tape.png',
];

// Loaded when a level opens. If a level borrows a drawing from another
// level's folder, list it here too (see levels 8 and 9).
const LEVEL_FILES = {
  1: [
    'level1/bed-back.png',
    'level1/bed-front.png',
    'level1/bg.jpg',
    'level1/blanket.png',
    'level1/feather.png',
    'level1/rug.png',
  ],
  2: [
    'level2/bg.jpg',
    'level2/bird.png',
    'level2/bowl.png',
    'level2/soup-puddle.png',
    'level2/table-base.png',
    'level2/table-top.png',
  ],
  3: [
    'level3/bg.jpg',
    'level3/hint-screw.png',
    'level3/puddle.png',
  ],
  4: [
    'level4/bg.jpg',
    'level4/box.png',
    'level4/bubble-wrap.png',
    'level4/handheld-blankscreen.png',
    'level4/handheld.png',
    'level4/phone-receiver.png',
    'level4/phone-base.png',
    'level4/stool.png',
  ],
  5: [
    'level5/bg.jpg',
    'level5/coal.png',
    'level5/gift.png',
    'level5/hint-lightbulb.png',
    'level5/jack-in-box.png',
    'level5/jack-pop.png',
    'level5/snowflake.png',
    'level5/socks-gift.png',
  ],
  6: [
    'level6/bg.jpg',
    'level6/brush.png',
    'level6/easel.png',
    'level6/ladybug.png',
    'level6/painting-drips.png',
    'level6/painting-scribble.png',
    'level6/painting-smear.png',
    'level6/painting.png',
    'level6/palette.png',
    'level6/water-glass.png',
  ],
  7: [
    'level7/bg.jpg',
    'level7/board.png',
    'level7/cat-eyes-awake.png',
    'level7/cat-eyes-sleep.png',
    'level7/cat.png',
    'level7/cookie-jar.png',
    'level7/cookie.png',
    'level7/cushion.png',
    'level7/mixer-light.png',
    'level7/mixer.png',
  ],
  8: [
    'level8/bg.jpg',
    'level8/bubble.png',
    'level8/curtain.png',
    'level8/ducky.png',
    'level8/faucet.png',
    'level8/tap-cold.png',
    'level8/tap-hot.png',
    'level8/tub.png',
    'level8/water-stream.png',
    'level5/snowflake.png', // borrowed from level 5
  ],
  9: [
    'level9/bg-outside.jpg',
    'level9/bg-room.jpg',
    'level9/key.png',
    'level9/pot-plant.png',
    'level9/sign-friends.png',
    'level9/sign-keep-out.png',
    'level4/box.png', // borrowed from level 4
    'level5/gift.png', // borrowed from level 5
    'level5/coal.png',
    'level5/socks-gift.png',
    'level7/cookie.png', // borrowed from level 7
  ],
};

export const art = {};

// Loads a list of files into `art` (skips any that are already loaded)
async function loadFiles(files) {
  await Promise.all(
    files.map(async (file) => {
      const key = file.replace(/\.(png|jpg)$/, '');
      if (art[key]) return; // already loaded
      try {
        art[key] = await Assets.load(`assets/${file}`);
      } catch {
        // not drawn yet → the placeholder is used
      }
    }),
  );
  addShortNames();
}

// Short names used by the frog puppet and prop code
function addShortNames() {
  for (const key of Object.keys(art)) {
    if (key.startsWith('frog/')) art[key.slice(5)] = art[key];
  }
  art.beret = art['shared/beret'];
  art['shower-cap'] = art['shared/shower-cap'];
  art.bowl = art['level2/bowl'];
  art.palette = art['level6/palette'];
  art.curtain = art['level8/curtain'];
  art.ducky = art['level8/ducky'];
}

// Called once when the game starts
export function loadArt() {
  return loadFiles(BASE_FILES);
}

// Called before a level opens. Loading the same level twice is instant.
export function loadLevelArt(number) {
  return loadFiles(LEVEL_FILES[number] || []);
}

// Your art is drawn at 2× size, so it's shown at half size in the game.
export const ART_SCALE = 0.5;

// Your drawing, sized to fit a given width (or height), pinned at (ax, ay):
//   ax/ay = 0.5, 1  → bottom middle (things standing on the floor)
//   ax/ay = 0.5, 0.5 → centre
// It comes wrapped in a Container, so a level can still do .scale.set(2)
// or .position.set(...) on it without undoing the fitting.
export function fit(key, { width, height, ax = 0.5, ay = 1, x = 0, y = 0 }) {
  const sprite = new Sprite(art[key]);
  sprite.anchor.set(ax, ay);
  const scale = width ? width / art[key].width : height / art[key].height;
  sprite.scale.set(scale);
  sprite.position.set(x, y);
  const holder = new Container();
  holder.addChild(sprite);
  return holder;
}

// A full-screen background (720×1280), or null if it isn't drawn
export function background(key) {
  if (!art[key]) return null;
  const sprite = new Sprite(art[key]);
  sprite.width = 720;
  sprite.height = 1280;
  return sprite;
}

// A cropped prop, pinned at its bottom middle
export function propSprite(name, scale = ART_SCALE) {
  const sprite = new Sprite(art[name]);
  sprite.anchor.set(0.5, 1);
  sprite.scale.set(scale);
  return sprite;
}

// A cropped prop, pinned at its bottom middle, sized to a set width
export function fitProp(name, width) {
  return fit(name, { width });
}

// One water drop: your raindrop.png, or a placeholder blob
export function makeDrop(scale = 0.6) {
  if (art.raindrop) {
    const drop = new Sprite(art.raindrop);
    drop.anchor.set(0.5);
    drop.scale.set(scale);
    return drop;
  }
  return new Graphics().ellipse(0, 0, 5, 10).fill(0x7fb9e6);
}

// A paper panel of any size, from your todo-paper / options-panel drawing.
// It's a "nine-slice": the corners stay crisp, only the middle stretches.
// Returns null when the drawing isn't there (then the code draws its own).
export function paperPanel(key, width, height) {
  const texture = art[key];
  if (!texture) return null;
  // The corners are cut from your 2× drawing, so the panel is built at 2× size
  // and then shown at half size (like all your art). That keeps the wobbly edge
  // the same thickness all the way round, even on a small note.
  const corner = 80;
  const panel = new NineSliceSprite({ texture, leftWidth: corner, rightWidth: corner, topHeight: corner, bottomHeight: corner });
  panel.width = width / ART_SCALE;
  panel.height = height / ART_SCALE;
  panel.scale.set(ART_SCALE);
  return panel;
}
