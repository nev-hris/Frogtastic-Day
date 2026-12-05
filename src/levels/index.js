import { createLevel1 } from './level1.js';
import { createLevel2 } from './level2.js';
import { createLevel3 } from './level3.js';
import { createLevel4 } from './level4.js';
import { createLevel5 } from './level5.js';
import { createLevel6 } from './level6.js';
import { createLevel7 } from './level7.js';
import { createLevel8 } from './level8.js';
import { createLevel9 } from './level9.js';

// The list of all levels.
// `create` is the function that builds the level. A level that isn't built yet can use `create: null`,
// and the level select shows it as "soon".
export const LEVELS = [
  { number: 1, title: 'The Nap Interrupted', create: createLevel1 },
  { number: 2, title: 'Breakfast Hostage', create: createLevel2 },
  { number: 3, title: 'The Umbrella Trap', create: createLevel3 },
  { number: 4, title: 'The Wi-Fi Rage', create: createLevel4 },
  { number: 5, title: 'The Gift That Bites Back', create: createLevel5 },
  { number: 6, title: 'The Masterpiece', create: createLevel6 },
  { number: 7, title: 'The Squeaky Floorboard', create: createLevel7 },
  { number: 8, title: 'The Bubble Bath Ambush', create: createLevel8 },
  { number: 9, title: 'Evicted', create: createLevel9 },
];
