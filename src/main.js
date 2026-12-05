import './style.css';
import { Application, Container, Graphics } from 'pixi.js';
import gsap from 'gsap';
import { DESIGN_WIDTH, DESIGN_HEIGHT } from './config.js';
import { unlockAudio, stopMusic, setVolume, playBackground, stopBackground } from './audio.js';
import { LEVELS } from './levels/index.js';
import { markBeaten, isBeaten, isUnlocked, loadVolume } from './progress.js';
import { createMainMenu } from './ui/mainMenu.js';
import { createLevelSelect } from './ui/levelSelect.js';
import { showWinBanner } from './ui/winBanner.js';
import { createButton } from './ui/button.js';
import { loadArt } from './art/art.js';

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

  // Load your drawings (missing ones fall back to placeholders)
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
      onPlay: () => goTo(() => levelScreen(nextLevelToPlay())),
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
      onPick: (number) => goTo(() => levelScreen(number)),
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
            onReplay: () => goTo(() => levelScreen(number)),
            onMenu: () => goTo(levelSelectScreen),
            onNext: next && next.create ? () => goTo(() => levelScreen(next.number)) : undefined,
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
  if (LEVELS.some((l) => l.number === testLevel && l.create)) show(() => levelScreen(testLevel));
  else show(menuScreen);
}

start();
