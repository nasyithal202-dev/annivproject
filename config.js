/* ============================================================
   CONFIG — shared constants, pose guides, editor options, state
   ============================================================ */

const CONFIG = {
  TOTAL_FRAMES: 6,
  COUNTDOWN_FROM: 3,
  STRIP_PHOTO_W: 480,   // base render width per photo cell
  STRIP_PHOTO_H: 360,
  STRIP_GUTTER: 14,
  STRIP_PADDING: 24,
};

const POSES = [
  { emoji: '❤️', label: 'Make a heart' },
  { emoji: '✌️', label: 'Peace sign' },
  { emoji: '😊', label: 'Big smile' },
  { emoji: '🤗', label: 'Warm hug' },
  { emoji: '😘', label: 'Blow a kiss' },
  { emoji: '🫶', label: 'Heart hands' },
];

const STICKERS = ['❤️','🐻','🌸','🎀','⭐','🐰','🍓','☁️','😊'];

const FRAMES = [
  { id: 'pink',     name: 'Pink',     color: '#FF8FB8' },
  { id: 'cream',    name: 'Cream',    color: '#FFEFE2' },
  { id: 'lavender', name: 'Lavender', color: '#C9B6F2' },
  { id: 'blue',     name: 'Blue',     color: '#B7DCFA' },
  { id: 'white',    name: 'White',    color: '#FFFFFF' },
];

const BACKGROUNDS = [
  { id: 'cloud',       name: 'Cloud ☁️' },
  { id: 'hearts',      name: 'Hearts 💕' },
  { id: 'stars',       name: 'Stars ⭐' },
  { id: 'flowers',     name: 'Flowers 🌸' },
  { id: 'korean-grid',  name: 'Korean Grid' },
  { id: 'notebook',    name: 'Notebook' },
  { id: 'polaroid',    name: 'Polaroid' },
];

const FILTERS = [
  { id: 'none',    name: 'Natural', css: 'none' },
  { id: 'soft',    name: 'Soft',    css: 'brightness(1.08) contrast(0.95) saturate(1.05) blur(0.3px)' },
  { id: 'vintage', name: 'Vintage', css: 'sepia(0.25) contrast(1.05) saturate(0.85) brightness(1.02)' },
  { id: 'dreamy',  name: 'Dreamy',  css: 'brightness(1.12) contrast(0.9) saturate(1.15) blur(0.5px)' },
  { id: 'pastel',  name: 'Pastel',  css: 'brightness(1.1) saturate(0.7) contrast(0.92)' },
  { id: 'warm',    name: 'Warm',    css: 'sepia(0.15) saturate(1.2) brightness(1.05)' },
  { id: 'cold',    name: 'Cold',    css: 'saturate(0.9) brightness(1.02) hue-rotate(-8deg)' },
];

/* ---------------- Global mutable app state ---------------- */
const STATE = {
  difficulty: 'medium',
  pieceCount: 24,
  photos: [],         // array of dataURLs (6 captures), mirrored
  currentFrameIndex: 0,
  facingMode: 'user',
  frameColor: 'pink',
  backgroundStyle: 'cloud',
  filter: 'none',
  placedStickers: [], // {emoji, x, y (relative 0-1), rotation, scale}
  musicMuted: true,
  puzzleSolved: false,
};

/* ---------------- Tiny helpers ---------------- */
function $(sel, root = document){ return root.querySelector(sel); }
function $all(sel, root = document){ return Array.from(root.querySelectorAll(sel)); }
function rand(min, max){ return Math.random() * (max - min) + min; }
function clamp(v, min, max){ return Math.max(min, Math.min(max, v)); }

function showToast(msg, duration = 2200){
  const toast = $('#toast');
  toast.textContent = msg;
  toast.classList.add('is-visible');
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => toast.classList.remove('is-visible'), duration);
}
