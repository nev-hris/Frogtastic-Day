import './style.css';
import { Application, Container, Graphics, Text } from 'pixi.js';
import gsap from 'gsap';
import { DESIGN_WIDTH, DESIGN_HEIGHT, FONT } from './config.js';
import { unlockAudio, stopMusic, setVolume, playBackground, stopBackground } from './audio.js';
import { LEVELS } from './levels/index.js';
import { markBeaten, isBeaten, isUnlocked, loadVolume } from './progress.js';
import { createMainMenu } from './ui/mainMenu.js';
import { createLevelSelect } from './ui/levelSelect.js';
import { showWinBanner } from './ui/winBanner.js';
import { createButton } from './ui/button.js';
import { loadArt, loadLevelArt } from './art/art.js';

// Your hand-made font. Text drawn before it loads would use the backup font,
// so we wait for it (and carry on anyway if it's missing).
async function loadFont() {
  try {
    const font = new FontFace('Hangyaboly', 'url(./assets/ui/Hangyaboly.ttf)');
    document.fonts.add(await font.load());
  } catch {
    console.warn('Hangyaboly font not found, using the backup font');
  }
}

async function start() {
  // Wait for the handwritten font (but never longer than 2 seconds)
  await Promise.race([
    document.fonts.load('40px "Patrick Hand"').catch(() => {}),
    new Promise((resolve) => setTimeout(resolve, 2000)),
  ]);

  // Load the drawings the menus need (each level loads its own when it opens)
  await Promise.all([loadArt(), loadFont()]);

  const app = new Application();
  await app.init({
    resizeTo: window,
    background: '#2e2420',
    antialias: true,
    resolution: Math.min(window.devicePixelRatio || 1, 2), // sharp but not too heavy for phones
    autoDensity: true,
  });
  document.getElementById('game').appendChild(app.canvas);

  // Let the stage receive pointer events everywhere (needed for dragging)
  app.stage.eventMode = 'static';
  app.stage.hitArea = app.screen;

  // "world" holds the whole game at the design size (720 x 1280)
  const world = new Container();
  app.stage.addChild(world);

  // Hide anything that goes outside the game area
  const mask = new Graphics().rect(0, 0, DESIGN_WIDTH, DESIGN_HEIGHT).fill(0xffffff);
  world.addChild(mask);
  world.mask = mask;

  // Scale the world to fit any screen, centred (with bars if needed)
  function fitToScreen() {
    const scale = Math.min(app.screen.width / DESIGN_WIDTH, app.screen.height / DESIGN_HEIGHT);
    world.scale.set(scale);
    world.x = (app.screen.width - DESIGN_WIDTH * scale) / 2;
    world.y = (app.screen.height - DESIGN_HEIGHT * scale) / 2;
  }
  app.renderer.on('resize', fitToScreen);
  fitToScreen();

  setVolume(loadVolume());

  // Phones only allow sound after a tap
  ['pointerdown', 'touchend', 'click'].forEach((type) => window.addEventListener(type, unlockAudio));

  // ---------- switching screens ----------
  // Only one screen (level select or a level) is shown at a time.

  let currentScreen = null;

  function show(buildScreen) {
    // Clean up the old screen: stop music, every animation and every timer
    stopMusic();
    gsap.globalTimeline.clear();
    if (currentScreen) currentScreen.destroy({ children: true });

    currentScreen = buildScreen();
    world.addChildAt(currentScreen, 1); // just above the mask, below pop-ups like the start screen
  }

  // Switch on the next moment, so we never destroy a button while it's still handling its own tap
  function goTo(buildScreen) {
    setTimeout(() => show(buildScreen), 0);
  }

  // ---------- opening a level ----------
  // A level's drawings are loaded first, then the level is shown.
  // While that happens, a small "loading…" note sits on top of the screen.

  const loadingText = new Text({
    text: 'loading…',
    style: { fontFamily: FONT, fontSize: 44, fill: 0xfdf6e3 },
  });
  loadingText.anchor.set(0.5);
  loadingText.position.set(DESIGN_WIDTH / 2, DESIGN_HEIGHT / 2);

  let opening = false; // stops a double tap from opening a level twice

  async function openLevel(number) {
    if (opening) return;
    opening = true;
    world.addChild(loadingText);

    await loadLevelArt(number);

    world.removeChild(loadingText);
    opening = false;
    show(() => levelScreen(number));

    // Quietly get the next level's drawings ready while this one is played
    loadLevelArt(number + 1);
  }

  function goToLevel(number) {
    setTimeout(() => openLevel(number), 0);
  }

  // Levels that have no music of their own get a quiet background track.
  // (Levels 1, 5 and 8 play their own music, so they get nothing here.)
  const BACKGROUND = {
    2: { song: 'chill', loudness: 0.35 },
    3: { song: 'rain', loudness: 0.9 }, // it's raining outside!
    4: { song: 'chill', loudness: 0.35 },
    6: { song: 'chill', loudness: 0.35 },
    7: { song: 'chill', loudness: 0.35 },
    9: { song: 'chill', loudness: 0.35 },
  };

  function menuScreen() {
    playBackground('chill');
    return createMainMenu({
      onPlay: () => goToLevel(nextLevelToPlay()),
      onLevelSelect: () => goTo(levelSelectScreen),
    });
  }

  // "Play" continues with the first level that's open but not beaten yet
  function nextLevelToPlay() {
    const next = LEVELS.find((l) => l.create && isUnlocked(l.number) && !isBeaten(l.number));
    return next ? next.number : 1;
  }

  function levelSelectScreen() {
    playBackground('chill');
    return createLevelSelect({
      onPick: (number) => goToLevel(number),
      onReset: () => goTo(levelSelectScreen),
      onBack: () => goTo(menuScreen),
    });
  }

  function levelScreen(number) {
    const level = LEVELS.find((l) => l.number === number);
    const screen = new Container();
    const bg = BACKGROUND[number];
    if (bg) playBackground(bg.song, bg.loudness);
    else stopBackground();

    screen.addChild(
      level.create(app, {
        onWin: () => {
          markBeaten(number); // only saved once all the ticks are done
          const next = LEVELS.find((l) => l.number === number + 1);
          const isLast = number === LEVELS.length;
          showWinBanner(screen, {
            levelNumber: number,
            subtitle: isLast ? 'You made a friend. Thanks for playing!' : undefined,
            onReplay: () => goToLevel(number),
            onMenu: () => goTo(levelSelectScreen),
            onNext: next && next.create ? () => goToLevel(next.number) : undefined,
          });
        },
      }),
    );

    const back = createButton('back', { width: 120, height: 56, fontSize: 30, color: 0xf2c66d, onTap: () => goTo(levelSelectScreen) });
    back.position.set(72, 70);
    screen.addChild(back);

    return screen;
  }

  // ---------- start the game ----------
  // Testing shortcut: add ?level=3 to the address to jump straight into a level.
  const testLevel = Number(new URLSearchParams(window.location.search).get('level'));
  if (LEVELS.some((l) => l.number === testLevel && l.create)) openLevel(testLevel);
  else show(menuScreen);
}

start();
