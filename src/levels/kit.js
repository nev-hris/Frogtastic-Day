import { Container } from 'pixi.js';
import gsap from 'gsap';
import { DESIGN_WIDTH } from '../config.js';
import { sfx } from '../audio.js';
import { createTodoList } from '../ui/todoList.js';

// ------------------------------------------------------------
// A small toolkit every level (2–9) uses, so each level file
// only has to describe its own puzzle.
//
//   const kit = createLevelKit(app, { hints: [...], onWin });
//   kit.scene      → the level's container (return it at the end)
//   kit.state      → { busy, finished } shared flags
//   kit.add(thing, zIndex)        → add something to the scene
//   kit.tap(thing, fn)            → make something tappable
//   kit.complete('key')           → tick a to-do item, returns true when all are done
//   kit.win()                     → finish the level
//   kit.every(seconds, fn)        → repeat something (stops when the level closes)
//   kit.onFrame(fn)               → run fn(deltaSeconds) every frame
//   kit.onCleanup(fn)             → run fn when the level closes
//   kit.hop(tl, frog, x, y, opts) → add a hop to a GSAP timeline
//   kit.squash(tl, frog)          → add a landing squash to a timeline
// ------------------------------------------------------------

export function createLevelKit(app, { hints, onWin, todoColumns }) {
  const scene = new Container();
  scene.sortableChildren = true; // higher zIndex = drawn on top

  const state = { busy: false, finished: false };
  const done = {};
  hints.forEach((h) => (done[h.key] = false));

  // to-do note
  const todo = createTodoList(hints, { columns: todoColumns });
  todo.position.set(Math.max((DESIGN_WIDTH - todo.totalWidth) / 2 + 30, 140), 40); // room for the back button
  todo.zIndex = 1000;
  scene.addChild(todo);
  todo.startHints(30);

  // things to undo when the level is closed
  const cleanups = [];
  scene.on('destroyed', () => cleanups.forEach((fn) => fn()));

  function add(thing, zIndex = 0) {
    thing.zIndex = zIndex;
    scene.addChild(thing);
    return thing;
  }

  function tap(thing, fn) {
    thing.eventMode = 'static';
    thing.cursor = 'pointer';
    thing.on('pointertap', (event) => {
      if (state.finished) return;
      fn(event);
    });
    return thing;
  }

  function complete(key) {
    if (!done[key]) {
      done[key] = true;
      todo.tick(key);
      sfx.tick();
    }
    return Object.values(done).every(Boolean);
  }

  function isDone(key) {
    return done[key];
  }

  function win() {
    if (state.finished) return;
    state.finished = true;
    state.busy = true;
    sfx.win();
    onWin();
  }

  function onFrame(fn) {
    const wrapped = (ticker) => fn(Math.min(ticker.deltaMS / 1000, 0.05));
    app.ticker.add(wrapped);
    cleanups.push(() => app.ticker.remove(wrapped));
  }

  function every(seconds, fn) {
    const id = setInterval(() => {
      if (!state.finished) fn();
    }, seconds * 1000);
    cleanups.push(() => clearInterval(id));
  }

  function onCleanup(fn) {
    cleanups.push(fn);
  }

  function squash(tl, frog) {
    const size = frog.size || frog.scale.x;
    tl.to(frog.scale, { x: size * 1.18, y: size * 0.78, duration: 0.08 });
    tl.to(frog.scale, { x: size, y: size, duration: 0.3, ease: 'back.out(3)' });
  }

  function hop(tl, frog, x, y, { height = 70, duration = 0.4 } = {}) {
    tl.to(frog, { x, duration, ease: 'none' });
    tl.to(frog, { y: () => Math.min(frog.y, y) - height, duration: duration / 2, ease: 'power2.out' }, '<');
    tl.to(frog, { y, duration: duration / 2, ease: 'power2.in' }, '>');
    tl.call(() => sfx.pop());
    squash(tl, frog);
  }

  // Walk = a few small hops in a row
  function walk(tl, frog, x, y, { steps = 3, height = 30 } = {}) {
    let fromX;
    tl.call(() => {
      fromX = frog.x;
      frog.face(x < frog.x ? -1 : 1);
    });
    for (let i = 1; i <= steps; i++) {
      hop(tl, frog, () => fromX + ((x - fromX) * i) / steps, y, { height, duration: 0.3 });
    }
  }

  return { scene, state, todo, add, tap, complete, isDone, win, onFrame, every, onCleanup, hop, walk, squash };
}

// Is a point within `radius` of an object?
export function near(thing, x, y, radius) {
  return Math.hypot(thing.x - x, thing.y - y) < radius;
}

// Quick "nope" shake
export function shake(thing, amount = 8) {
  const startX = thing.x;
  return gsap.fromTo(thing, { x: startX - amount }, { x: startX, duration: 0.4, ease: 'elastic.out(1, 0.3)' });
}

// Bounce something to show it was tapped
export function bounce(thing) {
  const sx = thing.scale.x;
  const sy = thing.scale.y;
  return gsap.fromTo(thing.scale, { x: sx * 1.15, y: sy * 0.85 }, { x: sx, y: sy, duration: 0.35, ease: 'back.out(3)' });
}
