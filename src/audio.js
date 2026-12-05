// ------------------------------------------------------------
// Tiny Web Audio sound kit.
//
// Real recordings are used when they exist:
//   public/assets/audio/sfx/<name>.mp3   → sound effects (pop, meow, splash...)
//   public/assets/audio/<name>.mp3       → music (lullaby, pop, metal, chill, jingle, rain)
// Any file that's missing falls back to the little sound made with code below,
// so you can add recordings one at a time.
// ------------------------------------------------------------

let ctx = null; // the AudioContext (created on the first tap)
let master = null; // main volume knob
let distortion = null; // used by the heavy metal music
let volume = 0.8; // 0 = silent, 1 = loudest (set from the Options screen)

// Change the overall volume (0 to 1)
export function setVolume(value) {
  volume = Math.max(0, Math.min(1, value));
  if (master) master.gain.value = volume * 0.75;
}

export function getVolume() {
  return volume;
}

// Phones block sound until the player taps. Call this on the first tap.
export function unlockAudio() {
  if (!ctx) {
    ctx = new (window.AudioContext || window.webkitAudioContext)();

    master = ctx.createGain();
    master.gain.value = volume * 0.75;
    master.connect(ctx.destination);

    // Distortion for the guitar sound
    const shaper = ctx.createWaveShaper();
    shaper.curve = makeDistortionCurve(300);
    const distVolume = ctx.createGain();
    distVolume.gain.value = 0.35;
    shaper.connect(distVolume).connect(master);
    distortion = shaper;

    // Older iPhones also need a tiny silent sound played during the tap
    const silent = ctx.createBuffer(1, 1, 22050);
    const src = ctx.createBufferSource();
    src.buffer = silent;
    src.connect(ctx.destination);
    src.start(0);
  }
  if (ctx.state === 'suspended') ctx.resume();
  loadSoundFiles();
  startPendingBackground();
}

// ---------- your recorded sound effects ----------

const SFX_NAMES = [
  'pop', 'squish', 'grumble', 'splash', 'whoosh', 'thud', 'giggle', 'sneezeBuildUp', 'sneeze', 'tick', 'win', 'brr',
  'knock', 'ring', 'chirp', 'creak', 'squeak', 'meow', 'crash', 'boing', 'screw', 'chime', 'hello',
];
// How loud each recording plays (1 = as recorded). Tweak these to balance them.
const SFX_VOLUME = { pop: 0.5, tick: 0.6, creak: 0.7, screw: 0.6, grumble: 0.8, ring: 0.6, win: 0.8 };

const recorded = {}; // name → decoded sound
let filesRequested = false;

function loadSoundFiles() {
  if (filesRequested) return;
  filesRequested = true;
  SFX_NAMES.forEach(async (name) => {
    try {
      const response = await fetch(`assets/audio/sfx/${name}.mp3`);
      if (!response.ok) return; // not recorded yet → the code version is used
      recorded[name] = await ctx.decodeAudioData(await response.arrayBuffer());
    } catch {
      // missing or unreadable → keep the code version
    }
  });
}

// Plays your recording of a sound. Returns false if there isn't one.
function playRecorded(name) {
  if (!isReady() || !recorded[name]) return false;
  const src = ctx.createBufferSource();
  src.buffer = recorded[name];
  src.playbackRate.value = 0.95 + Math.random() * 0.1; // tiny pitch wobble, so repeats don't sound robotic
  const gain = ctx.createGain();
  gain.gain.value = SFX_VOLUME[name] ?? 1;
  src.connect(gain).connect(master);
  src.start();
  return true;
}

function isReady() {
  return ctx && ctx.state === 'running';
}

// ---------- building blocks ----------

