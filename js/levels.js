'use strict';
/* ==========================================================
   Уровни: генерация, тайлы, декор
   ========================================================== */

const LEVELS = [
  { name: 'УЛИЦА ЛЕЖНЕВСКАЯ',      sub: 'началось...',                theme: 0, len: 165, dens: 0.55, music: 'level_a', types: ['gopnik', 'zombie'] },
  { name: 'ТЕКСТИЛЬНЫЙ КОМБИНАТ',  sub: 'здесь ткали, теперь воют',   theme: 0, len: 175, dens: 0.68, music: 'level_a', types: ['gopnik', 'zombie', 'bandit'] },
  { name: 'АВТОВОКЗАЛ',            sub: 'автобусы больше не ходят',   theme: 1, len: 150, dens: 0.7,  music: 'level_b', types: ['gopnik', 'bandit', 'zombie'], boss: 'titan' },
  { name: 'ГАРАЖИ У РЕКИ',         sub: 'ракушки, тачки, орки',       theme: 2, len: 185, dens: 0.78, music: 'level_b', types: ['gopnik', 'bandit', 'orc', 'dog'] },
  { name: 'ФАБРИКА «КРАСНАЯ ТАЛКА»', sub: 'смена не закончится',      theme: 3, len: 195, dens: 0.85, music: 'level_a', types: ['bandit', 'orc', 'zombie', 'dog'] },
  { name: 'ГОРОДСКАЯ СВАЛКА',      sub: 'здесь правит Бугор',         theme: 2, len: 160, dens: 0.8,  music: 'level_c', types: ['orc', 'gopnik', 'dog'], boss: 'bugor' },
  { name: 'НОЧНЫЕ ДВОРЫ',          sub: 'фонари давно не горят',      theme: 1, len: 200, dens: 0.9,  music: 'level_c', types: ['zombie', 'bandit', 'dog', 'gopnik'] },
  { name: 'МОСТ ЧЕРЕЗ УВОДЬ',      sub: 'единственный путь на запад', theme: 3, len: 205, dens: 0.95, music: 'level_c', types: ['bandit', 'orc', 'dog', 'zombie'] },
  { name: 'ЦЕХ 5',                sub: 'сюда никто не заходил',      theme: 4, len: 170, dens: 0.95, music: 'level_b', types: ['orc', 'bandit', 'zombie', 'dog'], boss: 'brigadir' },
  { name: 'ЛОГОВО ХРАНИТЕЛЯ',      sub: 'конец эпидемии — или Рины',  theme: 4, len: 150, dens: 1.0,  music: 'final', types: ['zombie', 'orc', 'bandit'], boss: 'keeper' }
];

const LEVEL_H = 17;      // тайлов по вертикали (272 px)
const GROUND_ROW = 13;   // верх основной земли

