'use strict';
/* ==========================================================
   Боссы: мини-боссы (3, 6, 9 уровни) и финальный «Хранитель Семени»
   ========================================================== */

const BOSS_DEF = {
  titan: {
    name: 'ГОПНИК-ТИТАН', sub: 'смотрящий за районом',
    w: 26, h: 40, hp: 44, art: 'titan', speed: 46, score: 3000,
    col: '#3a4a7a'
  },
  bugor: {
    name: 'ОРК-БУГОР', sub: 'бригадир свалки',
    w: 32, h: 44, hp: 70, art: 'bugor', speed: 40, score: 5000,
    col: '#4e7a3c'
  },
  brigadir: {
    name: 'МУТАНТ-БРИГАДИР', sub: 'то, что осталось от начальника цеха',
    w: 30, h: 44, hp: 95, art: 'brigadir', speed: 54, score: 8000,
    col: '#7a5a8a'
  },
  keeper: {
    name: 'ХРАНИТЕЛЬ СЕМЕНИ', sub: 'источник заразы',
    w: 56, h: 60, hp: 190, art: 'keeper', speed: 34, score: 25000,
    col: '#d8d4c4', final: true
  }
};

class Boss {
  constructor(type, x, y) {
    const d = BOSS_DEF[type];
    this.type = type; this.def = d;
    this.w = d.w; this.h = d.h;
    this.x = x; this.y = y - d.h;
    this.vx = 0; this.vy = 0;
    this.hp = this.maxHp = d.hp;
    this.face = -1; this.t = 0;
    this.dead = false; this.dying = 0;
    this.hurtT = 0; this.onGround = false;
    this.state = 'intro'; this.timer = 1.6;
    this.phase = 1; this.atkCount = 0;
    this.entered = false;
    this.gravMul = 1;
    this.minions = 0;
  }
  get cx() { return this.x + this.w / 2; }
  get cy() { return this.y + this.h / 2; }

  damage(d, dir) {
    if (this.dead || this.state === 'intro' || this.state === 'dying') return;
    this.hp -= d;
    this.hurtT = 0.12;
    Audio8.sfx.bossHit();
    const nph = this.hp / this.maxHp;
    const want = nph > 0.66 ? 1 : (nph > 0.33 ? 2 : 3);
    if (want > this.phase) {
      this.phase = want;
      this.state = 'rage'; this.timer = 1.1;
      Audio8.sfx.roar();
      Game.shake = 8;
      Game.toast('ФАЗА ' + this.phase + '!', '#ff6a6a');
    }
    if (this.hp <= 0) this.kill();
  }

  kill() {
    this.hp = 0; this.dying = 2.4; this.state = 'dying';
    Audio8.sfx.roar();
    Audio8.fadeOutStop(600);
    Game.shake = 10;
    Game.score += this.def.score;
  }

  update(dt) {
    this.t += dt;
    if (this.hurtT > 0) this.hurtT -= dt;

    if (this.state === 'dying') {
      this.dying -= dt;
      this.vx = approach(this.vx, 0, 200 * dt);
      moveAndCollide(this, dt);
      if (Math.random() < 0.5) {
        Game.particles.push(new Particle(this.x + rnd(0, this.w), this.y + rnd(0, this.h),
          rnd(-50, 50), rnd(-130, -30), pick(['#ffd06a', '#ff8a3a', '#ffffff']), 0.8, 3));
      }
      if (Math.floor(this.dying * 4) !== Math.floor((this.dying + dt) * 4)) { Audio8.sfx.explode(); Game.shake = 6; }
      if (this.dying <= 0) {
        this.dead = true;
        Game.onBossDefeated();
      }
      return;
    }

    const p = Game.player;
    const dx = p.cx - this.cx;
    this.timer -= dt;

    if (this.state === 'intro') {
      this.vx = 0;
      if (this.timer <= 0) { this.state = 'idle'; this.timer = 0.7; this.entered = true; }
      moveAndCollide(this, dt);
      return;
    }
    if (this.state === 'rage') {
      this.vx = approach(this.vx, 0, 400 * dt);
      if (this.timer <= 0) { this.state = 'idle'; this.timer = 0.35; }
      moveAndCollide(this, dt);
      return;
    }

    this.face = sign(dx) || this.face;
    this[this.type](dt, dx, p);
    moveAndCollide(this, dt);

    // контактный урон
    if (!p.dead && aabb(this, p) && this.state !== 'intro') {
      p.hurt(this.def.final ? 2 : 1);
      p.vx = sign(p.cx - this.cx) * 170;
      p.vy = -170;
    }
  }

