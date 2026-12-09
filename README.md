# Frogtastic Day

A mobile-first puzzle game about ruining a grumpy rain frog's day.
Built with **PixiJS**, **GSAP**, **Adobe Photoshop**.

**Play it:** https://nev-hris.github.io/Frogtastic-Day/

![Frogtastic Day screenshot](docs/frogtastic-day.webp)

## Features

- 9 levels, each with its own little prank to pull on the frog
- Mobile-first touch controls, scaled to fit any phone screen (works with a mouse too)
- Tilt your phone to play level 2 (or just swipe)
- A to-do note in every level with picture hints: get stuck and the next one wiggles
- Saved progress: beaten levels unlock the next one, and "Play" picks up where you left off
- Sound effects, music for each level and a volume setting in Options
- Hand-drawn art and a hand-made font

## Controls

- **Tap** things to poke, open or switch them on
- **Drag** things to pick them up and move them
- **Swipe** left and right to tilt the table in level 2
- **Tilt** your phone instead: tap the **tilt phone** button in level 2
- **Desktop:** click to tap, and click and drag to drag or swipe

## The levels

1. The Nap Interrupted
2. Breakfast Hostage (swipe or tilt your phone)
3. The Umbrella Trap
4. The Wi-Fi Rage
5. The Gift That Bites Back
6. The Masterpiece
7. The Squeaky Floorboard
8. The Bubble Bath Ambush
9. Evicted (the finale)

**Testing shortcut:** add `?level=5` to the address (e.g. `http://localhost:5173/?level=5`) to jump straight into a level.

## Built with

- [PixiJS](https://pixijs.com/) 8.23
- [GSAP](https://gsap.com/) 3.15
- [Vite](https://vite.dev/) 8.3
- Adobe Photoshop for all the art

## Play locally

```bash
npm install
npm run dev
```

Vite prints a **Network** address (e.g. `http://192.168.1.20:5173`). Open it on your phone (same Wi-Fi).

## Project structure

```
src/
  main.js            starts Pixi, scales the game to fit any phone, switches screens
  config.js          design size, font, colours
  frog.js            the paper-puppet frog (faces, accessories, cold/wet looks, speech)
  audio.js           sound effects, music and volume (made with code)
  progress.js        saves beaten levels and the volume setting (localStorage)
  drag.js            drag helper for touch and mouse
  art/art.js         loads your drawings from public/assets (missing ones use placeholders)
  art/room.js        bedroom drawings (Level 1)
  art/props.js       every other prop: your drawing, sized and placed (or a placeholder)
  art/icons.js       Level 1 to-do hint icons
  levels/index.js    list of all 9 levels
  levels/kit.js      shared helpers every level uses (to-do note, taps, hops...)
  levels/level1.js … level9.js   one file per level
  ui/                main menu + options, level select, to-do note + hints, win banner, buttons
```

## Art

All the art is hand-drawn in Photoshop and lives in `public/assets/` (backgrounds, props, frog puppet parts, UI). `src/art/art.js` lists every file and loads them at startup; anything missing falls back to a simple placeholder shape, so the game always runs.