function buildLevel(idx) {
  const cfg = LEVELS[idx];
  const R = makeRng(1337 + idx * 977);
  const W = cfg.len, H = LEVEL_H;
  const tiles = new Uint8Array(W * H);
  const at = (x, y) => (x < 0 || x >= W || y < 0 || y >= H) ? 1 : tiles[y * W + x];
  const set = (x, y, v) => { if (x >= 0 && x < W && y >= 0 && y < H) tiles[y * W + x] = v; };

  const decor = [];   // {type,x,y,...}
  const spawns = [];  // враги
  const items = [];   // точки предметов
  const catSpots = [];

  const bossArena = cfg.boss ? 30 : 0;
  const playEnd = W - bossArena - 6;

  /* --- базовая земля --- */
  for (let x = 0; x < W; x++) for (let y = GROUND_ROW; y < H; y++) set(x, y, 1);

  /* --- ямы --- */
  const pit = new Uint8Array(W);
  let x = 16;
  while (x < playEnd - 12) {
    if (R() < 0.30 * (0.6 + cfg.dens * 0.6)) {
      const gw = 2 + Math.floor(R() * 2);
      for (let i = 0; i < gw; i++) {
        pit[x + i] = 1;
        for (let y = GROUND_ROW; y < H; y++) set(x + i, y, 0);
      }
      // над ямой иногда мостик-платформа
      if (R() < 0.35) for (let i = 0; i < gw; i++) set(x + i, GROUND_ROW - 3, 2);
      x += gw + 7 + Math.floor(R() * 8);
    } else x += 5 + Math.floor(R() * 8);
  }

  /* --- ступени / возвышения ---
     Держим дистанцию от ям: иначе после запрыгивания на ступень
     игрок по инерции перелетает узкий уступ прямо в пропасть. */
  const PAD = 4;
  const nearPit = (a, b) => {
    for (let i = a - PAD; i <= b + PAD; i++) if (i >= 0 && i < W && pit[i]) return true;
    return false;
  };
  x = 12;
  while (x < playEnd - 12) {
    const w = 5 + Math.floor(R() * 5);
    if (R() < 0.38 && !nearPit(x, x + w - 1)) {
      const hgt = 1 + Math.floor(R() * 2);
      for (let i = 0; i < w; i++) {
        if (at(x + i, GROUND_ROW) !== 1) continue;
        for (let k = 0; k < hgt; k++) set(x + i, GROUND_ROW - 1 - k, 1);
      }
      x += w + 5;
    } else x += 4 + Math.floor(R() * 7);
  }

  /* --- висячие платформы --- */
  x = 10;
  while (x < playEnd - 8) {
    if (R() < 0.42) {
      const w = 3 + Math.floor(R() * 3);
      const y = GROUND_ROW - 3;
      for (let i = 0; i < w; i++) set(x + i, y, 2);
      if (R() < 0.4) items.push({ x: (x + w / 2) * TILE, y: y * TILE });
      // второй ярус — запрыгиваем с первого
      if (R() < 0.45) {
        const w2 = 2 + Math.floor(R() * 3), off = 2;
        for (let i = 0; i < w2; i++) set(x + off + i, y - 3, 2);
        if (R() < 0.6) items.push({ x: (x + off + w2 / 2) * TILE, y: (y - 3) * TILE });
      }
      x += w + 5 + Math.floor(R() * 8);
    } else x += 6 + Math.floor(R() * 9);
  }

  /* --- радиационные лужи --- */
  for (let i = 0; i < Math.floor(6 * cfg.dens); i++) {
    const px = 20 + Math.floor(R() * (playEnd - 40));
    if (at(px, GROUND_ROW) === 1 && at(px, GROUND_ROW - 1) === 0 && at(px + 1, GROUND_ROW) === 1) {
      set(px, GROUND_ROW, 3); set(px + 1, GROUND_ROW, 3);
    }
  }

  /* --- арена босса --- */
  if (cfg.boss) {
    for (let i = playEnd; i < W; i++) for (let y = GROUND_ROW; y < H; y++) set(i, y, 1);
    for (let y = 0; y < GROUND_ROW; y++) { set(W - 2, y, 1); set(W - 1, y, 1); }
    // пара платформ на арене
    for (let i = 0; i < 3; i++) set(playEnd + 4 + i, GROUND_ROW - 4, 2);
    for (let i = 0; i < 3; i++) set(W - 10 + i, GROUND_ROW - 4, 2);
  } else {
    for (let i = playEnd; i < W; i++) for (let y = GROUND_ROW; y < H; y++) set(i, y, 1);
  }

  /* --- поверхностные точки для спавна --- */
  const surface = [];
  for (let px = 6; px < (cfg.boss ? playEnd - 2 : W - 6); px++) {
    for (let py = 2; py < GROUND_ROW + 1; py++) {
      if (at(px, py) === 1 && at(px, py - 1) === 0 && at(px, py - 2) === 0) { surface.push({ x: px, y: py }); break; }
      if (at(px, py) === 2 && at(px, py - 1) === 0) { surface.push({ x: px, y: py }); break; }
    }
  }

  /* --- враги --- */
  const count = Math.floor(cfg.len * 0.16 * cfg.dens * (1 + idx * 0.03));
  const used = {};
  for (let i = 0; i < count; i++) {
    let tries = 0, s = null;
    while (tries++ < 30) {
      const c = surface[Math.floor(R() * surface.length)];
      if (!c || c.x < 22 || used[c.x]) continue;
      s = c; break;
    }
    if (!s) continue;
    for (let k = -2; k <= 2; k++) used[s.x + k] = 1;
    let type = cfg.types[Math.floor(R() * cfg.types.length)];
    spawns.push({ x: s.x * TILE + 3, y: s.y * TILE, type });
  }

  /* --- предметы --- */
  const pool = weaponPoolFor(idx);
  const nItems = 4 + Math.floor(idx * 0.4);
  for (let i = 0; i < nItems; i++) {
    const s = surface[Math.floor(R() * surface.length)];
    if (!s || s.x < 8) continue;
    items.push({ x: s.x * TILE + 8, y: s.y * TILE, w: pool[Math.floor(R() * pool.length)] });
  }
  // гарантированное оружие в начале
  items.push({ x: 90, y: GROUND_ROW * TILE, w: idx === 0 ? 'knife' : pool[Math.floor(R() * pool.length)] });
  items.push({ x: 150, y: GROUND_ROW * TILE, w: idx === 0 ? 'pistol' : pool[Math.floor(R() * pool.length)] });

  /* --- места для кошечек --- */
  for (let i = 0; i < 14; i++) {
    const s = surface[Math.floor(R() * surface.length)];
    if (s && s.x > 20) catSpots.push({ x: s.x * TILE, y: s.y * TILE });
  }

  /* --- декор --- */
  const nDecor = Math.floor(cfg.len * 0.55);
  for (let i = 0; i < nDecor; i++) {
    const s = surface[Math.floor(R() * surface.length)];
    if (!s) continue;
    const r = R();
    if (r < 0.3) decor.push({ t: 'barrel', x: s.x * TILE + 2, y: s.y * TILE - 16 });
    else if (r < 0.5) decor.push({ t: 'crate', x: s.x * TILE + 1, y: s.y * TILE - 14 });
    else if (r < 0.7) decor.push({ t: 'tire', x: s.x * TILE + 2, y: s.y * TILE - 7 });
    else if (r < 0.85) decor.push({ t: 'rubble', x: s.x * TILE, y: s.y * TILE - 4, s: 1 + Math.floor(R() * 3) });
    else decor.push({ t: 'grass', x: s.x * TILE + Math.floor(R() * 10), y: s.y * TILE - 5 });
  }
  // граффити на «стенах» возвышений
  for (let i = 0; i < 18; i++) {
    const s = surface[Math.floor(R() * surface.length)];
    if (s && s.y < GROUND_ROW) decor.push({ t: 'graffiti', x: s.x * TILE, y: (s.y + 1) * TILE + 2, v: Math.floor(R() * 4) });
  }

  const level = {
    idx, cfg, tiles, w: W, h: H,
    pxWidth: W * TILE, pxHeight: H * TILE,
    at, spawns, items, catSpots, decor,
    playEnd: playEnd * TILE,
    bossX: cfg.boss ? (W - 14) * TILE : 0,
    flagX: cfg.boss ? (W - 6) * TILE : (playEnd + 2) * TILE,
    startX: 30, startY: (GROUND_ROW - 2) * TILE
  };
  level.canvas = bakeLevel(level, makeRng(idx * 31 + 7));
  return level;
}

