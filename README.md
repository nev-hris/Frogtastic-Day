# Frogtastic Day

A mobile-first puzzle game about ruining a grumpy rain frog's day.
Built with **PixiJS**, **GSAP**, **Adobe Photoshop**.

**Play it:** https://nev-hris.github.io/Frogtastic-Day/

![Frogtastic Day screenshot](docs/frogtastic-day.webp)

## Play locally

```bash
npm install
npm run dev
```

Vite prints a **Network** address (e.g. `http://192.168.1.20:5173`). Open it on your phone (same Wi-Fi).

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

## Art and font

All the art is hand-drawn in Photoshop and lives in `public/assets/` (backgrounds, props, frog puppet parts, UI). `src/art/art.js` lists every file and loads them at startup; anything missing falls back to a simple placeholder shape, so the game always runs.
