'use strict';
/* ==========================================================
   Comic — пиксельный комикс: интро и финал
   ========================================================== */

function wrapLines(text, maxW, size, bold) {
  const words = text.split(' ');
  const out = []; let cur = '';
  for (const w of words) {
    const test = cur ? cur + ' ' + w : w;
    if (PixelText.width(test, size, bold) > maxW && cur) { out.push(cur); cur = w; }
    else cur = test;
  }
  if (cur) out.push(cur);
  return out;
}

const PANEL = { x: 34, y: 12, w: 412, h: 140 };

/* ---------- сцены ---------- */
const Scenes = {
  room(ctx, t) {
    const P = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(PANEL.x + x, PANEL.y + y, w, h); };
    P(0, 0, PANEL.w, PANEL.h, '#191622');
    // окно
    const g = ctx.createLinearGradient(0, PANEL.y + 18, 0, PANEL.y + 90);
    g.addColorStop(0, '#4a2e3a'); g.addColorStop(1, '#a5663f');
    ctx.fillStyle = g; ctx.fillRect(PANEL.x + 236, PANEL.y + 18, 104, 72);
    // силуэт города в окне
    for (let i = 0; i < 9; i++) {
      const bw = 8 + (i * 7) % 16, bh = 14 + (i * 13) % 30;
      P(240 + i * 11, 90 - bh, bw, bh, '#2b1f2a');
    }
    P(236, 84, 104, 6, '#241c26');
    // рама
    P(233, 15, 110, 3, '#2e2530'); P(233, 88, 110, 4, '#2e2530');
    P(233, 15, 3, 77, '#2e2530'); P(340, 15, 3, 77, '#2e2530');
    P(286, 15, 3, 77, '#2e2530');
    // стены и плинтус
    P(0, 118, PANEL.w, 6, '#221c2a');
    P(0, 124, PANEL.w, PANEL.h - 124, '#171320');
    // постер
    P(40, 24, 44, 56, '#2c2334');
    P(43, 27, 38, 44, '#3d2b44');
    P(48, 34, 28, 4, '#c85a7a'); P(48, 44, 20, 3, '#8a6ac8');
    P(48, 60, 30, 8, '#c8b05a');
    // кровать
    P(24, 84, 96, 36, '#3a2c3a');
    P(24, 80, 96, 6, '#4c3a4c');
    P(24, 78, 30, 10, '#6a5a70');
    // Рина сидит (упрощённо, боком)
    const glow = 0.5 + Math.sin(t * 3) * 0.2;
    ctx.globalAlpha = glow * 0.35;
    P(158, 78, 32, 28, '#6ab0ff');
    ctx.globalAlpha = 1;
    ctx.save();
    ctx.translate(PANEL.x + 138, PANEL.y + 58);
    ctx.scale(2.6, 2.6);
    Art.rina(ctx, 0, 0, { face: 1, state: 'idle', t: t * 0.5, weapon: 'fist' });
    ctx.restore();
    // телефон в руке
    P(175, 88, 7, 10, '#0e0e14');
    ctx.globalAlpha = glow; P(176, 89, 5, 8, '#8ecaff'); ctx.globalAlpha = 1;
    // кот на кровати
    Art.cat(ctx, PANEL.x + 40, PANEL.y + 70, { face: -1, t: t, variant: 1 });
  },

  tv(ctx, t) {
    const P = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(PANEL.x + x, PANEL.y + y, w, h); };
    P(0, 0, PANEL.w, PANEL.h, '#0e0c14');
    // мерцание
    const fl = Math.sin(t * 14) > 0.2 ? 1 : 0.75;
    ctx.globalAlpha = 0.12 * fl;
    ctx.fillStyle = '#ff6a4a'; ctx.fillRect(PANEL.x, PANEL.y, PANEL.w, PANEL.h);
    ctx.globalAlpha = 1;
    // телевизор
    P(120, 24, 172, 108, '#2a2630');
    P(126, 30, 160, 88, '#0a0a10');
    // экран
    const on = Math.sin(t * 11) > -0.93;
    if (on) {
      P(128, 32, 156, 84, '#3a0d10');
      // треугольник тревоги
      const cx = 206;
      for (let i = 0; i < 26; i++) {
        P(cx - i, 44 + i * 2, i * 2 + 1, 2, '#f2c22a');
      }
      P(cx - 2, 62, 5, 20, '#20140a');
      P(cx - 2, 86, 5, 5, '#20140a');
      // бегущая строка
      P(128, 100, 156, 12, '#8a1a1a');
      ctx.save();
      ctx.beginPath(); ctx.rect(PANEL.x + 128, PANEL.y + 100, 156, 12); ctx.clip();
      const msg = 'ВНИМАНИЕ! УТЕЧКА НА КОМБИНАТЕ. ЗАРАЖЕНИЕ РАСПРОСТРАНЯЕТСЯ. НЕ ВЫХОДИТЕ НА УЛИЦУ. ';
      const w = PixelText.width(msg, 8, true);
      const off = (t * 60) % w;
      PixelText.draw(ctx, msg, PANEL.x + 128 - off, PANEL.y + 102, 8, '#ffe0a0', true);
      PixelText.draw(ctx, msg, PANEL.x + 128 - off + w, PANEL.y + 102, 8, '#ffe0a0', true);
      ctx.restore();
    } else {
      // помехи
      for (let i = 0; i < 40; i++) {
        P(128, 32 + (i * 2), 156, 1, i % 2 ? '#1a1a22' : '#2e2e3a');
      }
    }
    // подставка и антенна
    P(180, 132, 52, 6, '#1e1a24');
    P(160, 12, 2, 14, '#4a4652'); P(250, 12, 2, 14, '#4a4652');
    // силуэт Рины перед телевизором
    ctx.save();
    ctx.translate(PANEL.x + 40, PANEL.y + 62);
    ctx.scale(3, 3);
    ctx.globalAlpha = 1;
    Art.rina(ctx, 0, 0, { face: 1, state: 'idle', t: t * 0.4, weapon: 'fist' });
    ctx.restore();
  },

  street(ctx, t) {
    const P = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(PANEL.x + x, PANEL.y + y, w, h); };
    const g = ctx.createLinearGradient(0, PANEL.y, 0, PANEL.y + PANEL.h);
    g.addColorStop(0, '#3a1a1e'); g.addColorStop(0.6, '#6b3428'); g.addColorStop(1, '#241a1c');
    ctx.fillStyle = g; ctx.fillRect(PANEL.x, PANEL.y, PANEL.w, PANEL.h);
    // дома
    for (let i = 0; i < 7; i++) {
      const bw = 40 + (i * 17) % 26, bh = 50 + (i * 23) % 46;
      const bx = i * 58 - 10;
      P(bx, 108 - bh, bw, bh, '#241c26');
      P(bx, 108 - bh, bw, 2, '#312632');
      for (let r = 0; r < Math.floor(bh / 12); r++)
        for (let c = 0; c < Math.floor(bw / 9); c++) {
          const lit = ((i * 7 + r * 3 + c) % 11) === 0;
          P(bx + 4 + c * 9, 108 - bh + 6 + r * 12, 5, 7, lit ? '#ffcf78' : '#12101a');
        }
    }
    // дорога
    P(0, 108, PANEL.w, PANEL.h - 108, '#1c1a20');
    P(0, 108, PANEL.w, 3, '#2c2a32');
    for (let i = 0; i < 14; i++) P(6 + i * 32, 126, 14, 2, '#5a5648');
    // горящая бочка
    const fx = 60;
    P(fx, 108, 14, 18, '#3a3020');
    const ff = Math.floor(t * 10) % 3;
    P(fx + 2 - ff, 96, 10 + ff, 12, '#e07a2a');
    P(fx + 4, 90, 6, 10, '#f2c24a');
    P(fx + 5, 86, 3, 6, '#fff0a0');
    ctx.globalAlpha = 0.18; P(fx - 24, 74, 62, 56, '#ff9a4a'); ctx.globalAlpha = 1;
    // толпа заражённых
    const crowd = [[110, 'zombie'], [150, 'gopnik'], [190, 'zombie'], [232, 'orc'], [280, 'zombie'], [320, 'gopnik'], [360, 'zombie']];
    crowd.forEach((c, i) => {
      const wob = Math.sin(t * 2 + i) * 2;
      ctx.save();
      ctx.translate(PANEL.x + c[0] + wob, PANEL.y + (c[1] === 'orc' ? 100 : 106));
      ctx.scale(1.35, 1.35);
      Art[c[1]](ctx, 0, 0, { face: -1, t: t + i });
      ctx.restore();
    });
    ctx.globalAlpha = 0.25;
    ctx.fillStyle = '#20101a'; ctx.fillRect(PANEL.x, PANEL.y, PANEL.w, PANEL.h);
    ctx.globalAlpha = 1;
  },

  pack(ctx, t) {
    const P = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(PANEL.x + x, PANEL.y + y, w, h); };
    P(0, 0, PANEL.w, PANEL.h, '#141220');
    // коридор
    P(0, 0, PANEL.w, 22, '#1c1828');
    P(0, 122, PANEL.w, PANEL.h - 122, '#100d18');
    // дверь наружу — яркий свет
    P(250, 20, 84, 104, '#2a2434');
    const gl = ctx.createLinearGradient(PANEL.x + 258, 0, PANEL.x + 328, 0);
    gl.addColorStop(0, '#c88a4a'); gl.addColorStop(1, '#f2c88a');
    ctx.fillStyle = gl; ctx.fillRect(PANEL.x + 258, PANEL.y + 26, 68, 96);
    ctx.globalAlpha = 0.2 + Math.sin(t * 2) * 0.05;
    ctx.fillStyle = '#ffd8a0'; ctx.fillRect(PANEL.x + 230, PANEL.y + 20, 130, 110);
    ctx.globalAlpha = 1;
    // вешалка, обувь
    P(30, 24, 3, 40, '#3a3444'); P(20, 24, 24, 3, '#3a3444');
    P(22, 30, 14, 26, '#2a2434');
    P(40, 116, 16, 7, '#2a2434'); P(60, 116, 16, 7, '#332b3e');
    // Рина с ножом, спиной к свету
    ctx.save();
    ctx.translate(PANEL.x + 150, PANEL.y + 48);
    ctx.scale(3.2, 3.2);
    Art.rina(ctx, 0, 0, { face: 1, state: 'idle', t: t * 0.6, weapon: 'knife' });
    ctx.restore();
    // тень
    ctx.globalAlpha = 0.35;
    P(120, 120, 90, 5, '#000000');
    ctx.globalAlpha = 1;
    // кошка у ног
    Art.cat(ctx, PANEL.x + 110, PANEL.y + 110, { face: 1, t: t, variant: 0 });
  },

  title(ctx, t) {
    const P = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(PANEL.x + x, PANEL.y + y, w, h); };
    const g = ctx.createLinearGradient(0, PANEL.y, 0, PANEL.y + PANEL.h);
    g.addColorStop(0, '#1a1020'); g.addColorStop(0.7, '#5a2a2a'); g.addColorStop(1, '#a5663f');
    ctx.fillStyle = g; ctx.fillRect(PANEL.x, PANEL.y, PANEL.w, PANEL.h);
    for (let i = 0; i < 12; i++) {
      const bh = 30 + (i * 29) % 60;
      P(i * 36 - 8, PANEL.h - bh - 14, 26 + (i % 3) * 6, bh, '#1a1420');
    }
    P(0, PANEL.h - 14, PANEL.w, 14, '#120e18');
    PixelText.centerShadow(ctx, 'ПОБЕГ ИЗ', PANEL.x + PANEL.w / 2, PANEL.y + 34, 26, '#ffd08a', true, '#3a1a10');
    PixelText.centerShadow(ctx, 'ИВАНОВО', PANEL.x + PANEL.w / 2, PANEL.y + 64, 34, '#ff6a4a', true, '#3a1a10');
    ctx.globalAlpha = 0.65 + Math.sin(t * 4) * 0.3;
    PixelText.center(ctx, 'эпичная история Рины', PANEL.x + PANEL.w / 2, PANEL.y + 100, 9, '#e8c8a0', false);
    ctx.globalAlpha = 1;
    ctx.save();
    ctx.translate(PANEL.x + 316, PANEL.y + 84);
    ctx.scale(2.4, 2.4);
    Art.rina(ctx, 0, 0, { face: 1, state: 'run', t: t * 1.4, weapon: 'ak' });
    ctx.restore();
    Art.cat(ctx, PANEL.x + 74, PANEL.y + 122, { face: 1, t: t, run: true, variant: 1 });
    Art.cat(ctx, PANEL.x + 96, PANEL.y + 124, { face: 1, t: t + 1, run: true, variant: 3 });
  },

  /* ---- финальные сцены ---- */
  victoryRoad(ctx, t) {
    const P = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(PANEL.x + x, PANEL.y + y, w, h); };
    const g = ctx.createLinearGradient(0, PANEL.y, 0, PANEL.y + PANEL.h);
    g.addColorStop(0, '#1b2a4a'); g.addColorStop(0.5, '#c8763a'); g.addColorStop(1, '#f2c07a');
    ctx.fillStyle = g; ctx.fillRect(PANEL.x, PANEL.y, PANEL.w, PANEL.h);
    // солнце
    ctx.fillStyle = '#fff0b0'; ctx.fillRect(PANEL.x + 190, PANEL.y + 58, 34, 34);
    ctx.globalAlpha = 0.25; ctx.fillRect(PANEL.x + 178, PANEL.y + 46, 58, 58); ctx.globalAlpha = 1;
    // город позади
    for (let i = 0; i < 10; i++) P(i * 44 - 10, 92 - (20 + (i * 17) % 30), 30, 40, '#3a2a34');
    P(0, 92, PANEL.w, 6, '#4a3a3a');
    // поле и дорога уходит вдаль
    P(0, 98, PANEL.w, PANEL.h - 98, '#4a5a3a');
    ctx.fillStyle = '#3a3a42';
    ctx.beginPath();
    ctx.moveTo(PANEL.x + 196, PANEL.y + 98); ctx.lineTo(PANEL.x + 216, PANEL.y + 98);
    ctx.lineTo(PANEL.x + 330, PANEL.y + PANEL.h); ctx.lineTo(PANEL.x + 70, PANEL.y + PANEL.h);
    ctx.closePath(); ctx.fill();
    for (let i = 0; i < 5; i++) {
      const s = i / 5;
      P(202 - s * 6, 100 + s * s * 50, 3 + s * 6, 2 + s * 4, '#c8c0a0');
    }
    // Рина уходит + кошки
    ctx.save();
    ctx.translate(PANEL.x + 176, PANEL.y + 96);
    ctx.scale(2, 2);
    Art.rina(ctx, 0, 0, { face: 1, state: 'run', t: t * 1.2, weapon: 'fist' });
    ctx.restore();
    for (let i = 0; i < 4; i++) {
      Art.cat(ctx, PANEL.x + 140 - i * 20 + Math.sin(t * 3 + i) * 2, PANEL.y + 124, { face: 1, t: t + i, run: true, variant: i % 4 });
    }
  },

  theEnd(ctx, t) {
    const P = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(PANEL.x + x, PANEL.y + y, w, h); };
    P(0, 0, PANEL.w, PANEL.h, '#0d0a12');
    for (let i = 0; i < 50; i++) {
      const sx = (i * 79) % PANEL.w, sy = (i * 131) % PANEL.h;
      const tw = 0.4 + 0.6 * Math.abs(Math.sin(t * 2 + i));
      ctx.globalAlpha = tw;
      P(sx, sy, 1, 1, '#ffe8c8');
    }
    ctx.globalAlpha = 1;
    PixelText.centerShadow(ctx, 'КОНЕЦ', PANEL.x + PANEL.w / 2, PANEL.y + 40, 30, '#ffd08a', true, '#3a1a10');
    PixelText.center(ctx, 'Рина выбралась.', PANEL.x + PANEL.w / 2, PANEL.y + 80, 10, '#e8d8c0');
    ctx.globalAlpha = 0.6 + Math.sin(t * 3) * 0.4;
    PixelText.center(ctx, 'сделано для тебя  <3', PANEL.x + PANEL.w / 2, PANEL.y + 108, 11, '#ff8fa0', true);
    ctx.globalAlpha = 1;
    Art.cat(ctx, PANEL.x + 40, PANEL.y + 120, { face: 1, t: t, variant: 2 });
    Art.cat(ctx, PANEL.x + 350, PANEL.y + 120, { face: -1, t: t + 1, variant: 3 });
  }
};

