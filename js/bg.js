'use strict';
/* ==========================================================
   BG — параллаксные фоны: заброшенный постсоветский город
   ========================================================== */

const THEMES = [
  { // 0 — пыльный закат над Иваново
    name: 'dusk',
    sky: ['#3b2a34', '#6b4438', '#a5663f', '#d99a5a'],
    far: '#2b2230', farL: '#3a2c3a',
    mid: '#241d28', midL: '#31262f',
    near: '#1d1520', nearL: '#33253a',
    win: '#ffcf78', winRare: 0.10,
    fog: 'rgba(190,130,80,0.10)', ash: '#d8b48c', sun: '#ffd08a'
  },
  { // 1 — ночь
    name: 'night',
    sky: ['#06070f', '#0b0f1e', '#141b33', '#233052'],
    far: '#0d1120', farL: '#151c30',
    mid: '#0a0e1a', midL: '#131a2a',
    near: '#0b0f1c', nearL: '#1a2238',
    win: '#ffe08a', winRare: 0.16,
    fog: 'rgba(60,90,160,0.10)', ash: '#8fa4c8', sun: '#cfe0ff'
  },
  { // 2 — токсичный туман (Чернобыль)
    name: 'toxic',
    sky: ['#101a12', '#1a2c1c', '#2d4426', '#4f6b32'],
    far: '#16241a', farL: '#1f3323',
    mid: '#101c14', midL: '#1a2a1c',
    near: '#0e1a11', nearL: '#1d3222',
    win: '#c8ff8a', winRare: 0.08,
    fog: 'rgba(120,200,90,0.12)', ash: '#a8e07a', sun: '#b8f07a'
  },
  { // 3 — свинцовый дождь
    name: 'rain',
    sky: ['#1a1d24', '#272c36', '#39404c', '#4c5462'],
    far: '#232833', farL: '#2e3542',
    mid: '#1a1e27', midL: '#242a36',
    near: '#151a22', nearL: '#28303c',
    win: '#ffd9a0', winRare: 0.09,
    fog: 'rgba(150,165,190,0.13)', ash: '#aab6c8', sun: '#8f9db4'
  },
  { // 4 — багровое небо (босс)
    name: 'blood',
    sky: ['#12060a', '#2b0a12', '#57121c', '#8c1f24'],
    far: '#1d0a10', farL: '#2c1018',
    mid: '#150709', midL: '#230c11',
    near: '#12070a', nearL: '#241014',
    win: '#ff9a5a', winRare: 0.13,
    fog: 'rgba(200,50,50,0.12)', ash: '#e07a5a', sun: '#ff6a4a'
  }
];