/* ---------- запекание тайлов и декора в один холст ---------- */
function bakeLevel(L, R) {
  const cv = document.createElement('canvas');
  cv.width = L.pxWidth; cv.height = L.pxHeight;
  const g = cv.getContext('2d');
  const th = THEMES[L.cfg.theme];

  const CONC = ['#33333c', '#2e2e38', '#383842'];
  const CONC_D = '#1b1b22';
  const TOP = '#565662';
  const TOPL = '#6f6f7e';
  const ASPH = '#26262e';

  for (let y = 0; y < L.h; y++) {
    for (let x = 0; x < L.w; x++) {
      const t = L.at(x, y);
      if (!t) continue;
      const px = x * TILE, py = y * TILE;
      if (t === 1) {
        const above = L.at(x, y - 1);
        g.fillStyle = CONC[(x * 7 + y * 3) % 3];
        g.fillRect(px, py, TILE, TILE);
        // швы плит
        g.fillStyle = CONC_D;
        g.fillRect(px, py, 1, TILE);
        g.fillRect(px, py + TILE - 1, TILE, 1);
        // трещины
        if ((x * 13 + y * 29) % 7 === 0) {
          g.fillStyle = '#16161c';
          g.fillRect(px + 4, py + 5, 1, 5); g.fillRect(px + 5, py + 8, 3, 1);
        }
        if ((x * 5 + y * 11) % 6 === 0) {
          g.fillStyle = '#3f3f4a';
          g.fillRect(px + 9, py + 3, 3, 2); g.fillRect(px + 2, py + 11, 4, 2);
        }
        if (above === 0 || above === 2) {
          // верхняя кромка — асфальт + светлый бордюр + тень под ним
          g.fillStyle = 'rgba(0,0,0,0.4)'; g.fillRect(px, py + 5, TILE, 4);
          g.fillStyle = ASPH; g.fillRect(px, py, TILE, 5);
          g.fillStyle = TOP; g.fillRect(px, py, TILE, 2);
          g.fillStyle = TOPL; g.fillRect(px, py, TILE, 1);
          // мелкий мусор
          if ((x * 17) % 5 === 0) { g.fillStyle = '#6a6a74'; g.fillRect(px + 3, py - 1, 2, 1); }
          if ((x * 11) % 7 === 0) { g.fillStyle = '#3c4a30'; g.fillRect(px + 9, py - 2, 3, 2); }
        }
      } else if (t === 2) {
        g.fillStyle = '#4a4450'; g.fillRect(px, py, TILE, 5);
        g.fillStyle = '#6a6274'; g.fillRect(px, py, TILE, 2);
        g.fillStyle = '#2a2630'; g.fillRect(px, py + 4, TILE, 1);
        for (let i = 2; i < TILE; i += 4) { g.fillStyle = '#3a3642'; g.fillRect(px + i, py + 2, 1, 2); }
      } else if (t === 3) {
        g.fillStyle = CONC[1]; g.fillRect(px, py, TILE, TILE);
        g.fillStyle = CONC_D; g.fillRect(px, py + TILE - 1, TILE, 1);
      }
    }
  }

  /* декор */
  for (const d of L.decor) {
    switch (d.t) {
      case 'barrel': Art.barrel(g, d.x, d.y, th.name === 'toxic'); break;
      case 'crate': Art.crate(g, d.x, d.y); break;
      case 'tire':
        g.fillStyle = '#1a1a1e'; g.fillRect(d.x, d.y, 12, 7);
        g.fillStyle = '#2a2a30'; g.fillRect(d.x + 1, d.y + 1, 10, 2);
        g.fillStyle = '#0e0e12'; g.fillRect(d.x + 3, d.y + 2, 6, 4);
        break;
      case 'rubble':
        g.fillStyle = '#5a5a64';
        for (let i = 0; i < d.s * 3; i++) g.fillRect(d.x + (i * 5) % 14, d.y + 2 + (i % 2) * 2, 2 + (i % 2), 2);
        break;
      case 'grass':
        g.fillStyle = th.name === 'toxic' ? '#5e8a3a' : '#3f4a2c';
        g.fillRect(d.x, d.y + 2, 1, 3); g.fillRect(d.x + 2, d.y, 1, 5); g.fillRect(d.x + 4, d.y + 3, 1, 2);
        break;
      case 'graffiti': {
        const cols = ['#c83a4a', '#3a8ac8', '#c8a83a', '#8a3ac8'];
        g.fillStyle = cols[d.v];
        g.globalAlpha = 0.32;
        const words = [[0, 0, 8, 2], [2, 3, 12, 2], [1, 6, 6, 2]];
        words.forEach(w => g.fillRect(d.x + w[0], d.y + w[1], w[2], w[3]));
        g.globalAlpha = 1;
        break;
      }
    }
  }

  // указатель «ИВАНОВО» в начале первого уровня
  if (L.idx === 0) {
    const sx = 120, sy = GROUND_ROW * TILE - 46;
    g.fillStyle = '#5a5a64'; g.fillRect(sx + 14, sy + 14, 3, 32);
    g.fillStyle = '#1f4a8a'; g.fillRect(sx, sy, 40, 16);
    g.fillStyle = '#ffffff'; g.fillRect(sx + 1, sy + 1, 38, 1); g.fillRect(sx + 1, sy + 14, 38, 1);
    const t = PixelText.make('ИВАНОВО', 8, '#ffffff', true);
    g.drawImage(t, sx + 20 - t.width / 2, sy + 4);
    g.fillStyle = '#c83a3a';
    g.fillRect(sx + 3, sy + 4, 34, 2);
  }

  return cv;
}

