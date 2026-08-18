'use strict';
/* ==========================================================
   Art — весь пиксель-арт рисуется кодом, попиксельно.
   Внутреннее разрешение канваса 480x270, поэтому 1 fillRect = 1 «пиксель».
   ========================================================== */

/* ==========================================================
   PixelText — растровый шрифт 5x7 (стиль NES / Minecraft):
   чёткий на любом целочисленном масштабе, кириллица + латиница.
   ========================================================== */
const FONT_H = 7;
const GLYPHS = {
  '0': '.###./#...#/#..##/#.#.#/##..#/#...#/.###.',
  '1': '..#../.##../..#../..#../..#../..#../.###.',
  '2': '.###./#...#/....#/...#./..#../.#.../#####',
  '3': '####./....#/....#/.###./....#/....#/####.',
  '4': '...#./..##./.#.#./#..#./#####/...#./...#.',
  '5': '#####/#..../####./....#/....#/#...#/.###.',
  '6': '..##./.#.../#..../####./#...#/#...#/.###.',
  '7': '#####/....#/...#./..#../.#.../.#.../.#...',
  '8': '.###./#...#/#...#/.###./#...#/#...#/.###.',
  '9': '.###./#...#/#...#/.####/....#/...#./.##..',

  'A': '.###./#...#/#...#/#####/#...#/#...#/#...#',
  'B': '####./#...#/#...#/####./#...#/#...#/####.',
  'C': '.###./#...#/#..../#..../#..../#...#/.###.',
  'D': '###../#..#./#...#/#...#/#...#/#..#./###..',
  'E': '#####/#..../#..../####./#..../#..../#####',
  'F': '#####/#..../#..../####./#..../#..../#....',
  'G': '.###./#...#/#..../#.###/#...#/#...#/.###.',
  'H': '#...#/#...#/#...#/#####/#...#/#...#/#...#',
  'I': '.###./..#../..#../..#../..#../..#../.###.',
  'J': '..###/...#./...#./...#./...#./#..#./.##..',
  'K': '#...#/#..#./#.#../##.../#.#../#..#./#...#',
  'L': '#..../#..../#..../#..../#..../#..../#####',
  'M': '#...#/##.##/#.#.#/#.#.#/#...#/#...#/#...#',
  'N': '#...#/##..#/#.#.#/#..##/#...#/#...#/#...#',
  'O': '.###./#...#/#...#/#...#/#...#/#...#/.###.',
  'P': '####./#...#/#...#/####./#..../#..../#....',
  'Q': '.###./#...#/#...#/#...#/#.#.#/#..#./.##.#',
  'R': '####./#...#/#...#/####./#.#../#..#./#...#',
  'S': '.####/#..../#..../.###./....#/....#/####.',
  'T': '#####/..#../..#../..#../..#../..#../..#..',
  'U': '#...#/#...#/#...#/#...#/#...#/#...#/.###.',
  'V': '#...#/#...#/#...#/#...#/#...#/.#.#./..#..',
  'W': '#...#/#...#/#...#/#.#.#/#.#.#/##.##/#...#',
  'X': '#...#/#...#/.#.#./..#../.#.#./#...#/#...#',
  'Y': '#...#/#...#/.#.#./..#../..#../..#../..#..',
  'Z': '#####/....#/...#./..#../.#.../#..../#####',

  'Б': '####./#..../#..../####./#...#/#...#/####.',
  'Г': '#####/#..../#..../#..../#..../#..../#....',
  'Д': '..###/..#.#/..#.#/.#..#/.#..#/#####/#...#',
  'Ж': '#.#.#/#.#.#/.###./..#../.###./#.#.#/#.#.#',
  'З': '.###./#...#/....#/..##./....#/#...#/.###.',
  'И': '#...#/#...#/#..##/#.#.#/##..#/#...#/#...#',
  'Й': '.###./...../#...#/#..##/#.#.#/##..#/#...#',
  'Л': '..###/.#..#/.#..#/.#..#/.#..#/#...#/#...#',
  'П': '#####/#...#/#...#/#...#/#...#/#...#/#...#',
  'У': '#...#/#...#/#...#/.####/....#/...#./.##..',
  'Ф': '..#../.###./#.#.#/#.#.#/#.#.#/.###./..#..',
  'Ц': '#...#/#...#/#...#/#...#/#...#/#####/....#',
  'Ч': '#...#/#...#/#...#/.####/....#/....#/....#',
  'Ш': '#.#.#/#.#.#/#.#.#/#.#.#/#.#.#/#.#.#/#####',
  'Щ': '#.#.#/#.#.#/#.#.#/#.#.#/#.#.#/#####/....#',
  'Ъ': '##.../.#.../.#.../.###./.#..#/.#..#/.###.',
  'Ы': '#...#/#...#/#...#/##..#/#.#.#/#.#.#/##..#',
  'Ь': '#..../#..../#..../####./#...#/#...#/####.',
  'Э': '.###./#...#/....#/..###/....#/#...#/.###.',
  'Ю': '#..#./#.#.#/#.#.#/###.#/#.#.#/#.#.#/#..#.',
  'Я': '.####/#...#/#...#/.####/..#.#/.#..#/#...#',
  'Ё': '.#.#./...../#####/#..../####./#..../#####',

  ' ': '...../...../...../...../...../...../.....',
  '.': '...../...../...../...../...../.##../.##..',
  ',': '...../...../...../...../.##../.##../.#...',
  '!': '.#.../.#.../.#.../.#.../.#.../...../.#...',
  '?': '.###./#...#/....#/...#./..#../...../..#..',
  ':': '...../.##../.##../...../.##../.##../.....',
  ';': '...../.##../.##../...../.##../.##../.#...',
  '-': '...../...../...../####./...../...../.....',
  '\u2014': '...../...../...../#####/...../...../.....',
  '+': '...../..#../..#../#####/..#../..#../.....',
  '=': '...../...../#####/...../#####/...../.....',
  '*': '...../..#../#.#.#/.###./#.#.#/..#../.....',
  '/': '....#/....#/...#./..#../.#.../#..../#....',
  '(': '..##./.#.../.#.../.#.../.#.../.#.../..##.',
  ')': '.##../...#./...#./...#./...#./...#./.##..',
  '\u00ab': '...../..#.#/.#.#./#.#../.#.#./..#.#/.....',
  '\u00bb': '...../#.#../.#.#./..#.#/.#.#./#.#../.....',
  '"': '.#.#./.#.#./...../...../...../...../.....',
  "'": '..#../..#../...../...../...../...../.....',
  '<': '....#/...#./..#../.#.../..#../...#./....#',
  '>': '#..../.#.../..#../...#./..#../.#.../#....',
  '%': '#...#/....#/...#./..#../.#.../#..../#...#',
  '_': '...../...../...../...../...../...../#####',
  '\u2665': '...../.#.#./#####/#####/.###./..#../.....'
};