const BG = {
  W: 480, H: 270,
  layers: null, theme: null, particles: [], rain: [],

  build(seed, themeIdx) {
    const th = THEMES[themeIdx % THEMES.length];
    this.theme = th;
    const R = makeRng(seed * 7919 + 13);
    const LW = 960; // ширина тайла слоя

    /* --- дальний слой: трубы, градирни, силуэты --- */
    const far = document.createElement('canvas'); far.width = LW; far.height = this.H;
    const f = far.getContext('2d');
    for (let i = 0; i < 26; i++) {
      const x = Math.floor(R() * LW);
      const w = 14 + Math.floor(R() * 34);
      const h = 24 + Math.floor(R() * 60);
      const yb = 186 + Math.floor(R() * 10);
      f.fillStyle = th.far; f.fillRect(x, yb - h, w, h);
      f.fillStyle = th.farL; f.fillRect(x, yb - h, 1, h);
      f.fillRect(x, yb - h, w, 1);
    }
    // градирня (как в Чернобыле)
    const ctX = Math.floor(R() * (LW - 200)) + 60;
    this._coolingTower(f, ctX, 190, 56, 86, th);
    this._coolingTower(f, ctX + 74, 190, 40, 62, th);
    // трубы ТЭЦ с полосами
    for (let i = 0; i < 3; i++) {
      const x = 120 + i * 300 + Math.floor(R() * 80);
      const h = 90 + Math.floor(R() * 40);
      f.fillStyle = th.far; f.fillRect(x, 190 - h, 9, h);
      f.fillStyle = '#5a2e28'; for (let k = 0; k < 4; k++) f.fillRect(x, 190 - h + 8 + k * 16, 9, 4);
      f.fillStyle = th.farL; f.fillRect(x, 190 - h, 1, h);
      f.fillStyle = '#e04a3a'; f.fillRect(x + 3, 190 - h - 2, 3, 2);
    }
    // краны
    for (let i = 0; i < 4; i++) this._crane(f, Math.floor(R() * LW), 190, 40 + Math.floor(R() * 30), th.far, th.farL);

    /* --- средний слой: хрущёвки --- */
    const mid = document.createElement('canvas'); mid.width = LW; mid.height = this.H;
    const m = mid.getContext('2d');
    let mx = -20;
    while (mx < LW + 40) {
      const w = 46 + Math.floor(R() * 46);
      const floors = 4 + Math.floor(R() * 6);
      const h = floors * 13 + 8;
      const yb = 206;
      this._block(m, mx, yb - h, w, h, floors, th, R);
      mx += w + 3 + Math.floor(R() * 12);
    }

    /* --- ближний слой: гаражи, заборы, деревья, столбы --- */
    const near = document.createElement('canvas'); near.width = LW; near.height = this.H;
    const n = near.getContext('2d');
    let nx = 0;
    while (nx < LW) {
      const r = R();
      if (r < 0.3) { this._garages(n, nx, 209, 3 + Math.floor(R() * 3), th); nx += 70; }
      else if (r < 0.55) { this._fence(n, nx, 210, 40 + Math.floor(R() * 40), th); nx += 60; }
      else if (r < 0.78) { this._tree(n, nx + 10, 211, 26 + Math.floor(R() * 22), th, R); nx += 40; }
      else { this._pole(n, nx + 12, 211, 46 + Math.floor(R() * 20), th); nx += 54; }
    }
    // земля дальнего плана
    n.fillStyle = th.near; n.fillRect(0, 208, LW, this.H - 208);

    this.layers = { far, mid, near, LW };

    /* частицы: пепел / дождь */
    this.particles = [];
    for (let i = 0; i < 60; i++) {
      this.particles.push({ x: R() * this.W, y: R() * this.H, s: 0.25 + R() * 0.7, vy: 4 + R() * 12, ph: R() * 6 });
    }
    this.rain = [];
    if (th.name === 'rain') {
      for (let i = 0; i < 90; i++) this.rain.push({ x: R() * this.W, y: R() * this.H, v: 220 + R() * 140, l: 5 + R() * 7 });
    }
  },

  _coolingTower(g, x, yb, w, h, th) {
    for (let i = 0; i < h; i++) {
      const t = i / h;
      const ww = Math.round(w * (1 - 0.42 * Math.sin(t * Math.PI * 0.62)));
      g.fillStyle = th.far;
      g.fillRect(x + Math.round((w - ww) / 2), yb - h + i, ww, 1);
      if (i % 9 === 0) { g.fillStyle = th.farL; g.fillRect(x + Math.round((w - ww) / 2), yb - h + i, ww, 1); }
    }
    g.fillStyle = th.farL;
    g.fillRect(x + Math.round(w * 0.28), yb - h, Math.round(w * 0.44), 2);
  },

  _crane(g, x, yb, h, c, cl) {
    g.fillStyle = c;
    g.fillRect(x, yb - h, 3, h);
    g.fillRect(x - 16, yb - h, 44, 3);
    g.fillStyle = cl;
    g.fillRect(x, yb - h, 1, h);
    g.fillRect(x + 22, yb - h + 3, 1, 12);
    for (let i = 0; i < h; i += 8) g.fillRect(x, yb - h + i, 3, 1);
  },

  _block(g, x, y, w, h, floors, th, R) {
    g.fillStyle = th.mid; g.fillRect(x, y, w, h);
    g.fillStyle = th.midL; g.fillRect(x, y, w, 2); g.fillRect(x, y, 1, h);
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(x + w - 2, y, 2, h);
    // крыша-надстройка
    if (R() < 0.5) { g.fillStyle = th.midL; g.fillRect(x + Math.floor(w * 0.3), y - 4, Math.floor(w * 0.3), 4); }
    // окна
    const cols = Math.max(2, Math.floor((w - 6) / 8));
    for (let fl = 0; fl < floors; fl++) {
      for (let c = 0; c < cols; c++) {
        const wx = x + 4 + c * 8, wy = y + 6 + fl * 13;
        if (wy + 7 > y + h - 2) continue;
        const r = R();
        if (r < th.winRare) {
          g.fillStyle = th.win; g.fillRect(wx, wy, 5, 7);
          g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(wx, wy, 5, 1);
        } else if (r < th.winRare + 0.30) {
          g.fillStyle = '#0a0a10'; g.fillRect(wx, wy, 5, 7); // выбитое
          g.fillStyle = 'rgba(255,255,255,0.06)'; g.fillRect(wx + 3, wy, 2, 3);
        } else {
          g.fillStyle = 'rgba(20,26,40,0.75)'; g.fillRect(wx, wy, 5, 7);
          g.fillStyle = 'rgba(255,255,255,0.07)'; g.fillRect(wx, wy, 5, 1);
        }
      }
    }
    // подъезд
    g.fillStyle = '#0a0a0e';
    g.fillRect(x + Math.floor(w / 2) - 3, y + h - 10, 6, 10);
  },

  _garages(g, x, yb, n, th) {
    for (let i = 0; i < n; i++) {
      const gx = x + i * 22, w = 21, h = 18;
      g.fillStyle = th.nearL; g.fillRect(gx, yb - h, w, h);
      g.fillStyle = '#3a2a1e'; g.fillRect(gx + 2, yb - h + 4, w - 4, h - 4);
      g.fillStyle = '#4a3626'; for (let k = 0; k < 4; k++) g.fillRect(gx + 3 + k * 4, yb - h + 5, 2, h - 6);
      g.fillStyle = th.near; g.fillRect(gx, yb - h - 2, w, 3);
      g.fillStyle = 'rgba(255,255,255,0.05)'; g.fillRect(gx, yb - h - 2, w, 1);
    }
  },

  _fence(g, x, yb, w, th) {
    g.fillStyle = th.nearL;
    g.fillRect(x, yb - 16, w, 2);
    for (let i = 0; i < w; i += 4) {
      const hh = 14 - ((i / 4) % 3 === 0 ? 0 : 1);
      if ((i / 4) % 7 === 3) continue; // выломанная доска
      g.fillRect(x + i, yb - 16, 3, hh);
    }
    g.fillStyle = 'rgba(0,0,0,0.4)';
    for (let i = 0; i < w; i += 4) g.fillRect(x + i + 2, yb - 16, 1, 14);
  },

  _tree(g, x, yb, h, th, R) {
    g.fillStyle = th.near;
    g.fillRect(x, yb - h, 3, h);
    // голые ветки
    for (let i = 0; i < 5; i++) {
      const by = yb - h + 4 + Math.floor(R() * (h - 8));
      const dir = R() < 0.5 ? -1 : 1;
      const bl = 4 + Math.floor(R() * 9);
      for (let k = 0; k < bl; k++) g.fillRect(x + 1 + dir * k, by - Math.floor(k * 0.6), 1, 1);
    }
    g.fillStyle = th.nearL; g.fillRect(x, yb - h, 1, h);
  },

  _pole(g, x, yb, h, th) {
    g.fillStyle = th.nearL;
    g.fillRect(x, yb - h, 3, h);
    g.fillRect(x - 6, yb - h + 4, 15, 2);
    g.fillRect(x - 4, yb - h + 10, 11, 2);
    g.fillStyle = '#0a0a0e'; g.fillRect(x - 8, yb - h, 4, 4);
  },

  /* ---------- отрисовка ---------- */
  drawSky(ctx, t) {
    const th = this.theme;
    const grd = ctx.createLinearGradient(0, 0, 0, 200);
    grd.addColorStop(0, th.sky[0]);
    grd.addColorStop(0.4, th.sky[1]);
    grd.addColorStop(0.75, th.sky[2]);
    grd.addColorStop(1, th.sky[3]);
    ctx.fillStyle = grd;
    ctx.fillRect(0, 0, this.W, this.H);

    // солнце/луна — мягкий диск в дымке
    const sg = ctx.createRadialGradient(381, 55, 4, 381, 55, 46);
    sg.addColorStop(0, th.sun);
    sg.addColorStop(0.24, th.sun);
    sg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = 0.42;
    ctx.fillStyle = sg;
    ctx.fillRect(330, 4, 102, 102);
    ctx.globalAlpha = 1;

    // облачные полосы
    ctx.fillStyle = 'rgba(0,0,0,0.14)';
    for (let i = 0; i < 7; i++) {
      const y = 20 + i * 17 + Math.sin(t * 0.12 + i) * 2;
      const w = 90 + i * 30;
      const x = ((i * 137 + t * (4 + i)) % (this.W + w)) - w;
      ctx.fillRect(x, y, w, 3 + (i % 3));
    }
  },

  draw(ctx, camX, t) {
    if (!this.layers) return;
    const L = this.layers;
    this.drawSky(ctx, t);
    this._tile(ctx, L.far, camX * 0.12, 0);
    this._smoke(ctx, camX * 0.12, t);
    this._tile(ctx, L.mid, camX * 0.30, 0);
    this._tile(ctx, L.near, camX * 0.58, 0);
    // дымка у горизонта — отделяет город от игрового плана
    const hz = ctx.createLinearGradient(0, 150, 0, 215);
    hz.addColorStop(0, 'rgba(0,0,0,0)');
    hz.addColorStop(1, this.theme.fog.replace(/[\d.]+\)$/, '0.55)'));
    ctx.fillStyle = hz;
    ctx.fillRect(0, 150, this.W, 65);
    // общая атмосферная дымка
    ctx.fillStyle = this.theme.fog;
    ctx.fillRect(0, 0, this.W, this.H);
  },

  _tile(ctx, cv, off, y) {
    const w = cv.width;
    let x = -(off % w);
    if (x > 0) x -= w;
    while (x < this.W) { ctx.drawImage(cv, Math.round(x), y); x += w; }
  },

  _smoke(ctx, off, t) {
    ctx.fillStyle = 'rgba(120,120,130,0.13)';
    for (let i = 0; i < 3; i++) {
      const bx = ((120 + i * 300) - off) % this.layers.LW;
      let x = bx; if (x < -60) x += this.layers.LW;
      for (let k = 0; k < 8; k++) {
        const yy = 96 - k * 9 - (t * 5 % 9);
        const xx = x + 4 + Math.sin(t * 0.7 + k * 0.6 + i) * (2 + k);
        const s = 4 + k * 1.6;
        ctx.fillRect(Math.round(xx - s / 2), Math.round(yy), Math.round(s), Math.round(s * 0.7));
      }
    }
  },

  drawWeather(ctx, dt, camX, t) {
    const th = this.theme;
    // пепел
    ctx.fillStyle = th.ash;
    ctx.globalAlpha = 0.4;
    for (const p of this.particles) {
      p.y += p.vy * dt;
      p.x += Math.sin(t * 1.2 + p.ph) * 6 * dt;
      if (p.y > this.H) { p.y = -2; p.x = Math.random() * this.W; }
      const s = Math.max(1, Math.round(p.s * 2));
      ctx.fillRect(Math.round(p.x), Math.round(p.y), s, s);
    }
    ctx.globalAlpha = 1;
    // дождь
    if (this.rain.length) {
      ctx.strokeStyle = 'rgba(170,195,225,0.35)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (const r of this.rain) {
        r.y += r.v * dt; r.x -= r.v * 0.25 * dt;
        if (r.y > this.H) { r.y = -8; r.x = Math.random() * (this.W + 60); }
        if (r.x < -10) r.x = this.W + 10;
        ctx.moveTo(r.x, r.y); ctx.lineTo(r.x - r.l * 0.25, r.y + r.l);
      }
      ctx.stroke();
    }
  }
};
