'use strict';
/* ===== Утилиты ===== */
const TAU = Math.PI * 2;
const clamp = (v, a, b) => v < a ? a : (v > b ? b : v);
const lerp  = (a, b, t) => a + (b - a) * t;
const rnd   = (a = 1, b) => (b === undefined) ? Math.random() * a : a + Math.random() * (b - a);
const rndi  = (a, b) => Math.floor(rnd(a, b + 1));
const pick  = arr => arr[Math.floor(Math.random() * arr.length)];
const chance= p => Math.random() < p;
const sign  = v => v < 0 ? -1 : (v > 0 ? 1 : 0);
const approach = (v, target, step) => v < target ? Math.min(v + step, target) : Math.max(v - step, target);
const dist2 = (ax, ay, bx, by) => { const dx = ax - bx, dy = ay - by; return dx * dx + dy * dy; };

function aabb(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}
function rectsOverlap(x1,y1,w1,h1, x2,y2,w2,h2){
  return x1 < x2+w2 && x1+w1 > x2 && y1 < y2+h2 && y1+h1 > y2;
}

/* Детерминированный ГПСЧ — чтобы уровни были одинаковыми при рестарте */
function makeRng(seed) {
  let s = seed >>> 0 || 1;
  return function () {
    s ^= s << 13; s >>>= 0;
    s ^= s >> 17;
    s ^= s << 5;  s >>>= 0;
    return s / 4294967296;
  };
}

/* ===== Ввод ===== */
const Input = {
  keys: {},
  pressed: {},
  map: {
    ArrowLeft:'left', KeyA:'left',
    ArrowRight:'right', KeyD:'right',
    ArrowUp:'up', KeyW:'up',
    ArrowDown:'down', KeyS:'down',
    Space:'jump', KeyZ:'jump',
    KeyX:'fire', KeyJ:'fire', KeyK:'fire', Enter:'start',
    ShiftLeft:'roll', ShiftRight:'roll',
    Escape:'pause', KeyP:'pause', KeyM:'mute',
    Digit1:'w1', Digit2:'w2', KeyQ:'swap', KeyE:'swap'
  },
  anyPressed: false,
  init() {
    addEventListener('keydown', e => {
      const a = this.map[e.code];
      if (a) { e.preventDefault(); if (!this.keys[a]) this.pressed[a] = true; this.keys[a] = true; this.anyPressed = true; }
      if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
      Audio8.unlock();
    }, { passive:false });
    addEventListener('keyup', e => {
      const a = this.map[e.code];
      if (a) { e.preventDefault(); this.keys[a] = false; }
    }, { passive:false });
    addEventListener('blur', () => { this.keys = {}; });

    // тач
    const t = document.getElementById('touch');
    if (matchMedia('(pointer:coarse)').matches) t.classList.remove('hidden');
    t.querySelectorAll('.tbtn').forEach(btn => {
      const a = btn.dataset.k;
      const on  = e => { e.preventDefault(); if (!this.keys[a]) this.pressed[a] = true; this.keys[a] = true; this.anyPressed = true; Audio8.unlock(); };
      const off = e => { e.preventDefault(); this.keys[a] = false; };
      btn.addEventListener('touchstart', on, {passive:false});
      btn.addEventListener('touchend', off, {passive:false});
      btn.addEventListener('touchcancel', off, {passive:false});
      btn.addEventListener('mousedown', on);
      btn.addEventListener('mouseup', off);
      btn.addEventListener('mouseleave', off);
    });
    // мышь: ЛКМ — атака, ПКМ — прыжок, любой клик — подтверждение в меню
    const cv = document.getElementById('game');
    const press = a => { if (!this.keys[a]) this.pressed[a] = true; this.keys[a] = true; this.anyPressed = true; };
    cv.addEventListener('pointerdown', () => { this.pressed.start = true; this.anyPressed = true; Audio8.unlock(); });
    cv.addEventListener('contextmenu', e => e.preventDefault());
    cv.addEventListener('mousedown', e => {
      Audio8.unlock();
      if (e.button === 0) press('fire');
      else if (e.button === 2) { e.preventDefault(); press('jump'); }
    });
    addEventListener('mouseup', e => {
      if (e.button === 0) this.keys.fire = false;
      else if (e.button === 2) this.keys.jump = false;
    });
  },
  down(a){ return !!this.keys[a]; },
  hit(a){ return !!this.pressed[a]; },
  endFrame(){ this.pressed = {}; }
};