/* Кириллические буквы, начертание которых совпадает с латинскими */
const GLYPH_ALIAS = {
  'А': 'A', 'В': 'B', 'Е': 'E', 'К': 'K', 'М': 'M', 'Н': 'H',
  'О': 'O', 'Р': 'P', 'С': 'C', 'Т': 'T', 'Х': 'X',
  '–': '-', '—': '-', '…': '.', '’': "'", '“': '"', '”': '"'
};

const PixelText = {
  cache: new Map(),
  atlas: null,

  _prep() {
    if (this.atlas) return;
    this.atlas = {};
    for (const ch in GLYPHS) {
      const rows = GLYPHS[ch].split('/');
      let ink = 0;
      for (let i = 0; i < rows.length; i++) {
        const k = rows[i].lastIndexOf('#');
        if (k + 1 > ink) ink = k + 1;
      }
      this.atlas[ch] = { rows: rows, w: ch === ' ' ? 3 : Math.max(1, ink) };
    }
  },

  glyph(ch) {
    this._prep();
    let g = this.atlas[ch];
    if (g) return g;
    const up = ch.toUpperCase();
    g = this.atlas[up] || this.atlas[GLYPH_ALIAS[up]];
    return g || this.atlas['?'];
  },

  scaleFor(size) { return Math.max(1, Math.round(size / 8)); },

  width(text, size) {
    this._prep();
    const sc = this.scaleFor(size);
    const str = String(text);
    let w = 0;
    for (let i = 0; i < str.length; i++) w += this.glyph(str[i]).w + 1;
    return Math.max(0, w - 1) * sc;
  },

  height(size) { return FONT_H * this.scaleFor(size); },

  make(text, size, color) {
    const sc = this.scaleFor(size);
    const key = text + '|' + sc + '|' + color;
    let c = this.cache.get(key);
    if (c) return c;

    const str = String(text);
    const w = Math.max(1, this.width(text, size));
    const h = FONT_H * sc;
    const cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    const g = cv.getContext('2d');
    g.fillStyle = color;
    let px = 0;
    for (let i = 0; i < str.length; i++) {
      const gl = this.glyph(str[i]);
      for (let r = 0; r < FONT_H; r++) {
        const row = gl.rows[r] || '';
        for (let cIdx = 0; cIdx < gl.w; cIdx++) {
          if (row[cIdx] === '#') g.fillRect((px + cIdx) * sc, r * sc, sc, sc);
        }
      }
      px += gl.w + 1;
    }
    this.cache.set(key, cv);
    if (this.cache.size > 900) this.cache.clear();
    return cv;
  },

  draw(ctx, text, x, y, size, color) {
    const cv = this.make(text, size, color);
    ctx.drawImage(cv, Math.round(x), Math.round(y));
    return cv.width;
  },
  center(ctx, text, cx, y, size, color) {
    const cv = this.make(text, size, color);
    ctx.drawImage(cv, Math.round(cx - cv.width / 2), Math.round(y));
    return cv.width;
  },
  shadow(ctx, text, x, y, size, color, bold, shadowCol) {
    const sc = this.scaleFor(size);
    this.draw(ctx, text, x + sc, y + sc, size, shadowCol || '#000000');
    return this.draw(ctx, text, x, y, size, color);
  },
  centerShadow(ctx, text, cx, y, size, color, bold, shadowCol) {
    const sc = this.scaleFor(size);
    const w = this.width(text, size);
    this.draw(ctx, text, cx - w / 2 + sc, y + sc, size, shadowCol || '#000000');
    return this.draw(ctx, text, cx - w / 2, y, size, color);
  }
};

