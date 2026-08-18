'use strict';
/* ==========================================================
   Game — главный цикл, состояния, камера, интерфейс
   ========================================================== */

const SAVE_KEY = 'rina_escape_iv_v1';

const Game = {
  W: 480, H: 270,
  cv: null, ctx: null,
  state: 'boot', stateT: 0,
  t: 0, last: 0,
  camX: 0, camY: 0, shake: 0, hitStop: 0,
  level: null, levelIdx: 0,
  player: null,
  enemies: [], bullets: [], pickups: [], cats: [], particles: [], floats: [], shocks: [],
  boss: null, bossSpawned: false,
  score: 0, kills: 0, catCount: 0, levelTime: 0, totalScore: 0,
  toastMsg: null, toastT: 0, toastCol: '#fff',
  muzzle: null,
  menuSel: 0, menuMode: 'main', levelSel: 0,
  flash: 0, fade: 0, fadeDir: 0,
  save: { unlocked: 1, best: 0, cats: 0, finished: false },
  paused: false, pauseSel: 0,
  banner: null,

  /* ================= загрузка ================= */
  init() {
    this.cv = document.getElementById('game');
    this.ctx = this.cv.getContext('2d', { alpha: false });
    this.ctx.imageSmoothingEnabled = false;
    Input.init();
    Audio8.init();
    this.loadSave();
    this.resize();
    addEventListener('resize', () => this.resize());
    document.addEventListener('visibilitychange', () => {
      if (!Audio8.ctx) return;
      if (document.hidden) { try { Audio8.ctx.suspend(); } catch (e) {} }
      else { try { Audio8.ctx.resume(); } catch (e) {} }
    });
    this.setState('splash');
    this.last = performance.now();
    requestAnimationFrame(ts => this.loop(ts));
  },

  loadSave() {
    try {
      const s = JSON.parse(localStorage.getItem(SAVE_KEY));
      if (s && typeof s.unlocked === 'number') this.save = Object.assign(this.save, s);
    } catch (e) {}
  },
  writeSave() {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(this.save)); } catch (e) {}
  },

  resize() {
    const w = innerWidth, h = innerHeight;
    let s = Math.min(w / this.W, h / this.H);
    // на больших экранах — «чистое» масштабирование, на маленьких заполняем экран
    s = s >= 1 ? Math.floor(s * 8) / 8 : s;
    this.cv.style.width = Math.round(this.W * s) + 'px';
    this.cv.style.height = Math.round(this.H * s) + 'px';
  },

  setState(s) { this.state = s; this.stateT = 0; },

  /* ================= цикл ================= */
  loop(ts) {
    let dt = (ts - this.last) / 1000;
    this.last = ts;
    if (dt > 0.05) dt = 0.05;
    this.t += dt;
    this.stateT += dt;

    this.update(dt);
    this.draw();
    Input.endFrame();
    requestAnimationFrame(t => this.loop(t));
  },

  update(dt) {
    if (this.fadeDir) {
      this.fade += this.fadeDir * dt * 2.6;
      if (this.fade >= 1) { this.fade = 1; this.fadeDir = 0; if (this.fadeCb) { const c = this.fadeCb; this.fadeCb = null; c(); } }
      if (this.fade <= 0) { this.fade = 0; this.fadeDir = 0; }
    }
    if (Input.hit('mute')) {
      const m = Audio8.toggleMute();
      this.toast(m ? 'ЗВУК ВЫКЛ' : 'ЗВУК ВКЛ', '#8fe8ff');
    }
    if (this.flash > 0) this.flash -= dt * 3;
    if (this.toastT > 0) this.toastT -= dt;

    switch (this.state) {
      case 'splash': this.upSplash(dt); break;
      case 'comic': Comic.update(dt); break;
      case 'menu': this.upMenu(dt); break;
      case 'levelIntro': this.upLevelIntro(dt); break;
      case 'play': this.upPlay(dt); break;
      case 'dead': this.upDead(dt); break;
      case 'clear': this.upClear(dt); break;
      case 'gameover': this.upGameOver(dt); break;
      case 'outro': Comic.update(dt); break;
    }
  },

  fadeTo(cb) { this.fadeDir = 1; this.fadeCb = () => { cb(); this.fadeDir = -1; }; },

  /* ================= сплэш ================= */
  upSplash(dt) {
    if (this.stateT > 0.6 && (Input.hit('fire') || Input.hit('jump') || Input.hit('start'))) {
      Audio8.unlock();
      Audio8.sfx.confirm();
      if (this.save.unlocked > 1 || this.save.finished) {
        Audio8.play('menu');
        this.setState('menu');
      } else {
        this.startComic();
      }
    }
  },

  startComic() {
    Audio8.play('intro');
    Comic.start(INTRO_PANELS, () => {
      Audio8.play('menu');
      this.setState('menu');
    });
    this.setState('comic');
  },

  /* ================= меню ================= */
  upMenu(dt) {
    const items = this.menuMode === 'main' ? this.mainItems() : this.levelItems();
    if (Input.hit('up')) { this.menuSel = (this.menuSel - 1 + items.length) % items.length; Audio8.sfx.select(); }
    if (Input.hit('down')) { this.menuSel = (this.menuSel + 1) % items.length; Audio8.sfx.select(); }
    if (this.menuMode === 'levels') {
      if (Input.hit('left')) { this.menuSel = (this.menuSel - 1 + items.length) % items.length; Audio8.sfx.select(); }
      if (Input.hit('right')) { this.menuSel = (this.menuSel + 1) % items.length; Audio8.sfx.select(); }
      if (Input.hit('pause')) { this.menuMode = 'main'; this.menuSel = 0; Audio8.sfx.select(); }
    }
    if (Input.hit('fire') || Input.hit('jump') || Input.hit('start')) {
      Audio8.sfx.confirm();
      items[this.menuSel].go();
    }
  },

  mainItems() {
    const it = [{ label: this.save.unlocked > 1 ? 'ПРОДОЛЖИТЬ' : 'НАЧАТЬ ПОБЕГ', go: () => this.beginGame(this.save.unlocked - 1) }];
    if (this.save.unlocked > 1) it.push({ label: 'ВЫБОР РАЙОНА', go: () => { this.menuMode = 'levels'; this.menuSel = 0; } });
    it.push({ label: 'КОМИКС СНАЧАЛА', go: () => this.startComic() });
    it.push({ label: Audio8.muted ? 'ЗВУК: ВЫКЛ' : 'ЗВУК: ВКЛ', go: () => { Audio8.toggleMute(); } });
    return it;
  },
  levelItems() {
    const arr = [];
    for (let i = 0; i < this.save.unlocked && i < 10; i++) {
      arr.push({ label: (i + 1) + '. ' + LEVELS[i].name, go: () => this.beginGame(i) });
    }
    arr.push({ label: '<< НАЗАД', go: () => { this.menuMode = 'main'; this.menuSel = 0; } });
    return arr;
  },

  beginGame(idx) {
    this.totalScore = 0;
    this.fadeTo(() => this.startLevel(idx));
  },

  /* ================= уровень ================= */
  startLevel(idx) {
    this.levelIdx = idx;
    this.level = buildLevel(idx);
    BG.build(idx + 1, LEVELS[idx].theme);
    this.resetLevel();
    this.setState('levelIntro');
  },

  resetLevel() {
    const L = this.level;
    this.player = new Player(L.startX, L.startY);
    this.enemies = []; this.bullets = []; this.pickups = [];
    this.cats = []; this.particles = []; this.floats = []; this.shocks = [];
    this.boss = null; this.bossSpawned = false; this.bossDown = false;
    this.score = 0; this.kills = 0; this.catCount = 0; this.levelTime = 0;
    this.catTimer = rnd(8, 15);
    this.camX = 0; this.camY = 0; this.shake = 0;
    this.flagTaken = false;
    this.banner = null;
    this.toastT = 0;

    for (const s of L.spawns) this.enemies.push(new Enemy(s.x, s.y, s.type));
    for (const it of L.items) {
      if (it.w) {
        const p = new Pickup(it.x, it.y, 'weapon', it.w);
        p.onGround = false; p.life = 1e9;
        this.pickups.push(p);
      } else if (chance(0.5)) {
        const p = new Pickup(it.x, it.y, chance(0.35) ? 'heart' : 'ammo');
        p.life = 1e9;
        this.pickups.push(p);
      }
    }
  },

  upLevelIntro(dt) {
    if (this.stateT > 2.4 || Input.hit('fire') || Input.hit('jump') || Input.hit('start')) {
      Audio8.play(LEVELS[this.levelIdx].music);
      this.setState('play');
    }
  },

  upPlay(dt) {
    // пауза
    if (Input.hit('pause')) {
      this.paused = !this.paused;
      this.pauseSel = 0;
      Audio8.sfx.select();
    }
    if (this.paused) {
      const items = 3;
      if (Input.hit('up')) { this.pauseSel = (this.pauseSel + items - 1) % items; Audio8.sfx.select(); }
      if (Input.hit('down')) { this.pauseSel = (this.pauseSel + 1) % items; Audio8.sfx.select(); }
      if (Input.hit('fire') || Input.hit('jump') || Input.hit('start')) {
        Audio8.sfx.confirm();
        if (this.pauseSel === 0) this.paused = false;
        else if (this.pauseSel === 1) { this.paused = false; this.fadeTo(() => { this.resetLevel(); this.setState('levelIntro'); }); }
        else { this.paused = false; this.fadeTo(() => { Audio8.play('menu'); this.menuMode = 'main'; this.menuSel = 0; this.setState('menu'); }); }
      }
      return;
    }

    if (this.hitStop > 0) { this.hitStop -= dt; return; }
    this.levelTime += dt;

    const p = this.player;
    p.update(dt);

    // сущности
    for (const e of this.enemies) if (!e.dead) e.update(dt);
    for (const b of this.bullets) if (!b.dead) b.update(dt);
    for (const k of this.pickups) if (!k.dead) k.update(dt);
    for (const c of this.cats) if (!c.dead) c.update(dt);
    for (const pt of this.particles) pt.update(dt);
    for (const f of this.floats) f.update(dt);
    if (this.boss) this.boss.update(dt);

    this.enemies = this.enemies.filter(e => !e.dead);
    this.bullets = this.bullets.filter(b => !b.dead);
    this.pickups = this.pickups.filter(k => !k.dead);
    this.cats = this.cats.filter(c => !c.dead);
    this.particles = this.particles.filter(x => !x.dead);
    this.floats = this.floats.filter(f => !f.dead);
    if (this.particles.length > 260) this.particles.splice(0, this.particles.length - 260);

    if (this.muzzle) { this.muzzle.t -= dt; if (this.muzzle.t <= 0) this.muzzle = null; }
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 22);

    // кошечки
    this.catTimer -= dt;
    if (this.catTimer <= 0 && this.cats.length === 0 && !this.boss) {
      this.catTimer = rnd(16, 26);
      this.spawnCat();
    }

    // босс
    const L = this.level;
    if (L.cfg.boss && !this.bossSpawned && p.x > L.playEnd - 90) {
      this.spawnBoss(L.cfg.boss);
    }

    this.updateCamera(dt);

    // финиш
    if (!this.flagTaken && (!L.cfg.boss || (this.boss === null && this.bossSpawned && this.bossDown))) {
      if (p.x + p.w > L.flagX && p.x < L.flagX + 24) {
        this.flagTaken = true;
        p.winPose = true;
        Audio8.fadeOutStop(300);
        Audio8.sfx.levelUp();
        setTimeout(() => { if (this.state === 'play') this.finishLevel(); }, 900);
      }
    }

    if (p.dead && p.deadT > 1.6) {
      this.setState('dead');
    }
  },

  spawnCat() {
    const L = this.level, p = this.player;
    const spots = L.catSpots.filter(s => s.x > p.x + 120 && s.x < p.x + 420 && (!L.cfg.boss || s.x < L.playEnd - 40));
    if (!spots.length) return;
    const s = pick(spots);
    this.cats.push(new Cat(s.x, s.y));
  },

  spawnBoss(type) {
    this.bossSpawned = true;
    const L = this.level;
    this.boss = new Boss(type, L.bossX, (GROUND_ROW) * TILE);
    this.bossDown = false;
    Audio8.play(BOSS_DEF[type].final ? 'final' : 'boss');
    Audio8.sfx.roar();
    this.banner = { name: BOSS_DEF[type].name, sub: BOSS_DEF[type].sub, t: 3.2 };
    this.shake = 6;
    this.toastT = 0;
  },

  onBossDefeated() {
    this.boss = null;
    this.bossDown = true;
    this.flash = 1.2;
    Audio8.sfx.levelUp();
    this.toast('ПУТЬ СВОБОДЕН! БЕГИ К ВЫХОДУ >>>', '#8fffc0');
    Audio8.play(this.levelIdx === 9 ? 'victory' : LEVELS[this.levelIdx].music);
    for (let i = 0; i < 40; i++) {
      this.particles.push(new Particle(this.camX + rnd(0, 480), this.camY + rnd(40, 200),
        rnd(-80, 80), rnd(-160, -20), pick(['#ffd06a', '#ffffff', '#ff8a3a']), rnd(0.6, 1.4), 3));
    }
  },

  finishLevel() {
    this.totalScore += this.score;
    if (this.levelIdx + 1 > this.save.unlocked - 1) {
      this.save.unlocked = Math.min(10, this.levelIdx + 2);
    }
    this.save.cats += this.catCount;
    if (this.totalScore > this.save.best) this.save.best = this.totalScore;
    this.writeSave();
    Audio8.fadeOutStop(200);
    this.setState('clear');
  },

  upClear(dt) {
    if (this.stateT > 0.8 && (Input.hit('fire') || Input.hit('jump') || Input.hit('start'))) {
      Audio8.sfx.confirm();
      if (this.levelIdx >= 9) {
        this.save.finished = true;
        this.writeSave();
        this.fadeTo(() => {
          Audio8.play('intro');
          Comic.start(OUTRO_PANELS, () => {
            Audio8.play('menu');
            this.menuMode = 'main'; this.menuSel = 0;
            this.setState('menu');
          });
          this.setState('outro');
        });
      } else {
        this.fadeTo(() => this.startLevel(this.levelIdx + 1));
      }
    }
  },

  upDead(dt) {
    if (this.stateT > 0.7 && (Input.hit('fire') || Input.hit('jump') || Input.hit('start'))) {
      Audio8.sfx.confirm();
      this.fadeTo(() => { this.resetLevel(); this.setState('levelIntro'); });
    }
    if (Input.hit('pause')) {
      this.fadeTo(() => { Audio8.play('menu'); this.menuMode = 'main'; this.menuSel = 0; this.setState('menu'); });
    }
  },

  upGameOver(dt) {},

  updateCamera(dt) {
    const p = this.player, L = this.level;
    let targetX = p.cx - 176 + p.face * 26;
    let minX = 0, maxX = L.pxWidth - this.W;
    if (this.bossSpawned && (this.boss || !this.bossDown)) {
      minX = Math.max(0, L.pxWidth - this.W);
    }
    targetX = clamp(targetX, minX, maxX);
    this.camX = lerp(this.camX, targetX, 1 - Math.pow(0.0008, dt));
    this.camX = clamp(this.camX, minX, maxX);
    this.camY = clamp(p.cy - 150, 0, Math.max(0, L.pxHeight - this.H));
    // единая целочисленная камера — иначе слои дрожат друг относительно друга
    this.camXi = Math.round(this.camX);
    this.camYi = Math.round(this.camY);

    // стена входа на арену
    if (this.bossSpawned && this.boss) {
      const wall = L.pxWidth - this.W + 6;
      if (p.x < wall) { p.x = wall; if (p.vx < 0) p.vx = 0; }
    }
  },

  /* ================= мир: коллизии ================= */
  tileAt(tx, ty) {
    const L = this.level;
    if (!L) return 0;
    if (tx < 0 || tx >= L.w) return 1;
    if (ty < 0) return 0;
    if (ty >= L.h) return 0;
    return L.tiles[ty * L.w + tx];
  },
  solidPoint(x, y) {
    const t = this.tileAt(Math.floor(x / TILE), Math.floor(y / TILE));
    return t === 1 || t === 3;
  },
  rectSolid(x, y, w, h) {
    const x0 = Math.floor(x / TILE), x1 = Math.floor((x + w - 0.01) / TILE);
    const y0 = Math.floor(y / TILE), y1 = Math.floor((y + h - 0.01) / TILE);
    for (let ty = y0; ty <= y1; ty++)
      for (let tx = x0; tx <= x1; tx++) {
        const t = this.tileAt(tx, ty);
        if (t === 1 || t === 3) return true;
      }
    return false;
  },
  hazardAt(x, y) {
    return this.tileAt(Math.floor(x / TILE), Math.floor(y / TILE)) === 3;
  },

  /* ================= эффекты ================= */
  toast(msg, col) { this.toastMsg = msg; this.toastCol = col || '#ffffff'; this.toastT = 2.6; },

  spawnDust(x, y, n) {
    for (let i = 0; i < n; i++)
      this.particles.push(new Particle(x + rnd(-3, 3), y - 1, rnd(-30, 30), rnd(-40, -5), '#6a6a74', rnd(0.2, 0.5), 2, 120));
  },
  spawnSpark(x, y, col, n) {
    n = n || 6;
    for (let i = 0; i < n; i++)
      this.particles.push(new Particle(x, y, rnd(-90, 90), rnd(-90, 40), col || '#ffd08a', rnd(0.15, 0.4), 2, 200));
  },
  spawnHitFx(x, y) {
    for (let i = 0; i < 5; i++)
      this.particles.push(new Particle(x, y, rnd(-110, 110), rnd(-110, 20), pick(['#ffffff', '#ffd08a']), rnd(0.1, 0.3), 2, 240));
  },
  spawnGibs(x, y, type) {
    const col = { gopnik: '#1d2440', bandit: '#4a3524', orc: '#4e7a3c', zombie: '#7d9166', dog: '#5a4436' }[type] || '#8a2432';
    for (let i = 0; i < 12; i++)
      this.particles.push(new Particle(x, y, rnd(-130, 130), rnd(-170, -30), chance(0.35) ? '#8e2432' : col, rnd(0.5, 1.0), rndi(2, 3)));
  },
  splat(x, y) {
    for (let i = 0; i < 8; i++)
      this.particles.push(new Particle(x, y, rnd(-70, 70), rnd(-70, 10), '#f2f4ee', rnd(0.3, 0.7), 2, 300));
  },
  shockwave(x, y, col) {
    col = col || '#c8c0a0';
    for (const dir of [-1, 1]) {
      const b = new Bullet(x + dir * 14, y - 6, dir * 230, 0, { dmg: 1, type: 'shock', owner: 'enemy', life: 1.2 });
      b.grav = 0;
      this.bullets.push(b);
    }
    for (let i = 0; i < 16; i++)
      this.particles.push(new Particle(x, y - 2, rnd(-190, 190), rnd(-120, -10), col, rnd(0.3, 0.7), 2, 320));
  },

  maybeDrop(x, y) {
    const r = Math.random();
    if (r < 0.10) this.pickups.push(new Pickup(x, y, 'heart'));
    else if (r < 0.24) this.pickups.push(new Pickup(x, y, 'ammo'));
    else if (r < 0.34) this.pickups.push(new Pickup(x, y, 'weapon', pick(weaponPoolFor(this.levelIdx))));
  },

  /* ================= отрисовка ================= */
  draw() {
    const ctx = this.ctx;
    ctx.imageSmoothingEnabled = false;
    ctx.save();

    switch (this.state) {
      case 'splash': this.drawSplash(ctx); break;
      case 'comic': case 'outro': Comic.draw(ctx); break;
      case 'menu': this.drawMenu(ctx); break;
      case 'levelIntro': this.drawWorld(ctx); this.drawLevelIntro(ctx); break;
      case 'play': this.drawWorld(ctx); this.drawHUD(ctx); if (this.paused) this.drawPause(ctx); break;
      case 'dead': this.drawWorld(ctx); this.drawHUD(ctx); this.drawDead(ctx); break;
      case 'clear': this.drawWorld(ctx); this.drawClear(ctx); break;
      default: ctx.fillStyle = '#000'; ctx.fillRect(0, 0, this.W, this.H);
    }
    ctx.restore();

    // вспышка
    if (this.flash > 0) {
      ctx.globalAlpha = clamp(this.flash, 0, 1) * 0.6;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, this.W, this.H);
      ctx.globalAlpha = 1;
    }
    // затемнение переходов
    if (this.fade > 0) {
      ctx.globalAlpha = this.fade;
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, this.W, this.H);
      ctx.globalAlpha = 1;
    }
    // виньетка
    ctx.globalAlpha = 0.35;
    const vg = ctx.createRadialGradient(240, 135, 90, 240, 135, 290);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(0,0,0,1)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, this.W, this.H);
    ctx.globalAlpha = 1;
  },

  drawWorld(ctx) {
    // тряска — плавные затухающие колебания, а не случайный шум каждый кадр
    const sh = this.shake;
    let sx = 0, sy = 0;
    if (sh > 0.9) {
      sx = Math.round(Math.sin(this.t * 62) * sh);
      sy = Math.round(Math.cos(this.t * 47) * sh * 0.55);
    }

    const cx = this.camXi === undefined ? Math.round(this.camX) : this.camXi;
    const cy = this.camYi === undefined ? Math.round(this.camY) : this.camYi;

    BG.draw(ctx, cx, this.t);

    ctx.save();
    ctx.translate(sx, sy);
    LevelRender.draw(ctx, this.level, cx, cy, this.t);

    ctx.save();
    ctx.translate(-cx, -cy);

    // финишный флаг
    const L = this.level;
    const showFlag = !L.cfg.boss || this.bossDown;
    if (showFlag) Art.flag(ctx, L.flagX, GROUND_ROW * TILE - 40, this.t);

    // мягкие тени под персонажами — помогают читать положение
    this.drawShadow(ctx, this.player.cx, this.player.y + this.player.h, 11);
    for (const e of this.enemies) this.drawShadow(ctx, e.cx, e.y + e.h, e.w + 2);
    for (const c of this.cats) this.drawShadow(ctx, c.cx, c.y + c.h, 10);
    if (this.boss) this.drawShadow(ctx, this.boss.cx, this.boss.y + this.boss.h, this.boss.w);

    for (const k of this.pickups) k.draw(ctx);
    for (const c of this.cats) c.draw(ctx);
    for (const e of this.enemies) e.draw(ctx);
    if (this.boss) this.boss.draw(ctx);
    for (const b of this.bullets) b.draw(ctx);
    if (!this.player.dead || this.player.deadT < 3) this.player.draw(ctx);

    // дульная вспышка
    if (this.muzzle) {
      const m = this.muzzle;
      ctx.fillStyle = '#fff3c0';
      const s = m.big ? 7 : 5;
      const mx = Math.round(m.x), my = Math.round(m.y);
      ctx.fillRect(mx - (s >> 1), my - (s >> 1), s, s);
      ctx.fillStyle = '#ffd06a';
      ctx.fillRect(mx + m.dx * 3 - 2, my + m.dy * 3 - 2, 4, 4);
    }

    for (const pt of this.particles) pt.draw(ctx);
    for (const f of this.floats) f.draw(ctx);

    ctx.restore();
    ctx.restore();

    BG.drawWeather(ctx, 1 / 60, cx, this.t);
  },

  drawShadow(ctx, cx, by, w) {
    let gy = -1;
    for (let y = by; y < by + 90; y += 4) {
      if (this.solidPoint(cx, y)) { gy = Math.floor(y / TILE) * TILE; break; }
    }
    if (gy < 0) return;
    const d = clamp(1 - (gy - by) / 90, 0.25, 1);
    ctx.globalAlpha = 0.34 * d;
    ctx.fillStyle = '#000000';
    const hw = Math.round(w * 0.5 * d);
    const rx = Math.round(cx);
    ctx.fillRect(rx - hw, gy + 1, hw * 2, 2);
    ctx.fillRect(rx - hw + 2, gy, hw * 2 - 4, 1);
    ctx.globalAlpha = 1;
  },

  /* ---------- HUD ---------- */
  drawHUD(ctx) {
    const p = this.player;
    // сердечки
    for (let i = 0; i < p.maxHp; i++) Art.heart(ctx, 8 + i * 12, 8, i < p.hp);

    // оружие
    const usingGun = p.gun && p.ammo > 0 && !p.forceMelee;
    const wpn = usingGun ? p.gun : p.melee;
    const bx = 8, by = 22;
    ctx.fillStyle = 'rgba(8,10,16,0.65)';
    ctx.fillRect(bx - 2, by - 1, 92, 16);
    ctx.fillStyle = p.flashPick > 0 ? '#8fe8ff' : 'rgba(120,140,170,0.35)';
    ctx.fillRect(bx - 2, by - 1, 92, 1);
    Art.weaponIcon(ctx, wpn.id, bx, by + 1, 1);
    PixelText.draw(ctx, wpn.name, bx + 20, by + 2, 9, usingGun ? '#ffe08a' : '#c8d8e8', true);
    if (usingGun) {
      const txt = 'x' + p.ammo;
      PixelText.draw(ctx, txt, bx + 88 - PixelText.width(txt, 9, true), by + 2, 9, p.ammo <= 5 ? '#ff6a6a' : '#ffe08a', true);
    } else if (p.gun) {
      PixelText.draw(ctx, '[Q]', bx + 74, by + 2, 8, '#6a7a8a', false);
    }

    // счёт и статистика
    const s1 = 'ОЧКИ ' + this.score;
    PixelText.shadow(ctx, s1, this.W - 10 - PixelText.width(s1, 9, true), 8, 9, '#ffe08a', true);
    const catTxt = 'КОШКИ: ' + this.catCount;
    PixelText.shadow(ctx, catTxt, this.W - 10 - PixelText.width(catTxt, 8, false), 20, 8, '#ffb0c8', false);

    // название района
    const nm = (this.levelIdx + 1) + '. ' + LEVELS[this.levelIdx].name;
    ctx.globalAlpha = 0.55;
    PixelText.center(ctx, nm, this.W / 2, 8, 8, '#c8c0d0', false);
    ctx.globalAlpha = 1;

    // прогресс по уровню
    const prog = clamp(p.x / this.level.flagX, 0, 1);
    ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(160, 19, 160, 4);
    ctx.fillStyle = '#4a5a6a'; ctx.fillRect(161, 20, 158, 2);
    ctx.fillStyle = '#6ae0a0'; ctx.fillRect(161, 20, Math.round(158 * prog), 2);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(161 + Math.round(158 * prog) - 1, 18, 2, 6);

    // полоса босса
    if (this.boss && this.boss.entered) {
      const b = this.boss;
      const w = 300, x = (this.W - w) / 2, y = 240;
      ctx.fillStyle = 'rgba(0,0,0,0.7)'; ctx.fillRect(x - 3, y - 12, w + 6, 22);
      PixelText.center(ctx, b.def.name, this.W / 2, y - 11, 9, '#ff8a8a', true);
      ctx.fillStyle = '#2a1018'; ctx.fillRect(x, y, w, 7);
      const hw = Math.round(w * clamp(b.hp / b.maxHp, 0, 1));
      const grd = ctx.createLinearGradient(x, 0, x + w, 0);
      grd.addColorStop(0, '#ff3a4a'); grd.addColorStop(1, '#ffa03a');
      ctx.fillStyle = grd; ctx.fillRect(x, y, hw, 7);
      ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(x, y, hw, 2);
      ctx.fillStyle = '#5a2a30'; ctx.fillRect(x, y, w, 1);
      for (let i = 1; i < 3; i++) { ctx.fillStyle = '#000'; ctx.fillRect(x + Math.round(w * i / 3), y, 1, 7); }
    }

    // баннер появления босса
    if (this.banner) {
      this.banner.t -= 1 / 60;
      if (this.banner.t <= 0) this.banner = null;
      else {
        const a = clamp(this.banner.t / 0.5, 0, 1);
        ctx.globalAlpha = a;
        ctx.fillStyle = 'rgba(0,0,0,0.75)';
        ctx.fillRect(0, 96, this.W, 46);
        ctx.fillStyle = '#ff3a4a'; ctx.fillRect(0, 96, this.W, 1); ctx.fillRect(0, 141, this.W, 1);
        PixelText.centerShadow(ctx, this.banner.name, this.W / 2, 104, 18, '#ff6a5a', true);
        PixelText.center(ctx, this.banner.sub, this.W / 2, 126, 9, '#d0c0b0', false);
        ctx.globalAlpha = 1;
      }
    }

    // тост
    if (this.toastT > 0) {
      const a = clamp(this.toastT / 0.5, 0, 1);
      ctx.globalAlpha = a;
      const w = PixelText.width(this.toastMsg, 11) + 16;
      ctx.fillStyle = 'rgba(6,8,14,0.8)';
      ctx.fillRect(Math.round((this.W - w) / 2), 223, w, 14);
      ctx.fillStyle = this.toastCol;
      ctx.fillRect(Math.round((this.W - w) / 2), 223, w, 1);
      PixelText.center(ctx, this.toastMsg, this.W / 2, 228, 11, this.toastCol);
      ctx.globalAlpha = 1;
    }

    // стрелка «сюда»
    if (!this.boss && this.player.x > this.level.flagX - 500 && this.player.x < this.level.flagX - 60) {
      const bl = 0.5 + 0.5 * Math.sin(this.t * 5);
      ctx.globalAlpha = bl;
      PixelText.center(ctx, 'ВЫХОД >>>', 440, 130, 9, '#6ae0a0', true);
      ctx.globalAlpha = 1;
    }
  },

  /* ---------- экраны ---------- */
  drawSplash(ctx) {
    ctx.fillStyle = '#07060b'; ctx.fillRect(0, 0, this.W, this.H);
    // силуэт города
    for (let i = 0; i < 16; i++) {
      const bh = 40 + ((i * 37) % 70);
      ctx.fillStyle = '#101018';
      ctx.fillRect(i * 31 - 6, this.H - bh, 24 + (i % 3) * 5, bh);
    }
    const g = ctx.createLinearGradient(0, 60, 0, 220);
    g.addColorStop(0, 'rgba(255,120,60,0)');
    g.addColorStop(1, 'rgba(255,120,60,0.18)');
    ctx.fillStyle = g; ctx.fillRect(0, 60, this.W, 160);

    PixelText.centerShadow(ctx, 'ПОБЕГ ИЗ', this.W / 2, 62, 24, '#ffd08a', true, '#40160c');
    PixelText.centerShadow(ctx, 'ИВАНОВО', this.W / 2, 88, 36, '#ff5a3a', true, '#40160c');
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = '#ff8a5a';
    ctx.fillRect(120, 132, 240, 1);
    ctx.globalAlpha = 1;

    ctx.save();
    ctx.translate(this.W / 2 - 21, 150);
    ctx.scale(3, 3);
    Art.rina(ctx, 0, 0, { face: 1, state: 'idle', t: this.t, weapon: 'ak' });
    ctx.restore();

    if (Math.floor(this.t * 2) % 2 === 0) {
      PixelText.center(ctx, 'НАЖМИ X, ПРОБЕЛ ИЛИ КЛИКНИ МЫШЬЮ', this.W / 2, 234, 11, '#e8e0d0');
    }
    PixelText.center(ctx, 'С ЛЮБОВЬЮ ДЛЯ РИНЫ', this.W / 2, 252, 8, '#6a6a80');
  },

  drawMenu(ctx) {
    ctx.fillStyle = '#08070d'; ctx.fillRect(0, 0, this.W, this.H);
    for (let i = 0; i < 16; i++) {
      const bh = 40 + ((i * 53) % 80);
      ctx.fillStyle = '#0e0e16';
      ctx.fillRect(i * 31 - 6, this.H - bh, 24 + (i % 3) * 5, bh);
      for (let k = 0; k < 5; k++) {
        if ((i * 7 + k * 3) % 9 === 0) {
          ctx.fillStyle = 'rgba(255,200,120,0.35)';
          ctx.fillRect(i * 31 + 4, this.H - bh + 6 + k * 12, 4, 6);
        }
      }
    }
    ctx.globalAlpha = 0.25;
    ctx.fillStyle = '#2a1a20'; ctx.fillRect(0, 0, this.W, this.H);
    ctx.globalAlpha = 1;

    PixelText.centerShadow(ctx, 'ПОБЕГ ИЗ ИВАНОВО', this.W / 2, 26, 22, '#ff6a4a', true, '#3a1208');

    const items = this.menuMode === 'main' ? this.mainItems() : this.levelItems();
    const startY = this.menuMode === 'main' ? 96 : 72;
    const step = this.menuMode === 'main' ? 22 : 16;
    items.forEach((it, i) => {
      const sel = i === this.menuSel;
      const y = startY + i * step;
      if (sel) {
        ctx.fillStyle = 'rgba(255,140,80,0.16)';
        ctx.fillRect(70, y - 3, 340, step - 2);
        ctx.fillStyle = '#ff8a4a';
        ctx.fillRect(70, y - 3, 2, step - 2);
        PixelText.draw(ctx, '>', 84, y, 11, '#ffb06a', true);
      }
      PixelText.draw(ctx, it.label, 100, y, this.menuMode === 'main' ? 12 : 10, sel ? '#ffe0b0' : '#8a8298', true);
    });

    if (this.menuMode === 'main') {
      PixelText.center(ctx, 'РЕКОРД: ' + this.save.best + '     СПАСЕНО КОШЕК: ' + this.save.cats, this.W / 2, 208, 9, '#7a7a90');
      PixelText.center(ctx, 'A/D - ИДТИ   ПРОБЕЛ - ПРЫЖОК   X ИЛИ ЛКМ - АТАКА', this.W / 2, 230, 8, '#6a6a84');
      PixelText.center(ctx, 'Q - СМЕНИТЬ ОРУЖИЕ   M - ЗВУК   ESC - ПАУЗА', this.W / 2, 244, 8, '#6a6a84');
      if (this.save.finished) {
        ctx.globalAlpha = 0.6 + Math.sin(this.t * 3) * 0.3;
        PixelText.center(ctx, '* ИГРА ПРОЙДЕНА *', this.W / 2, 190, 9, '#ffd06a', true);
        ctx.globalAlpha = 1;
      }
    } else {
      PixelText.center(ctx, 'ESC — назад', this.W / 2, 244, 8, '#5a5a70');
    }
  },

  drawLevelIntro(ctx) {
    const a = clamp(Math.min(this.stateT * 3, (2.4 - this.stateT) * 3), 0, 1);
    ctx.globalAlpha = 0.82 * a;
    ctx.fillStyle = '#05060a'; ctx.fillRect(0, 0, this.W, this.H);
    ctx.globalAlpha = a;
    const L = LEVELS[this.levelIdx];
    ctx.fillStyle = '#ff6a4a'; ctx.fillRect(90, 106, 300, 1); ctx.fillRect(90, 158, 300, 1);
    PixelText.center(ctx, 'РАЙОН ' + (this.levelIdx + 1) + ' / 10', this.W / 2, 88, 9, '#8fe8ff', true);
    PixelText.centerShadow(ctx, L.name, this.W / 2, 116, 18, '#ffe0b0', true);
    PixelText.center(ctx, L.sub, this.W / 2, 140, 9, '#a09aa8');
    if (L.boss) {
      ctx.globalAlpha = a * (0.5 + Math.sin(this.t * 6) * 0.4);
      PixelText.center(ctx, '!! ВПЕРЕДИ БОСС !!', this.W / 2, 170, 10, '#ff5a5a', true);
    }
    ctx.globalAlpha = 1;
  },

  drawDead(ctx) {
    ctx.globalAlpha = 0.72;
    ctx.fillStyle = '#12060a'; ctx.fillRect(0, 0, this.W, this.H);
    ctx.globalAlpha = 1;
    PixelText.centerShadow(ctx, 'РИНА ПАЛА', this.W / 2, 100, 24, '#ff4a4a', true);
    PixelText.center(ctx, 'НО ЭТО ЖЕ ИГРА - ПОПРОБУЕМ ЕЩЁ РАЗ', this.W / 2, 134, 9, '#c0a8a8');
    if (Math.floor(this.t * 2) % 2 === 0)
      PixelText.center(ctx, 'X ИЛИ ЛКМ - НАЧАТЬ РАЙОН ЗАНОВО', this.W / 2, 164, 11, '#ffe0b0');
    PixelText.center(ctx, 'ESC - В МЕНЮ', this.W / 2, 184, 8, '#7a6a70');
  },

  drawClear(ctx) {
    ctx.globalAlpha = 0.8;
    ctx.fillStyle = '#060a10'; ctx.fillRect(0, 0, this.W, this.H);
    ctx.globalAlpha = 1;
    const last = this.levelIdx >= 9;
    PixelText.centerShadow(ctx, last ? 'ИВАНОВО ПОЗАДИ!' : 'РАЙОН ПРОЙДЕН!', this.W / 2, 48, 22, '#6ae0a0', true);
    PixelText.center(ctx, LEVELS[this.levelIdx].name, this.W / 2, 76, 10, '#a0d8c0');

    const rows = [
      ['УБИТО ВРАГОВ', this.kills],
      ['СПАСЕНО КОШЕК', this.catCount],
      ['ВРЕМЯ', Math.floor(this.levelTime / 60) + ':' + String(Math.floor(this.levelTime % 60)).padStart(2, '0')],
      ['ОЧКИ ЗА РАЙОН', this.score],
      ['ВСЕГО', this.totalScore]
    ];
    rows.forEach((r, i) => {
      const y = 104 + i * 18;
      PixelText.draw(ctx, r[0], 130, y, 10, '#8a94a8', false);
      const v = String(r[1]);
      PixelText.draw(ctx, v, 350 - PixelText.width(v, 10, true), y, 10, i === 4 ? '#ffe08a' : '#e0e4ec', true);
    });
    if (this.catCount > 0) {
      for (let i = 0; i < Math.min(this.catCount, 6); i++)
        Art.cat(ctx, 150 + i * 22, 200, { face: 1, t: this.t + i, variant: i % 4 });
    }
    if (Math.floor(this.t * 2) % 2 === 0)
      PixelText.center(ctx, last ? 'X — финал' : 'X — дальше', this.W / 2, 236, 11, '#ffe0b0', true);
  },

  drawPause(ctx) {
    ctx.globalAlpha = 0.78;
    ctx.fillStyle = '#05070c'; ctx.fillRect(0, 0, this.W, this.H);
    ctx.globalAlpha = 1;
    PixelText.center(ctx, 'ПАУЗА', this.W / 2, 70, 22, '#e8e0d0', true);
    ['ПРОДОЛЖИТЬ', 'НАЧАТЬ РАЙОН ЗАНОВО', 'ВЫЙТИ В МЕНЮ'].forEach((s, i) => {
      const sel = i === this.pauseSel;
      const y = 120 + i * 22;
      if (sel) { ctx.fillStyle = 'rgba(255,140,80,0.16)'; ctx.fillRect(110, y - 3, 260, 18); }
      PixelText.center(ctx, s, this.W / 2, y, 11, sel ? '#ffe0b0' : '#8a8298', true);
    });
    PixelText.center(ctx, 'M — звук вкл/выкл', this.W / 2, 210, 8, '#5a5a70');
  }
};

addEventListener('load', () => Game.init());