  nextAttack(list) {
    this.atkCount++;
    this.state = list[this.atkCount % list.length];
    this.timer = 0;
    this.sub = 0;
  }

  /* ---------- ГОПНИК-ТИТАН ---------- */
  titan(dt, dx, p) {
    const spd = this.def.speed * (1 + (this.phase - 1) * 0.35);
    switch (this.state) {
      case 'idle':
        this.vx = approach(this.vx, sign(dx) * spd * 0.6, 300 * dt);
        if (this.timer <= 0) this.nextAttack(['charge', 'bottles', 'slam', 'bottles']);
        break;
      case 'charge':
        if (this.timer > -0.5) { this.vx = approach(this.vx, 0, 600 * dt); break; }
        this.vx = approach(this.vx, this.face * spd * 3.4, 900 * dt);
        if (Math.random() < 0.4) Game.spawnDust(this.cx, this.y + this.h, 1);
        if (this.timer < -2.1 || this.hitWall) {
          if (this.hitWall) { Game.shake = 6; Audio8.sfx.explode(); }
          this.state = 'idle'; this.timer = 0.8 - this.phase * 0.15;
        }
        break;
      case 'bottles':
        this.vx = approach(this.vx, 0, 500 * dt);
        if (this.timer <= 0) {
          this.sub = (this.sub || 0) + 1;
          const a = -1.35 + rnd(-0.15, 0.15);
          const v = 210 + rnd(0, 60);
          Game.bullets.push(new Bullet(this.cx + this.face * 12, this.y + 8,
            Math.cos(a) * v * this.face * -1 * -1, Math.sin(a) * v,
            { dmg: 1, type: 'bottle', owner: 'enemy', life: 4 }));
          Audio8.sfx.swing();
          this.timer = 0.34;
          if (this.sub >= 2 + this.phase) { this.state = 'idle'; this.timer = 0.9; }
        }
        break;
      case 'slam':
        if (this.onGround && this.timer <= 0 && !this.jumped) {
          this.vy = -330; this.vx = sign(dx) * 90; this.jumped = true;
        } else if (this.jumped && this.onGround) {
          this.jumped = false;
          Game.shake = 7; Audio8.sfx.explode();
          Game.shockwave(this.cx, this.y + this.h);
          this.state = 'idle'; this.timer = 0.8;
        }
        break;
    }
  }

  /* ---------- ОРК-БУГОР ---------- */
  bugor(dt, dx, p) {
    const spd = this.def.speed * (1 + (this.phase - 1) * 0.3);
    switch (this.state) {
      case 'idle':
        this.vx = approach(this.vx, sign(dx) * spd * 0.7, 260 * dt);
        if (this.timer <= 0) this.nextAttack(['rocks', 'charge', 'summon', 'rocks', 'charge']);
        break;
      case 'charge':
        if (this.timer > -0.6) { this.vx = approach(this.vx, -this.face * 30, 400 * dt); break; }
        this.vx = approach(this.vx, this.face * spd * 3.2, 800 * dt);
        if (this.timer < -2.4 || this.hitWall) {
          if (this.hitWall) { Game.shake = 7; Audio8.sfx.explode(); Game.shockwave(this.cx, this.y + this.h); }
          this.state = 'idle'; this.timer = 0.7;
        }
        break;
      case 'rocks':
        this.vx = approach(this.vx, 0, 500 * dt);
        if (this.timer <= 0) {
          this.sub = (this.sub || 0) + 1;
          for (let i = -1; i <= 1; i++) {
            Game.bullets.push(new Bullet(this.cx + this.face * 14, this.y + 10,
              this.face * (150 + Math.abs(i) * 40), -140 + i * 60,
              { dmg: 1, type: 'bottle', owner: 'enemy', life: 4 }));
          }
          Audio8.sfx.swing();
          this.timer = 0.7;
          if (this.sub >= 1 + this.phase) { this.state = 'idle'; this.timer = 1.0; }
        }
        break;
      case 'summon':
        this.vx = 0;
        if (this.timer <= 0) {
          Audio8.sfx.roar();
          for (let i = 0; i < 1 + this.phase; i++) {
            const ex = clamp(this.cx + rnd(-70, 70), 20, Game.level.pxWidth - 20);
            const e = new Enemy(ex, this.y + this.h, chance(0.5) ? 'gopnik' : 'zombie');
            e.active = true;
            Game.enemies.push(e);
            Game.spawnSpark(ex, this.y + this.h - 10, '#8aff6a', 8);
          }
          this.state = 'idle'; this.timer = 1.1;
        }
        break;
    }
  }