/* ---------- Палитры ---------- */
const PAL = {
  hair: '#e8dbbe', hairL: '#fdf6e4', hairD: '#bfa885', hairR: '#8d7a5e',
  skin: '#fbe6d4', skinD: '#e8c4ab', skinS: '#c9987c',
  cloth: '#242430', clothL: '#383a50', clothD: '#131319',
  jean: '#20202c', jeanL: '#2d2f3f',
  boot: '#0d0d12',
  lip: '#c4676f', eye: '#2a2028', metal: '#9aa6b4', metalD: '#5c6673',
  wood: '#6b4a2c', woodD: '#432d1a',
  blood: '#8e2432'
};

const Art = {
  /* ---------- Рина ---------- */
  W: 14, H: 24,

  /* Буфер для «вспышки при попадании»: рисуем спрайт отдельно,
     тонируем только его пиксели и переносим на основной холст. */
  buf: null, bufCtx: null, BUF: 160, BOFF: 32,
  flashDraw(ctx, x, y, drawFn, alpha, color) {
    if (!this.buf) {
      this.buf = document.createElement('canvas');
      this.buf.width = this.BUF; this.buf.height = this.BUF;
      this.bufCtx = this.buf.getContext('2d');
      this.bufCtx.imageSmoothingEnabled = false;
    }
    const b = this.bufCtx, O = this.BOFF;
    b.clearRect(0, 0, this.BUF, this.BUF);
    b.save(); b.translate(O, O);
    drawFn(b);
    b.restore();
    if (alpha > 0) {
      b.globalCompositeOperation = 'source-atop';
      b.globalAlpha = alpha;
      b.fillStyle = color || '#ffffff';
      b.fillRect(0, 0, this.BUF, this.BUF);
      b.globalCompositeOperation = 'source-over';
      b.globalAlpha = 1;
    }
    ctx.drawImage(this.buf, Math.round(x) - O, Math.round(y) - O);
  },

  rina(ctx, x, y, o) {
    o = o || {};
    const face = o.face || 1;
    const st = o.state || 'idle';
    const t = o.t || 0;

    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    if (face < 0) { ctx.translate(this.W, 0); ctx.scale(-1, 1); }

    const P = (px, py, pw, ph, c) => { ctx.fillStyle = c; ctx.fillRect(px, py, pw, ph); };
    const H = PAL;

    let bob = 0, legF = 0, sway = 0;
    if (st === 'run') {
      // один подскок за полный шаговый цикл — иначе спрайт «дрожит»
      legF = Math.floor(t * 9) % 4;
      bob = (legF === 0) ? 1 : 0;
      sway = (legF === 2) ? 1 : 0;
    } else if (st === 'idle') {
      bob = Math.floor(t * 2.2) % 2;
      sway = bob;
    } else if (st === 'jump') { sway = 2; }
    else if (st === 'fall') { sway = 1; }
    const oy = bob;
    const hasGun = o.weapon && WEAPONS[o.weapon] && WEAPONS[o.weapon].kind === 'gun';

    /* --- 1. длинные волосы сзади --- */
    P(1 - sway, 3 + oy, 12 + sway, 16, H.hairD);
    P(2 - sway, 2 + oy, 10 + sway, 15, H.hair);
    P(2 - sway, 17 + oy, 4, 3, H.hairD);
    P(8, 17 + oy, 4, 3, H.hairD);
    P(2 - sway, 19 + oy, 3, 1, H.hairR);
    P(9, 19 + oy, 3, 1, H.hairR);

    /* --- 2. ноги (широкие чёрные джинсы) --- */
    const legY = 17 + oy;
    if (st === 'jump') {
      P(3, legY, 5, 5, H.jeanL); P(8, legY - 1, 4, 5, H.jean);
      P(3, legY + 5, 5, 2, H.boot); P(8, legY + 4, 5, 2, H.boot);
    } else if (st === 'fall') {
      P(2, legY, 5, 6, H.jeanL); P(8, legY, 4, 6, H.jean);
      P(2, legY + 6, 5, 1, H.boot); P(8, legY + 6, 5, 1, H.boot);
    } else if (st === 'run') {
      const poses = [
        [[3, 0, 4, 6], [8, 0, 4, 6]],
        [[1, 0, 5, 5], [8, 1, 5, 5]],
        [[4, 0, 4, 6], [7, 0, 4, 6]],
        [[8, 0, 5, 5], [1, 1, 5, 5]]
      ][legF];
      poses.forEach((p, i) => {
        P(p[0], legY + p[1], p[2], p[3], i ? H.jean : H.jeanL);
        P(p[0], legY + p[1] + p[3], p[2], 1, H.boot);
      });
    } else {
      P(3, legY, 4, 6, H.jeanL); P(7, legY, 4, 6, H.jean);
      P(2, legY + 6, 5, 1, H.boot); P(7, legY + 6, 5, 1, H.boot);
    }

    /* --- 3. торс: оверсайз чёрная кофта --- */
    P(2, 9 + oy, 10, 9, H.cloth);
    P(3, 9 + oy, 8, 1, H.clothL);
    P(2, 16 + oy, 10, 2, H.clothD);
    P(5, 9 + oy, 4, 1, H.clothD);
    P(6, 11 + oy, 1, 1, '#c3cfdd'); P(8, 11 + oy, 1, 1, '#c3cfdd');
    P(7, 12 + oy, 1, 2, '#e2ecf8');

    /* --- 4. сумка через плечо --- */
    P(1, 13 + oy, 4, 5, '#17171f');
    P(1, 13 + oy, 4, 1, '#2e2e3c');
    P(2, 15 + oy, 1, 1, '#8d8d9c');

    /* --- 5. дальняя рука --- */
    const swing = st === 'run' ? ((legF === 1) ? -1 : (legF === 3 ? 1 : 0)) : 0;
    P(0, 10 + oy + swing, 2, 6, H.clothL);
    P(0, 16 + oy + swing, 2, 2, H.skin);

    /* --- 6. голова --- */
    P(4, 2 + oy, 7, 8, H.skin);
    P(4, 8 + oy, 7, 2, H.skinD);
    P(10, 3 + oy, 1, 6, H.skinD);
    P(3, 1 + oy, 9, 3, H.hair);
    P(4, 0 + oy, 7, 2, H.hairL);
    P(3, 3 + oy, 2, 6, H.hair);
    P(11, 2 + oy, 1, 7, H.hair);
    P(3, 1 + oy, 1, 8, H.hairD);
    P(5, 3 + oy, 2, 1, H.hairR); P(8, 3 + oy, 2, 1, H.hairR);
    P(5, 5 + oy, 2, 2, '#ffffff'); P(8, 5 + oy, 2, 2, '#ffffff');
    P(6, 5 + oy, 1, 2, '#4f6f57'); P(9, 5 + oy, 1, 2, '#4f6f57');
    P(5, 4 + oy, 2, 1, H.eye); P(8, 4 + oy, 2, 1, H.eye);
    P(10, 4 + oy, 1, 1, H.eye);
    P(6, 8 + oy, 3, 1, H.lip);

    /* --- 7. пряди волос спереди, поверх плеч --- */
    P(2, 8 + oy, 2, 10, H.hair);
    P(2, 8 + oy, 1, 10, H.hairL);
    P(2, 18 + oy, 2, 1, H.hairD);
    P(10, 8 + oy, 2, 9, H.hair);
    P(11, 8 + oy, 1, 9, H.hairD);
    P(10, 17 + oy, 2, 1, H.hairD);

    /* --- 8. ближняя рука + оружие --- */
    const aim = o.aim || 0;
    if (st === 'attackM') {
      const ph = o.atkT || 0;
      if (ph < 0.35) { P(9, 6 + oy, 3, 4, H.cloth); P(11, 5 + oy, 2, 2, H.skin); }
      else { P(10, 12 + oy, 4, 3, H.cloth); P(13, 12 + oy, 2, 2, H.skin); }
      if (o.weapon && o.weapon !== 'fist') this.heldWeapon(ctx, o.weapon, 13, 12 + oy, st, ph);
    } else if (hasGun) {
      const ay = 11 + oy + aim * 3;
      P(9, ay, 5, 3, H.cloth);
      P(9, ay, 5, 1, H.clothL);
      P(13, ay + 1, 1, 2, H.skin);
      this.heldWeapon(ctx, o.weapon, 14, ay, st, 0);
    } else {
      P(11, 10 + oy - swing, 2, 6, H.cloth);
      P(11, 16 + oy - swing, 2, 2, H.skin);
      if (o.weapon && o.weapon !== 'fist') this.heldWeapon(ctx, o.weapon, 12, 13 + oy - swing, st, 0);
    }

    ctx.restore();
  },

  /* ---------- Оружие в руке ---------- */
  heldWeapon(ctx, id, x, y, st, atkT) {
    const P = (px, py, pw, ph, c) => { ctx.fillStyle = c; ctx.fillRect(x + px, y + py, pw, ph); };
    const M = '#b6c2d0', MD = '#6d7784', MB = '#2f333c', W = '#9a6a38', WD = '#6b4726';
    switch (id) {
      case 'knife':
        if (st === 'attackM') {
          if (atkT < 0.35) { P(-1, -5, 2, 6, '#eef4fb'); P(-1, 1, 2, 2, WD); }
          else { P(0, 0, 6, 2, '#eef4fb'); P(5, 0, 1, 2, '#ffffff'); P(-2, 0, 2, 2, WD); }
        } else { P(0, -4, 2, 5, '#eef4fb'); P(0, 1, 2, 2, WD); }
        break;
      case 'sword':
        if (st === 'attackM') {
          if (atkT < 0.35) { P(0, -9, 2, 11, '#eef4fb'); P(0, -10, 2, 2, '#ffffff'); P(-2, 1, 6, 2, MD); }
          else { P(0, 0, 12, 2, '#eef4fb'); P(11, -1, 2, 4, '#ffffff'); P(-2, -2, 2, 6, MD); }
        } else { P(0, -8, 2, 10, '#eef4fb'); P(-1, 1, 4, 2, MD); }
        break;
      case 'bat':
        if (st === 'attackM' && atkT >= 0.35) { P(0, 0, 7, 3, W); P(6, -1, 5, 5, WD); }
        else { P(0, -8, 3, 9, W); P(0, -10, 3, 4, WD); }
        break;
      case 'pistol':
        P(0, 0, 6, 3, MD); P(5, 0, 2, 2, M); P(0, 2, 2, 3, MB); P(1, 1, 3, 1, M);
        break;
      case 'ak':
        P(-3, 0, 12, 3, MD); P(8, 1, 4, 1, M); P(-3, 2, 3, 3, W);
        P(1, 3, 3, 3, MB); P(-1, -1, 4, 1, MB); P(-5, 1, 3, 2, W); P(0, 0, 8, 1, M);
        break;
      case 'shotgun':
        P(-3, 0, 13, 3, MD); P(9, 0, 3, 3, MB); P(-5, 1, 4, 3, W); P(-2, 0, 10, 1, M);
        P(0, 3, 4, 2, WD);
        break;
      case 'flamer':
        P(-3, -1, 11, 4, '#5c7048'); P(8, 0, 4, 2, MD); P(-6, -3, 4, 7, '#8a4a30');
        P(-5, -2, 2, 4, '#b06044'); P(0, -1, 6, 1, '#7d9463');
        break;
      case 'laser':
        P(-2, -1, 11, 4, '#39466a'); P(9, 0, 4, 2, '#7cf0ff'); P(0, -2, 6, 1, '#a8f4ff');
        P(-1, 3, 4, 2, '#242b42'); P(3, 0, 3, 2, '#5fd8f0');
        break;
    }
  },

  /* ---------- Иконка оружия (HUD / дроп) ---------- */
  weaponIcon(ctx, id, x, y, s) {
    s = s || 1;
    ctx.save(); ctx.translate(Math.round(x), Math.round(y)); ctx.scale(s, s);
    const P = (px, py, pw, ph, c) => { ctx.fillStyle = c; ctx.fillRect(px, py, pw, ph); };
    const M = PAL.metal, MD = PAL.metalD, W = PAL.wood;
    switch (id) {
      case 'knife': P(2, 5, 8, 1, '#e6ecf4'); P(2, 4, 6, 1, '#ffffff'); P(9, 4, 1, 3, '#c8d2de'); P(0, 4, 3, 3, W); break;
      case 'sword': P(1, 5, 10, 2, '#e8eef6'); P(2, 4, 8, 1, '#ffffff'); P(11, 5, 1, 2, '#ffffff'); P(0, 3, 1, 6, MD); P(-2, 5, 2, 2, W); break;
      case 'bat': P(4, 3, 8, 5, W); P(9, 2, 3, 7, PAL.woodD); P(0, 5, 5, 2, '#8a6234'); break;
      case 'pistol': P(1, 3, 9, 3, MD); P(8, 3, 3, 2, M); P(1, 6, 3, 4, '#22222c'); P(3, 6, 2, 2, MD); break;
      case 'ak': P(0, 3, 14, 3, MD); P(11, 3, 4, 2, M); P(0, 6, 3, 4, W); P(4, 6, 3, 3, '#2c2c38'); P(6, 2, 4, 1, '#2c2c38'); break;
      case 'shotgun': P(0, 4, 15, 3, MD); P(12, 4, 4, 3, '#3a3a48'); P(0, 6, 5, 3, W); P(3, 7, 4, 2, PAL.woodD); break;
      case 'flamer': P(2, 3, 10, 5, '#4a5a3a'); P(11, 4, 5, 2, MD); P(0, 1, 4, 8, '#6b3a2a'); P(1, 2, 2, 3, '#8d4c36'); break;
      case 'laser': P(1, 3, 12, 4, '#2f3a52'); P(12, 4, 5, 2, '#63e7ff'); P(3, 2, 5, 1, '#9ef0ff'); P(2, 7, 4, 3, '#1e2436'); break;
      default: P(3, 4, 6, 5, PAL.skin);
    }
    ctx.restore();
  },

  /* ---------- Сердце ---------- */
  heart(ctx, x, y, full) {
    x = Math.round(x); y = Math.round(y);
    const c1 = full ? '#e8384f' : '#3a2028';
    const c2 = full ? '#ff8fa0' : '#4c2c34';
    const P = (px, py, pw, ph, c) => { ctx.fillStyle = c; ctx.fillRect(x + px, y + py, pw, ph); };
    P(1, 1, 3, 1, c1); P(6, 1, 3, 1, c1);
    P(0, 2, 10, 3, c1);
    P(1, 5, 8, 1, c1); P(2, 6, 6, 1, c1); P(3, 7, 4, 1, c1); P(4, 8, 2, 1, c1);
    P(1, 2, 2, 1, c2); P(2, 1, 1, 1, c2);
  },

  /* ---------- Кошечка ---------- */
  cat(ctx, x, y, o) {
    o = o || {};
    const face = o.face || 1, t = o.t || 0, run = o.run;
    const col = o.col || ['#8a8a94', '#d99a4e', '#2a2a34', '#e8e4dc'][o.variant || 0];
    const dark = o.variant === 2 ? '#1a1a22' : '#00000033';
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    if (face < 0) { ctx.translate(14, 0); ctx.scale(-1, 1); }
    const P = (px, py, pw, ph, c) => { ctx.fillStyle = c; ctx.fillRect(px, py, pw, ph); };
    const bob = run ? (Math.floor(t * 14) % 2) : (Math.floor(t * 2) % 2);
    // хвост
    const tw = Math.sin(t * 6) * 2;
    P(0, 3 + bob + Math.round(tw), 2, 2, col);
    P(1, 2 + bob + Math.round(tw * 0.5), 2, 2, col);
    // тело
    P(2, 5 + bob, 8, 4, col);
    P(2, 8 + bob, 8, 1, dark);
    // лапы
    if (run) {
      const f = Math.floor(t * 14) % 2;
      P(3, 9 + bob, 2, 2 - f, col); P(7, 9 + bob, 2, 1 + f, col);
    } else { P(3, 9 + bob, 2, 2, col); P(7, 9 + bob, 2, 2, col); }
    // голова
    P(8, 2 + bob, 5, 5, col);
    P(8, 1 + bob, 1, 2, col); P(11, 1 + bob, 1, 2, col); // ушки
    P(9, 4 + bob, 1, 1, '#1f1f28'); P(11, 4 + bob, 1, 1, '#1f1f28'); // глаза
    P(12, 5 + bob, 1, 1, '#f2a0b4'); // носик
    ctx.restore();
  },

  /* ---------- Враги ---------- */
  gopnik(ctx, x, y, o) {
    o = o || {}; const face = o.face || 1, t = o.t || 0, w = 14, h = 22;
    ctx.save(); ctx.translate(Math.round(x), Math.round(y));
    if (face < 0) { ctx.translate(w, 0); ctx.scale(-1, 1); }
    const P = (px, py, pw, ph, c) => { ctx.fillStyle = c; ctx.fillRect(px, py, pw, ph); };
    const f = Math.floor(t * 7) % 4;
    const oy = (f === 0) ? 1 : 0;
    const TRK = '#1d2440', STR = '#e6ecf2', TRKD = '#131828';
    // ноги (в трико с лампасами)
    const spread = [0, 2, 0, -2][f];
    P(3 + spread, 14 + oy, 4, 7, TRK); P(7 - spread, 14 + oy, 4, 7, TRK);
    P(3 + spread, 14 + oy, 1, 7, STR); P(10 - spread, 14 + oy, 1, 7, STR);
    P(3 + spread, 21 + oy, 4, 1, '#0c0c12'); P(7 - spread, 21 + oy, 4, 1, '#0c0c12');
    // торс
    P(2, 7 + oy, 10, 8, TRK);
    P(2, 7 + oy, 10, 1, '#2b3455');
    P(2, 9 + oy, 10, 1, STR); P(2, 11 + oy, 10, 1, STR);
    P(2, 14 + oy, 10, 1, TRKD);
    // руки
    P(0, 8 + oy, 2, 6, TRK); P(12, 8 + oy, 2, 6, TRK);
    P(0, 14 + oy, 2, 2, PAL.skinS); P(12, 14 + oy, 2, 2, PAL.skinS);
    // голова
    P(4, 1 + oy, 7, 7, PAL.skin);
    P(4, 6 + oy, 7, 2, PAL.skinD);
    P(5, 3 + oy, 2, 1, '#2a2028'); P(8, 3 + oy, 2, 1, '#2a2028');
    P(5, 4 + oy, 2, 1, '#5a2020'); P(8, 4 + oy, 2, 1, '#5a2020');
    P(6, 6 + oy, 3, 1, '#7a3a3a');
    // кепка
    P(3, 0 + oy, 9, 3, '#101018');
    P(3, 3 + oy, 10, 1, '#1c1c26');
    P(11, 3 + oy, 3, 1, '#0a0a10');
    ctx.restore();
  },

  bandit(ctx, x, y, o) {
    o = o || {}; const face = o.face || 1, t = o.t || 0, w = 14;
    ctx.save(); ctx.translate(Math.round(x), Math.round(y));
    if (face < 0) { ctx.translate(w, 0); ctx.scale(-1, 1); }
    const P = (px, py, pw, ph, c) => { ctx.fillStyle = c; ctx.fillRect(px, py, pw, ph); };
    const f = Math.floor(t * 6.5) % 4;
    const oy = (f === 0) ? 1 : 0;
    const JCK = '#4a3524', JCKD = '#2e2016', PNT = '#2a2a33';
    const spread = [0, 2, 0, -2][f];
    P(3 + spread, 14 + oy, 4, 7, PNT); P(7 - spread, 14 + oy, 4, 7, PNT);
    P(3 + spread, 21 + oy, 4, 1, '#12121a'); P(7 - spread, 21 + oy, 4, 1, '#12121a');
    P(2, 7 + oy, 10, 8, JCK);
    P(6, 7 + oy, 2, 8, JCKD);
    P(2, 7 + oy, 10, 1, '#5e442e');
    P(2, 13 + oy, 10, 1, '#6a4c30'); // ремень
    P(0, 8 + oy, 2, 6, JCK); P(12, 8 + oy, 2, 5, JCK);
    P(0, 14 + oy, 2, 2, PAL.skinD);
    // рука с пистолетом вперёд
    P(12, 11 + oy, 2, 2, PAL.skinD);
    P(13, 11 + oy, 3, 2, PAL.metalD);
    P(4, 1 + oy, 7, 7, PAL.skinD);
    P(4, 6 + oy, 7, 2, PAL.skinS);
    P(5, 3 + oy, 2, 1, '#180f14'); P(8, 3 + oy, 2, 1, '#180f14');
    P(4, 5 + oy, 7, 1, '#2b2118'); // щетина/повязка
    P(3, 0 + oy, 9, 3, '#2c2c38'); // шапка
    P(3, 2 + oy, 9, 1, '#3c3c4c');
    ctx.restore();
  },

  orc(ctx, x, y, o) {
    o = o || {}; const face = o.face || 1, t = o.t || 0, w = 20;
    ctx.save(); ctx.translate(Math.round(x), Math.round(y));
    if (face < 0) { ctx.translate(w, 0); ctx.scale(-1, 1); }
    const P = (px, py, pw, ph, c) => { ctx.fillStyle = c; ctx.fillRect(px, py, pw, ph); };
    const f = Math.floor(t * 5.5) % 4;
    const oy = (f === 0) ? 1 : 0;
    const G = '#4e7a3c', GD = '#37592a', GL = '#66964e';
    const spread = [0, 3, 0, -3][f];
    P(4 + spread, 18 + oy, 5, 7, '#3b2a1c'); P(10 - spread, 18 + oy, 5, 7, '#3b2a1c');
    P(4 + spread, 24 + oy, 5, 2, '#211710'); P(10 - spread, 24 + oy, 5, 2, '#211710');
    // торс
    P(3, 8 + oy, 14, 11, G);
    P(3, 8 + oy, 14, 2, GL);
    P(3, 17 + oy, 14, 2, GD);
    P(6, 11 + oy, 8, 5, '#5a3f28'); // жилет
    P(6, 11 + oy, 8, 1, '#79573a');
    // руки
    P(0, 9 + oy, 4, 8, G); P(16, 9 + oy, 4, 8, G);
    P(0, 16 + oy, 4, 3, GD); P(16, 16 + oy, 4, 3, GD);
    // голова
    P(5, 1 + oy, 10, 8, G);
    P(5, 7 + oy, 10, 2, GD);
    P(6, 3 + oy, 3, 2, '#f2e04a'); P(11, 3 + oy, 3, 2, '#f2e04a');
    P(7, 3 + oy, 1, 2, '#1a1a10'); P(12, 3 + oy, 1, 2, '#1a1a10');
    P(6, 2 + oy, 3, 1, GD); P(11, 2 + oy, 3, 1, GD);
    P(7, 7 + oy, 2, 2, '#f2f0e0'); P(11, 7 + oy, 2, 2, '#f2f0e0'); // клыки
    P(4, 3 + oy, 1, 3, GL); P(15, 3 + oy, 1, 3, GL); // уши
    ctx.restore();
  },

  zombie(ctx, x, y, o) {
    o = o || {}; const face = o.face || 1, t = o.t || 0, w = 14;
    ctx.save(); ctx.translate(Math.round(x), Math.round(y));
    if (face < 0) { ctx.translate(w, 0); ctx.scale(-1, 1); }
    const P = (px, py, pw, ph, c) => { ctx.fillStyle = c; ctx.fillRect(px, py, pw, ph); };
    const f = Math.floor(t * 4) % 4;
    const oy = (f === 0) ? 1 : 0;
    const Z = '#7d9166', ZD = '#5c6e4a', C = '#3d4238';
    const lean = Math.floor(Math.sin(t * 3) * 1);
    P(4, 15 + oy, 4, 7, C); P(8, 15 + oy, 3, 7, C);
    P(4, 21 + oy, 4, 1, '#1a1a1a');
    P(3 + lean, 8 + oy, 9, 8, C);
    P(3 + lean, 8 + oy, 9, 1, '#4c5346');
    P(5 + lean, 12 + oy, 3, 3, ZD); // прореха
    // руки вперёд
    P(11 + lean, 9 + oy, 5, 2, Z);
    P(15 + lean, 9 + oy, 2, 2, ZD);
    P(1 + lean, 10 + oy, 4, 2, Z);
    // голова
    P(4 + lean, 2 + oy, 7, 7, Z);
    P(4 + lean, 7 + oy, 7, 2, ZD);
    P(5 + lean, 4 + oy, 2, 2, '#101010'); P(8 + lean, 4 + oy, 2, 2, '#d8e8c0');
    P(9 + lean, 4 + oy, 1, 1, '#101010');
    P(5 + lean, 7 + oy, 5, 1, '#2a1a1a');
    P(4 + lean, 1 + oy, 6, 2, '#465236'); // клок волос
    P(6 + lean, 8 + oy, 1, 2, '#7a1f28'); // капля
    ctx.restore();
  },

  dog(ctx, x, y, o) {
    o = o || {}; const face = o.face || 1, t = o.t || 0, w = 20;
    ctx.save(); ctx.translate(Math.round(x), Math.round(y));
    if (face < 0) { ctx.translate(w, 0); ctx.scale(-1, 1); }
    const P = (px, py, pw, ph, c) => { ctx.fillStyle = c; ctx.fillRect(px, py, pw, ph); };
    const f = Math.floor(t * 14) % 2;
    const D = '#5a4436', DD = '#3d2d24';
    P(1, 4, 13, 6, D);
    P(1, 9, 13, 1, DD);
    P(0, 3, 3, 3, DD); // хвост
    P(13, 2, 6, 6, D);
    P(17, 5, 3, 2, DD); // морда
    P(15, 3, 1, 2, '#e84a3a'); P(17, 3, 1, 2, '#e84a3a'); // глаза
    P(13, 0, 2, 3, DD); P(16, 0, 2, 3, DD); // уши
    P(17, 6, 3, 1, '#f0f0e8'); // зубы
    if (f) { P(3, 10, 3, 3, D); P(9, 10, 3, 2, D); }
    else { P(3, 10, 3, 2, D); P(9, 10, 3, 3, D); }
    ctx.restore();
  },

  /* ---------- Декор ---------- */
  barrel(ctx, x, y, glow) {
    x = Math.round(x); y = Math.round(y);
    const P = (px, py, pw, ph, c) => { ctx.fillStyle = c; ctx.fillRect(x + px, y + py, pw, ph); };
    P(0, 0, 12, 16, '#4a5230');
    P(0, 0, 12, 2, '#5f6a3e');
    P(1, 2, 10, 12, '#3d4428');
    P(0, 4, 12, 1, '#59633a'); P(0, 11, 12, 1, '#59633a');
    P(0, 14, 12, 2, '#2a2f1c');
    // знак радиации
    P(4, 6, 4, 4, glow ? '#d8ea3a' : '#8a9a2a');
    P(5, 7, 2, 2, '#20240f');
  },

  crate(ctx, x, y) {
    const P = (px, py, pw, ph, c) => { ctx.fillStyle = c; ctx.fillRect(x + px, y + py, pw, ph); };
    P(0, 0, 14, 14, '#6b4a2c');
    P(1, 1, 12, 12, '#7d5834');
    P(0, 0, 14, 1, '#8f6a42'); P(0, 13, 14, 1, '#432d1a');
    P(1, 6, 12, 2, '#5c3f26');
    P(6, 1, 2, 12, '#5c3f26');
  },

  flag(ctx, x, y, t) {
    x = Math.round(x); y = Math.round(y);
    const P = (px, py, pw, ph, c) => { ctx.fillStyle = c; ctx.fillRect(x + px, y + py, pw, ph); };
    P(0, 0, 2, 40, '#5a6070');
    P(0, 0, 1, 40, '#7a8290');
    const wave = Math.round(Math.sin(t * 4) * 1.5);
    P(2, 2 + wave, 16, 10, '#2fbf6a');
    P(2, 2 + wave, 16, 2, '#63e79a');
    P(2, 10 + wave, 16, 2, '#1d8a4a');
    // «ВЫХОД»
    P(5, 5 + wave, 2, 4, '#0e1a12'); P(9, 5 + wave, 2, 4, '#0e1a12'); P(13, 5 + wave, 2, 4, '#0e1a12');
  }
};