/* ---------- панели ---------- */
const INTRO_PANELS = [
  { scene: 'room', lines: [
    { w: '', t: 'Иваново. Обычный вечер пятницы.' },
    { w: 'РИНА', t: 'Скучно... в этом городе вообще ничего не происходит.', c: '#ffd0e0' }
  ]},
  { scene: 'tv', lines: [
    { w: 'ТЕЛЕВИЗОР', t: 'ВНИМАНИЕ. Авария на текстильном комбинате. Утечка неизвестного вещества.', c: '#ffe0a0' },
    { w: 'ТЕЛЕВИЗОР', t: 'Заражённые агрессивны. Оставайтесь дома. Помощь не придёт.', c: '#ffe0a0' },
    { w: 'РИНА', t: '...я, кажется, поторопилась насчёт «ничего не происходит».', c: '#ffd0e0' }
  ]},
  { scene: 'street', lines: [
    { w: '', t: 'За одну ночь город изменился.' },
    { w: '', t: 'На улицах — заражённые, гопники, и кое-что похуже.' },
    { w: 'РИНА', t: 'Они как будто... растут из земли. И у всех эти белые споры.', c: '#ffd0e0' }
  ]},
  { scene: 'pack', lines: [
    { w: 'РИНА', t: 'Ладно. Дома сидеть — тоже смерть.', c: '#ffd0e0' },
    { w: 'РИНА', t: 'Пойду пешком. На запад, по трассе. И заберу всех кошек, каких найду.', c: '#ffd0e0' },
    { w: '', t: 'Десять районов отделяют её от выезда из города.' }
  ]},
  { scene: 'title', lines: [
    { w: '', t: 'A и D - идти. ПРОБЕЛ - прыжок. X или ЛКМ мыши - атака.' },
    { w: '', t: 'Прыжок на голову врага тоже работает. Кошки лечат. Удачи, Рина.' }
  ]}
];