  /* ---------- МУТАНТ-БРИГАДИР ---------- */
  brigadir(dt, dx, p) {
    const spd = this.def.speed * (1 + (this.phase - 1) * 0.3);
    switch (this.state) {
      case 'idle':
        this.vx = approach(this.vx, sign(dx) * spd * 0.8, 300 * dt);
        if (this.timer <= 0) this.nextAttack(['spray', 'dash', 'summon', 'fan', 'dash']);
        break;
      case 'spray':
        this.vx = approach(this.vx, 0, 500 * dt);
        if (this.timer <= 0) {
          this.sub = (this.sub || 0) + 1;
          const ang = Math.atan2(p.cy - (this.y + 14), p.cx - this.cx) + rnd(-0.14, 0.14);
          Game.bullets.push(new Bullet(this.cx + this.face * 14, this.y + 14,
            Math.cos(ang) * 230, Math.sin(ang) * 230,
            { dmg: 1, type: 'enemy', owner: 'enemy', life: 3 }));
          Audio8.sfx.rifle();
          this.timer = 0.13;
          if (this.sub >= 5 + this.phase * 3) { this.state = 'idle'; this.timer = 0.9; }
        }
        break;
      case 'fan':
        this.vx = 0;
        if (this.timer <= 0) {
          Audio8.sfx.laser();
          for (let i = 0; i < 9; i++) {
            const a = (i / 8) * Math.PI - Math.PI / 2 + (this.face < 0 ? Math.PI / 2 : -Math.PI / 2) * 0;
            const ang = this.face > 0 ? -Math.PI / 2 + (i / 8) * Math.PI : Math.PI / 2 + (i / 8) * Math.PI;
            Game.bullets.push(new Bullet(this.cx, this.y + 16, Math.cos(ang) * 190, Math.sin(ang) * 190,
              { dmg: 1, type: 'enemy', owner: 'enemy', life: 3 }));
          }
          this.state = 'idle'; this.timer = 1.0;
        }
        break;
      case 'dash':
        if (this.timer > -0.35) { this.vx = approach(this.vx, 0, 700 * dt); break; }
        this.vx = approach(this.vx, this.face * spd * 4, 1200 * dt);
        Game.particles.push(new Particle(this.cx, this.cy + rnd(-14, 14), rnd(-20, 20), rnd(-20, 20), '#b48ade', 0.35, 3, 0));
        if (this.timer < -1.5 || this.hitWall) { this.state = 'idle'; this.timer = 0.6; }
        break;
      case 'summon':
        this.vx = 0;
        if (this.timer <= 0) {
          Audio8.sfx.roar();
          for (let i = 0; i < 2 + this.phase; i++) {
            const ex = clamp(this.cx + rnd(-90, 90), 20, Game.level.pxWidth - 20);
            const e = new Enemy(ex, this.y + this.h, 'zombie');
            e.active = true; Game.enemies.push(e);
            Game.spawnSpark(ex, this.y + this.h - 10, '#b48ade', 8);
          }
          this.state = 'idle'; this.timer = 1.0;
        }
        break;
    }
  }