// A single beep that can slide from one pitch to another
function tone({ type = 'sine', from, to = from, duration = 0.2, volume = 0.3, delay = 0, out = master }) {
  if (!isReady()) return;
  const t = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(from, t);
  osc.frequency.exponentialRampToValueAtTime(to, t + duration);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(volume, t + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
  osc.connect(gain).connect(out);
  osc.start(t);
  osc.stop(t + duration + 0.05);
}

// A burst of "shhh" noise, shaped by a filter
let noiseBuffer = null;
function noise({ duration = 0.3, volume = 0.3, filter = 'lowpass', freq = 1000, freqTo = freq, q = 1, delay = 0 }) {
  if (!isReady()) return;
  if (!noiseBuffer) {
    noiseBuffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  const t = ctx.currentTime + delay;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer;
  const f = ctx.createBiquadFilter();
  f.type = filter;
  f.Q.value = q;
  f.frequency.setValueAtTime(freq, t);
  f.frequency.exponentialRampToValueAtTime(freqTo, t + duration);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(volume, t + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
  src.connect(f).connect(gain).connect(master);
  src.start(t);
  src.stop(t + duration + 0.05);
}

function makeDistortionCurve(amount) {
  const n = 44100;
  const curve = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const x = (i * 2) / n - 1;
    curve[i] = ((3 + amount) * x * 20 * (Math.PI / 180)) / (Math.PI + amount * Math.abs(x));
  }
  return curve;
}

// ---------- sound effects ----------

export const sfx = {
  pop() {
    tone({ from: 900, to: 200, duration: 0.12, volume: 0.4 });
  },
  squish() {
    noise({ duration: 0.25, freq: 2200, freqTo: 200, volume: 0.45 });
    tone({ from: 220, to: 70, duration: 0.22, volume: 0.35 });
  },
  grumble() {
    tone({ type: 'sawtooth', from: 110, to: 70, duration: 0.55, volume: 0.12 });
    tone({ type: 'sawtooth', from: 92, to: 58, duration: 0.5, volume: 0.1, delay: 0.1 });
  },
  splash() {
    noise({ duration: 0.45, filter: 'bandpass', freq: 3000, freqTo: 500, q: 0.8, volume: 0.45 });
    for (let i = 0; i < 4; i++) {
      tone({ from: 700 + Math.random() * 900, to: 1500, duration: 0.06, volume: 0.15, delay: 0.05 + i * 0.07 });
    }
  },
  whoosh() {
    noise({ duration: 0.8, filter: 'bandpass', freq: 250, freqTo: 1400, q: 1.2, volume: 0.4 });
  },
  thud() {
    tone({ from: 160, to: 40, duration: 0.3, volume: 0.6 });
    noise({ duration: 0.15, freq: 500, volume: 0.35 });
  },
  giggle() {
    [0, 0.1, 0.2].forEach((d, i) => tone({ type: 'triangle', from: 700 + i * 80, to: 900 + i * 80, duration: 0.08, volume: 0.2, delay: d }));
  },
  sneezeBuildUp() {
    tone({ type: 'triangle', from: 300, to: 600, duration: 0.4, volume: 0.15 });
  },
  sneeze() {
    noise({ duration: 0.35, filter: 'highpass', freq: 1800, freqTo: 900, volume: 0.6 });
    tone({ type: 'square', from: 500, to: 180, duration: 0.2, volume: 0.15 });
  },
  tick() {
    tone({ type: 'triangle', from: 600, to: 1200, duration: 0.15, volume: 0.3 });
    tone({ type: 'triangle', from: 900, to: 1800, duration: 0.2, volume: 0.25, delay: 0.1 });
  },
  win() {
    [523, 659, 784, 1047].forEach((f, i) => tone({ type: 'triangle', from: f, duration: 0.3, volume: 0.25, delay: i * 0.12 }));
  },
  brr() {
    noise({ duration: 0.5, freq: 900, freqTo: 400, volume: 0.25 });
    tone({ type: 'triangle', from: 300, to: 280, duration: 0.5, volume: 0.08 });
  },
  knock() {
    [0, 0.18, 0.36].forEach((d) => {
      tone({ from: 220, to: 90, duration: 0.12, volume: 0.6, delay: d });
      noise({ duration: 0.06, freq: 1200, volume: 0.3, delay: d });
    });
  },
  ring() {
    for (let i = 0; i < 8; i++) tone({ type: 'square', from: i % 2 ? 1400 : 1150, duration: 0.07, volume: 0.08, delay: i * 0.07 });
  },
  chirp() {
    tone({ type: 'sine', from: 2200, to: 3200, duration: 0.08, volume: 0.15 });
    tone({ type: 'sine', from: 2400, to: 3400, duration: 0.08, volume: 0.15, delay: 0.12 });
  },
  creak() {
    tone({ type: 'sawtooth', from: 180, to: 240, duration: 0.3, volume: 0.05 });
  },
  squeak() {
    tone({ type: 'sawtooth', from: 500, to: 950, duration: 0.25, volume: 0.25 });
    tone({ type: 'sawtooth', from: 950, to: 420, duration: 0.35, volume: 0.25, delay: 0.22 });
  },
  meow() {
    tone({ type: 'triangle', from: 450, to: 900, duration: 0.25, volume: 0.3 });
    tone({ type: 'triangle', from: 900, to: 380, duration: 0.45, volume: 0.3, delay: 0.22 });
  },
  crash() {
    noise({ duration: 0.7, freq: 3000, freqTo: 300, volume: 0.5 });
    tone({ from: 140, to: 40, duration: 0.4, volume: 0.6 });
  },
  boing() {
    tone({ type: 'square', from: 150, to: 900, duration: 0.25, volume: 0.15 });
    tone({ type: 'sine', from: 900, to: 300, duration: 0.4, volume: 0.25, delay: 0.2 });
  },
  screw() {
    tone({ type: 'square', from: 1600, to: 1300, duration: 0.05, volume: 0.1 });
  },
  chime() {
    tone({ type: 'triangle', from: 880, duration: 0.25, volume: 0.2 });
    tone({ type: 'triangle', from: 1320, duration: 0.35, volume: 0.2, delay: 0.1 });
  },
  hello() {
    tone({ type: 'triangle', from: 300, to: 420, duration: 0.2, volume: 0.2 });
    tone({ type: 'triangle', from: 420, to: 280, duration: 0.3, volume: 0.2, delay: 0.2 });
  },
};

// Use the recording when there is one, otherwise the code version above
for (const name of Object.keys(sfx)) {
  const madeWithCode = sfx[name];
  sfx[name] = () => {
    if (!playRecorded(name)) madeWithCode();
  };
}

// ---------- looping music for the boombox ----------

const SONGS = {
  lullaby: {
    beat: 0.42,
    play(step) {
      const notes = [523, 659, 784, 659, 587, 698, 880, 698];
      tone({ from: notes[step % notes.length], duration: 0.6, volume: 0.12 });
    },
  },
  pop: {
    beat: 0.24,
    play(step) {
      const bass = [131, 131, 175, 196];
      if (step % 2 === 0) tone({ type: 'square', from: bass[Math.floor(step / 2) % 4], duration: 0.2, volume: 0.1 });
      noise({ duration: 0.05, filter: 'highpass', freq: 6000, volume: 0.12 });
      if (step % 4 === 0) tone({ from: 120, to: 50, duration: 0.15, volume: 0.4 });
    },
  },
  jingle: {
    beat: 0.22,
    play(step) {
      const tune = [659, 659, 784, 659, 523, 587, 659, 0, 698, 698, 659, 587, 523, 587, 523, 0];
      const f = tune[step % tune.length];
      if (f) tone({ type: 'triangle', from: f, duration: 0.2, volume: 0.15 });
      if (step % 2 === 0) tone({ type: 'sine', from: 5000, to: 4000, duration: 0.05, volume: 0.05 }); // sleigh bells
    },
  },
  chill: {
    beat: 0.6,
    play(step) {
      const chords = [[262, 330, 392], [220, 262, 330], [175, 220, 262], [196, 247, 294]];
      if (step % 2 === 0) chords[Math.floor(step / 2) % 4].forEach((f) => tone({ type: 'sine', from: f, duration: 1.1, volume: 0.06 }));
      tone({ type: 'triangle', from: [523, 587, 659, 784][step % 4], duration: 0.4, volume: 0.05 });
    },
  },
  hum: {
    beat: 0.5,
    play() {
      tone({ type: 'sawtooth', from: 95, to: 98, duration: 0.55, volume: 0.025 });
    },
  },
  metal: {
    beat: 0.13,
    play(step) {
      const riff = [82, 82, 98, 82, 110, 82, 98, 73];
      const f = riff[step % riff.length];
      tone({ type: 'sawtooth', from: f, duration: 0.12, volume: 0.5, out: distortion });
      tone({ type: 'sawtooth', from: f * 1.5, duration: 0.12, volume: 0.35, out: distortion });
      if (step % 2 === 0) tone({ from: 130, to: 40, duration: 0.14, volume: 0.7 }); // kick drum
      if (step % 4 === 2) noise({ duration: 0.12, filter: 'highpass', freq: 1500, volume: 0.45 }); // snare
    },
  },
};

let musicTimer = null;

// Your music files: an <audio> element per song, routed through the volume knob
const songElements = {};
let currentSong = null; // the <audio> playing right now (if any)

function songElement(name) {
  if (!ctx) return null;
  if (!(name in songElements)) {
    const el = new Audio(`assets/audio/${name}.mp3`);
    el.loop = true;
    el.preload = 'auto';
    el.failed = false;
    el.addEventListener('error', () => (el.failed = true));
    const gain = ctx.createGain();
    gain.gain.value = 0.6; // music sits a bit under the sound effects
    ctx.createMediaElementSource(el).connect(gain).connect(master);
    el.gain = gain;
    songElements[name] = el;
  }
  return songElements[name];
}

export function playMusic(name) {
  stopMusic();
  duckBackground(true);
  const el = SONG_FILES.includes(name) ? songElement(name) : null;
  if (el && !el.failed) {
    currentSong = el;
    el.gain.gain.value = 0.6; // (the same song may have been playing quietly as background music)
    el.currentTime = 0;
    el.play().catch(() => {});
    // if the file turns out to be missing, play the code version instead
    el.onerror = () => currentSong === el && playCodeSong(name);
    return;
  }
  playCodeSong(name);
}

function playCodeSong(name) {
  const song = SONGS[name];
  if (!song) return;
  let step = 0;
  song.play(step++);
  musicTimer = setInterval(() => song.play(step++), song.beat * 1000);
}

export function stopMusic() {
  clearInterval(musicTimer);
  musicTimer = null;
  if (currentSong) {
    currentSong.pause();
    currentSong.onerror = null;
    currentSong = null;
  }
  duckBackground(false);
}

// Songs that can come from a file (the hum stays made with code)
const SONG_FILES = ['lullaby', 'pop', 'metal', 'chill', 'jingle'];

// ---------- background music (menus and the quieter levels) ----------
// Separate from the boombox/radio music above: it keeps playing between
// the menu and the level select, and goes quiet while a level's own music plays.

let background = null; // { el, loudness }

export function playBackground(name = 'chill', loudness = 1) {
  if (!ctx) {
    // sound isn't allowed until the first tap: start it then
    pendingBackground = { name, loudness };
    return;
  }
  const el = songElement(name);
  if (!el || el.failed) return;
  if (background && background.el !== el) background.el.pause();
  background = { el, loudness };
  el.gain.gain.value = 0.6 * loudness;
  if (el.paused) el.play().catch(() => {});
}

export function stopBackground() {
  pendingBackground = null;
  if (background) background.el.pause();
  background = null;
}

function duckBackground(quiet) {
  if (!background) return;
  background.el.gain.gain.value = quiet ? 0 : 0.6 * background.loudness;
}

// background music asked for before the first tap
let pendingBackground = null;
export function startPendingBackground() {
  if (pendingBackground && ctx) {
    const { name, loudness } = pendingBackground;
    pendingBackground = null;
    playBackground(name, loudness);
  }
}