const OUTRO_PANELS = [
  { scene: 'victoryRoad', lines: [
    { w: '', t: 'Хранитель Семени рассыпался белой пылью. Споры перестали расти.' },
    { w: 'РИНА', t: 'Всё. Я выхожу за указатель. Я больше не в Иваново.', c: '#ffd0e0' },
    { w: '', t: 'За ней, не отставая, бежали спасённые кошки.' }
  ]},
  { scene: 'theEnd', lines: [
    { w: '', t: 'Спасибо, что прошла до конца.' }
  ]}
];

const Comic = {
  panels: null, pi: 0, li: 0, chars: 0, t: 0, done: false, onDone: null,
  fadeIn: 1,

  start(panels, onDone) {
    this.panels = panels; this.pi = 0; this.li = 0; this.chars = 0;
    this.t = 0; this.done = false; this.onDone = onDone; this.fadeIn = 1;
  },

  cur() { return this.panels[this.pi]; },
  curLine() { const p = this.cur(); return p ? p.lines[this.li] : null; },

  update(dt) {
    this.t += dt;
    if (this.fadeIn > 0) this.fadeIn -= dt * 1.6;
    const line = this.curLine();
    if (!line) return;
    const full = line.t.length;
    if (this.chars < full) {
      const before = Math.floor(this.chars);
      this.chars += dt * 46;
      if (Math.floor(this.chars) > before && Math.floor(this.chars) % 3 === 0) Audio8.sfx.type();
      if (this.chars > full) this.chars = full;
    }
    if (Input.hit('fire') || Input.hit('jump') || Input.hit('start')) {
      if (this.chars < full) this.chars = full;
      else this.advance();
    }
    if (Input.hit('pause')) { this.finish(); }
  },

  advance() {
    Audio8.sfx.select();
    const p = this.cur();
    this.li++;
    this.chars = 0;
    if (this.li >= p.lines.length) {
      this.li = 0; this.pi++;
      this.fadeIn = 1;
      if (this.pi >= this.panels.length) this.finish();
    }
  },

  finish() {
    this.done = true;
    if (this.onDone) this.onDone();
  },

  draw(ctx) {
    ctx.fillStyle = '#07060b';
    ctx.fillRect(0, 0, 480, 270);
    const p = this.cur();
    if (!p) return;

    // рамка панели
    ctx.fillStyle = '#000000';
    ctx.fillRect(PANEL.x - 4, PANEL.y - 4, PANEL.w + 8, PANEL.h + 8);
    ctx.fillStyle = '#e8dcc0';
    ctx.fillRect(PANEL.x - 3, PANEL.y - 3, PANEL.w + 6, PANEL.h + 6);
    ctx.fillStyle = '#000000';
    ctx.fillRect(PANEL.x - 1, PANEL.y - 1, PANEL.w + 2, PANEL.h + 2);

    ctx.save();
    ctx.beginPath(); ctx.rect(PANEL.x, PANEL.y, PANEL.w, PANEL.h); ctx.clip();
    Scenes[p.scene](ctx, this.t);
    if (this.fadeIn > 0) {
      ctx.globalAlpha = clamp(this.fadeIn, 0, 1);
      ctx.fillStyle = '#000000'; ctx.fillRect(PANEL.x, PANEL.y, PANEL.w, PANEL.h);
      ctx.globalAlpha = 1;
    }
    ctx.restore();

    // диалоговое окно
    const line = this.curLine();
    if (line) {
      const bx = PANEL.x - 3, by = 162, bw = PANEL.w + 6, bh = 84;
      ctx.fillStyle = '#000000'; ctx.fillRect(bx, by, bw, bh);
      ctx.fillStyle = '#161422'; ctx.fillRect(bx + 2, by + 2, bw - 4, bh - 4);
      ctx.fillStyle = '#3a3450'; ctx.fillRect(bx + 2, by + 2, bw - 4, 1);
      ctx.fillStyle = '#0c0a12'; ctx.fillRect(bx + 2, by + bh - 3, bw - 4, 1);

      let ty = by + 9;
      if (line.w) {
        PixelText.draw(ctx, line.w + ':', bx + 12, ty, 16, line.c || '#ffd08a');
        ty += 20;
      }
      const shown = line.t.slice(0, Math.floor(this.chars));
      const lines = wrapLines(shown, bw - 26, 16);
      lines.slice(0, 4).forEach((l, i) => {
        PixelText.draw(ctx, l, bx + 12, ty + i * 17, 16, '#e6e0d0');
      });

      // индикатор «далее»
      if (this.chars >= line.t.length && Math.floor(this.t * 3) % 2 === 0) {
        ctx.fillStyle = '#ffd08a';
        const ax = bx + bw - 16, ay = by + bh - 14;
        ctx.fillRect(ax, ay, 6, 2); ctx.fillRect(ax + 1, ay + 2, 4, 2); ctx.fillRect(ax + 2, ay + 4, 2, 2);
      }
    }

    // подсказка
    ctx.globalAlpha = 0.6;
    PixelText.draw(ctx, 'X / ЛКМ / ПРОБЕЛ - ДАЛЬШЕ    ESC - ПРОПУСТИТЬ', 12, 256, 8, '#8a8aa0');
    ctx.globalAlpha = 1;

    // номер панели
    PixelText.draw(ctx, (this.pi + 1) + '/' + this.panels.length, 448, 256, 8, '#5a5a70');
  }
};