  /* ---------- ХРАНИТЕЛЬ СЕМЕНИ ---------- */
  keeper(dt, dx, p) {
    const spd = this.def.speed * (1 + (this.phase - 1) * 0.28);
    switch (this.state) {
      case 'idle':
        this.vx = approach(this.vx, sign(dx) * spd * 0.7, 220 * dt);
        if (this.timer <= 0) this.nextAttack(['spray', 'rain', 'slam', 'spray', 'spores', 'rain']);
        break;

      case 'spray': // веер белых семян
        this.vx = approach(this.vx, 0, 400 * dt);
        if (this.timer <= 0) {
          this.sub = (this.sub || 0) + 1;
          const base = Math.atan2(p.cy - (this.y + 20), p.cx - this.cx);
          const n = 3 + this.phase;
          for (let i = 0; i < n; i++) {
            const ang = base + (i - (n - 1) / 2) * 0.22;
            const v = 190 + rnd(0, 50);
            Game.bullets.push(new Bullet(this.cx + this.face * 16, this.y + 20,
              Math.cos(ang) * v, Math.sin(ang) * v - 40,
              { dmg: 1, type: 'seed', owner: 'enemy', life: 4 }));
          }
          Audio8.sfx.splat();
          this.timer = 0.55 - this.phase * 0.08;
          if (this.sub >= 2 + this.phase) { this.state = 'idle'; this.timer = 1.0; }
        }
        break;

      case 'rain': // дождь семян сверху
        this.vx = approach(this.vx, 0, 300 * dt);
        if (this.timer <= 0) {
          this.sub = (this.sub || 0) + 1;
          const x = Game.camX + rnd(20, 440);
          Game.bullets.push(new Bullet(x, Game.camY - 10, rnd(-25, 25), 90,
            { dmg: 1, type: 'seed', owner: 'enemy', life: 6 }));
          Audio8.sfx.type();
          this.timer = 0.14;
          if (this.sub >= 12 + this.phase * 6) { this.state = 'idle'; this.timer = 0.8; }
        }
        break;

      case 'slam': // прыжок с ударной волной
        if (this.onGround && this.timer <= 0 && !this.jumped) {
          this.vy = -350; this.vx = sign(dx) * 110; this.jumped = true;
          Audio8.sfx.roar();
        } else if (this.jumped && this.onGround) {
          this.jumped = false;
          Game.shake = 9; Audio8.sfx.explode();
          Game.shockwave(this.cx, this.y + this.h, '#f2f4ee');
          for (let i = -3; i <= 3; i++) {
            if (!i) continue;
            Game.bullets.push(new Bullet(this.cx, this.y + this.h - 6, i * 70, -180 - Math.abs(i) * 12,
              { dmg: 1, type: 'seed', owner: 'enemy', life: 4 }));
          }
          this.state = 'idle'; this.timer = 0.9;
        }
        break;

      case 'spores': // призыв спор-миньонов
        this.vx = 0;
        if (this.timer <= 0) {
          Audio8.sfx.roar();
          for (let i = 0; i < 2 + this.phase; i++) {
            const ex = clamp(this.cx + rnd(-110, 110), 20, Game.level.pxWidth - 20);
            const e = new Enemy(ex, this.y + this.h, 'zombie');
            e.active = true; Game.enemies.push(e);
            Game.spawnSpark(ex, this.y + this.h - 10, '#f2f4ee', 10);
          }
          this.state = 'idle'; this.timer = 1.0;
        }
        break;
    }
  }