/* ---------- отрисовка уровня ---------- */
const LevelRender = {
  draw(ctx, L, camX, camY, t) {
    ctx.drawImage(L.canvas, Math.round(camX), Math.round(camY), 480, 270, 0, 0, 480, 270);
    // анимированные радиационные лужи поверх
    const x0 = Math.floor(camX / TILE), x1 = x0 + 31;
    for (let x = x0; x <= x1; x++) {
      for (let y = 0; y < L.h; y++) {
        if (L.at(x, y) !== 3) continue;
        const px = x * TILE - camX, py = y * TILE - camY;
        const glow = 0.45 + Math.sin(t * 3 + x) * 0.2;
        ctx.fillStyle = '#3f6a22';
        ctx.fillRect(px, py, TILE, 5);
        ctx.globalAlpha = glow;
        ctx.fillStyle = '#9ee83a';
        ctx.fillRect(px, py + 1, TILE, 3);
        ctx.globalAlpha = glow * 0.5;
        ctx.fillStyle = '#e8ff9a';
        ctx.fillRect(px + ((Math.floor(t * 8) + x) % 4) * 4, py + 1, 3, 1);
        ctx.globalAlpha = 1;
        // пузырьки
        if ((Math.floor(t * 2) + x) % 3 === 0) {
          ctx.fillStyle = '#c8ff6a';
          ctx.fillRect(px + 5, py - 1 - (Math.floor(t * 6) % 4), 2, 2);
        }
      }
    }
  }
};