  /* ================= ОТРИСОВКА ================= */
  draw(ctx) {
    const flash = this.hurtT > 0 ? 0.8 : 0;
    if (this.state === 'dying') ctx.globalAlpha = 0.4 + Math.abs(Math.sin(this.t * 22)) * 0.6;
    const self = this;
    const paint = g => {
      g.save();
      if (self.face < 0) { g.translate(self.w, 0); g.scale(-1, 1); }
      BossArt[self.def.art](g, self.w, self.h, self.t, self.state, self.phase);
      g.restore();
    };
    if (flash) Art.flashDraw(ctx, this.x, this.y, paint, flash, '#ffffff');
    else {
      ctx.save();
      ctx.translate(Math.round(this.x), Math.round(this.y));
      paint(ctx);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }
}

/* ================= Пиксель-арт боссов ================= */
const BossArt = {
  titan(ctx, w, h, t, state, phase) {
    const P = (x, y, ww, hh, c) => { ctx.fillStyle = c; ctx.fillRect(x, y, ww, hh); };
    const f = Math.floor(t * 7) % 4;
    const oy = (f === 1 || f === 3) ? 0 : 1;
    const TRK = '#232c52', STR = '#eef2f8', TRKD = '#161c34';
    // ноги
    P(4, 26 + oy, 8, 13, TRK); P(14, 26 + oy, 8, 13, TRK);
    P(4, 26 + oy, 2, 13, STR); P(20, 26 + oy, 2, 13, STR);
    P(3, 38 + oy, 10, 2, '#0c0c12'); P(14, 38 + oy, 10, 2, '#0c0c12');
    // торс
    P(2, 12 + oy, 22, 15, TRK);
    P(2, 12 + oy, 22, 2, '#34406e');
    P(2, 16 + oy, 22, 2, STR); P(2, 20 + oy, 22, 2, STR);
    P(2, 25 + oy, 22, 2, TRKD);
    // руки
    P(0, 13 + oy, 3, 12, TRK); P(23, 13 + oy, 3, 12, TRK);
    P(0, 24 + oy, 3, 4, PAL.skinS); P(23, 24 + oy, 3, 4, PAL.skinS);
    // голова
    P(7, 2 + oy, 12, 11, PAL.skin);
    P(7, 10 + oy, 12, 3, PAL.skinD);
    P(9, 5 + oy, 3, 2, '#2a2028'); P(14, 5 + oy, 3, 2, '#2a2028');
    P(9, 6 + oy, 3, 1, '#7a1a1a'); P(14, 6 + oy, 3, 1, '#7a1a1a');
    P(10, 10 + oy, 6, 2, '#6a2a2a');
    P(10, 11 + oy, 6, 1, '#f0eee4'); // зубы
    // кепка
    P(6, 0 + oy, 14, 4, '#101018');
    P(6, 4 + oy, 16, 2, '#1c1c26');
    P(19, 4 + oy, 5, 2, '#0a0a10');
    // семки в руке
    if (state === 'bottles') { P(24, 20 + oy, 4, 7, '#4a8a5a'); P(25, 18 + oy, 2, 3, '#8ad0a0'); }
    // цепь
    P(9, 13 + oy, 8, 1, '#d8c46a');
    P(12, 14 + oy, 2, 2, '#f0dc88');
  },

  bugor(ctx, w, h, t, state, phase) {
    const P = (x, y, ww, hh, c) => { ctx.fillStyle = c; ctx.fillRect(x, y, ww, hh); };
    const f = Math.floor(t * 6) % 4;
    const oy = (f === 1 || f === 3) ? 0 : 1;
    const G = '#4e7a3c', GD = '#33512a', GL = '#6ea052';
    P(5, 30 + oy, 9, 14, '#3b2a1c'); P(18, 30 + oy, 9, 14, '#3b2a1c');
    P(4, 42 + oy, 11, 2, '#1c140d'); P(17, 42 + oy, 11, 2, '#1c140d');
    // торс
    P(3, 12 + oy, 26, 19, G);
    P(3, 12 + oy, 26, 3, GL);
    P(3, 28 + oy, 26, 3, GD);
    P(8, 17 + oy, 16, 9, '#5a3f28');
    P(8, 17 + oy, 16, 2, '#7d5a3a');
    P(13, 19 + oy, 6, 5, '#8a6a3a'); // бляха
    P(15, 20 + oy, 2, 3, '#2a2010');
    // руки-кувалды
    P(0, 13 + oy, 5, 14, G); P(27, 13 + oy, 5, 14, G);
    P(0, 25 + oy, 6, 6, GD); P(26, 25 + oy, 6, 6, GD);
    // голова
    P(8, 1 + oy, 16, 12, G);
    P(8, 10 + oy, 16, 3, GD);
    P(10, 4 + oy, 4, 3, '#f2e04a'); P(18, 4 + oy, 4, 3, '#f2e04a');
    P(11, 4 + oy, 2, 3, '#1a1a10'); P(19, 4 + oy, 2, 3, '#1a1a10');
    P(9, 3 + oy, 5, 1, GD); P(18, 3 + oy, 5, 1, GD);
    P(11, 10 + oy, 3, 4, '#f2f0e0'); P(18, 10 + oy, 3, 4, '#f2f0e0');
    P(6, 4 + oy, 2, 5, GL); P(24, 4 + oy, 2, 5, GL);
    // шлем/каска
    P(7, 0 + oy, 18, 3, '#c8a22a');
    P(7, 3 + oy, 20, 1, '#8a6e18');
    if (state === 'charge') { P(-4, 18 + oy, 6, 4, '#8a6a3a'); }
  },

  brigadir(ctx, w, h, t, state, phase) {
    const P = (x, y, ww, hh, c) => { ctx.fillStyle = c; ctx.fillRect(x, y, ww, hh); };
    const f = Math.floor(t * 8) % 4;
    const oy = (f === 1 || f === 3) ? 0 : 1;
    const M = '#8a6aa0', MD = '#5e4470', ML = '#a888c0';
    const pulse = Math.abs(Math.sin(t * 3));
    P(5, 30 + oy, 8, 14, '#2a2a38'); P(17, 30 + oy, 8, 14, '#2a2a38');
    P(4, 42 + oy, 10, 2, '#12121a'); P(16, 42 + oy, 10, 2, '#12121a');
    // торс — рваная спецовка
    P(3, 12 + oy, 24, 19, '#3a4a3a');
    P(3, 12 + oy, 24, 2, '#4c5e4c');
    P(9, 18 + oy, 10, 8, M);
    P(11, 20 + oy, 6, 4, ML);
    ctx.globalAlpha = 0.3 + pulse * 0.4;
    P(12, 21 + oy, 4, 2, '#f0d8ff');
    ctx.globalAlpha = 1;
    P(3, 29 + oy, 24, 2, '#26301f');
    // левая рука обычная
    P(0, 14 + oy, 4, 12, '#3a4a3a');
    P(0, 25 + oy, 4, 4, MD);
    // правая — пушка-мутант
    P(26, 13 + oy, 6, 10, M);
    P(28, 15 + oy, 8, 6, MD);
    P(34, 16 + oy, 4, 4, '#2a2030');
    if (state === 'spray' || state === 'fan') { P(37, 17 + oy, 3, 2, '#ffd08a'); }
    // голова
    P(9, 1 + oy, 13, 12, M);
    P(9, 10 + oy, 13, 3, MD);
    P(11, 4 + oy, 4, 3, '#e8ff6a'); P(17, 4 + oy, 3, 3, '#e8ff6a');
    P(12, 4 + oy, 2, 3, '#20200e'); P(18, 4 + oy, 1, 3, '#20200e');
    P(11, 9 + oy, 9, 3, '#20101c');
    for (let i = 0; i < 4; i++) P(12 + i * 2, 9 + oy, 1, 3, '#f0f0e0');
    // наросты
    P(7, 2 + oy, 2, 4, ML); P(22, 3 + oy, 2, 3, ML);
    P(14, -2 + oy, 3, 3, ML);
  },

  keeper(ctx, w, h, t, state, phase) {
    const P = (x, y, ww, hh, c) => { ctx.fillStyle = c; ctx.fillRect(x, y, ww, hh); };
    const br = Math.round(Math.sin(t * 2) * 1.5);
    const oy = br;
    const B = '#ded9c8', BD = '#aca797', BL = '#f6f3e9', BS = '#8b8778';
    const V = '#7f8c69', DARK = '#23261d';

    /* корни-ноги */
    for (let i = 0; i < 5; i++) {
      const lx = 5 + i * 11;
      const sw = Math.round(Math.sin(t * 3 + i * 1.3) * 1.5);
      P(lx + sw, 45, 6, 15, BD);
      P(lx + sw, 45, 2, 15, B);
      P(lx + sw - 2, 58, 10, 2, BS);
      P(lx + sw - 2, 59, 10, 1, DARK);
    }

    /* туловище-мешок со скруглением */
    const rows = [
      [12, 4], [10, 2], [8, 1], [6, 0], [4, 0], [4, 0], [4, 0], [4, 0],
      [4, 0], [4, 0], [4, 0], [5, 0], [6, 1], [8, 2], [11, 4]
    ];
    for (let r = 0; r < rows.length; r++) {
      const inset = rows[r][0];
      const yy = 14 + oy + r * 2.4;
      P(2 + inset, Math.round(yy), 52 - inset * 2, 3, B);
    }
    P(6, 14 + oy, 44, 3, BL);
    P(4, 17 + oy, 48, 2, BL);
    P(6, 46 + oy, 44, 3, BD);
    P(2, 24 + oy, 3, 16, BD);
    P(51, 24 + oy, 3, 16, BD);

    /* набухшие вены */
    ctx.fillStyle = V;
    for (let i = 0; i < 5; i++) {
      const vx = 12 + i * 8, vy = 24 + oy + (i % 2) * 8;
      ctx.fillRect(vx, vy, 1, 9);
      ctx.fillRect(vx + 1, vy + 3, 1, 1);
      ctx.fillRect(vx - 1, vy + 6, 1, 1);
      ctx.fillRect(vx + 1, vy + 9, 2, 1);
    }

    /* пульсирующие семенные мешки */
    for (let i = 0; i < 4; i++) {
      const px = 7 + i * 12, py = 9 + oy + (i % 2) * 3;
      const pl = 0.5 + 0.5 * Math.sin(t * 3.4 + i * 1.7);
      P(px + 1, py, 7, 2, BD);
      P(px, py + 2, 9, 8, BD);
      P(px + 1, py + 3, 7, 6, BL);
      ctx.globalAlpha = 0.3 + pl * 0.55;
      P(px + 2, py + 4, 5, 4, '#ffffff');
      ctx.globalAlpha = 1;
      P(px + 3, py + 10, 3, 2, BS);
    }

    /* руки-щупальца */
    const armY = 26 + oy + Math.round(Math.sin(t * 2.2) * 2);
    P(-3, armY, 9, 8, B);
    P(-3, armY, 9, 2, BL);
    P(-9, armY + 1, 7, 7, BD);
    P(-12, armY + 3, 4, 4, BS);
    P(50, armY, 13, 8, B);
    P(50, armY, 13, 2, BL);
    P(61, armY + 1, 8, 8, BD);
    P(67, armY + 3, 5, 5, BS);
    if (state === 'spray') { ctx.globalAlpha = 0.7; P(70, armY + 2, 6, 6, '#ffffff'); ctx.globalAlpha = 1; }

    /* голова, вросшая в тело */
    P(18, 1 + oy, 20, 2, BD);
    P(16, 3 + oy, 24, 15, B);
    P(17, 2 + oy, 22, 2, BL);
    P(16, 16 + oy, 24, 3, BD);
    P(15, 6 + oy, 1, 9, BD);
    P(40, 6 + oy, 1, 9, BD);

    /* глаза */
    const blink = (Math.sin(t * 1.15) > 0.955) ? 1 : 0;
    const eyeCol = phase >= 3 ? '#ff4a3a' : (phase === 2 ? '#ffb03a' : '#b8ff6a');
    if (!blink) {
      P(20, 6 + oy, 6, 6, DARK);
      P(31, 6 + oy, 6, 6, DARK);
      P(21, 7 + oy, 4, 4, eyeCol);
      P(32, 7 + oy, 4, 4, eyeCol);
      P(22, 8 + oy, 1, 1, '#ffffff'); P(33, 8 + oy, 1, 1, '#ffffff');
      ctx.globalAlpha = 0.25 + 0.15 * Math.sin(t * 6);
      P(19, 5 + oy, 8, 8, eyeCol); P(30, 5 + oy, 8, 8, eyeCol);
      ctx.globalAlpha = 1;
    } else {
      P(20, 9 + oy, 6, 1, DARK); P(31, 9 + oy, 6, 1, DARK);
    }
    /* надбровные складки */
    P(19, 5 + oy, 7, 1, BS); P(30, 5 + oy, 7, 1, BS);

    /* пасть-сопло */
    P(22, 13 + oy, 12, 5, DARK);
    P(23, 14 + oy, 10, 2, '#4b4f3f');
    for (let i = 0; i < 5; i++) P(23 + i * 2, 13 + oy, 1, 2, BL);
    if (state === 'spray' || state === 'rain') {
      P(24, 11 + oy, 9, 3, '#ffffff');
      ctx.globalAlpha = 0.45; P(20, 10 + oy, 17, 7, '#ffffff'); ctx.globalAlpha = 1;
    }
    /* стекающая капля */
    const dr = Math.floor(t * 2) % 3;
    if (dr < 2) P(27, 18 + oy + dr * 3, 2, 4, BL);
  }
};
