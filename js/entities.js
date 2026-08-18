'use strict';
/* ==========================================================
   Сущности: физика, Рина, враги, пули, подборы, кошечки
   ========================================================== */
const TILE = 16;
const GRAV = 1050;

/* ---------- общая физика ---------- */
function moveAndCollide(e, dt) {
  const G = Game;
  // X — при столкновении встаём точно по грани тайла (без этого позиция
  // «плавает» на доли пикселя и спрайт дрожит после округления)
  const dirX = e.vx;
  e.x += e.vx * dt;
  if (G.rectSolid(e.x, e.y, e.w, e.h)) {
    if (dirX > 0) e.x = Math.floor((e.x + e.w) / TILE) * TILE - e.w;
    else if (dirX < 0) e.x = (Math.floor(e.x / TILE) + 1) * TILE;
    let guard = 0;
    const step = dirX > 0 ? -1 : 1;
    while (G.rectSolid(e.x, e.y, e.w, e.h) && guard++ < 40) e.x += step;
    e.vx = 0; e.hitWall = true;
  } else e.hitWall = false;

  // Y
  e.vy += GRAV * (e.gravMul === undefined ? 1 : e.gravMul) * dt;
  if (e.vy > 640) e.vy = 640;
  const dirY = e.vy;
  e.y += e.vy * dt;
  e.onGround = false;
  if (G.rectSolid(e.x, e.y, e.w, e.h)) {
    if (dirY > 0) e.y = Math.floor((e.y + e.h) / TILE) * TILE - e.h;
    else if (dirY < 0) e.y = (Math.floor(e.y / TILE) + 1) * TILE;
    let guard = 0;
    const step = dirY > 0 ? -1 : 1;
    while (G.rectSolid(e.x, e.y, e.w, e.h) && guard++ < 40) e.y += step;
    if (dirY > 0) e.onGround = true;
    e.vy = 0;
  }
  // «полуплатформы» (проваливаемся снизу вверх)
  if (!e.onGround && e.vy >= 0 && !e.noPlatform) {
    const feet = e.y + e.h;
    const ty = Math.floor(feet / TILE);
    for (let px = e.x + 1; px < e.x + e.w - 1; px += 6) {
      if (G.tileAt(Math.floor(px / TILE), ty) === 2) {
        const top = ty * TILE;
        if (feet - e.vy * dt <= top + 2 && feet >= top) {
          e.y = top - e.h; e.vy = 0; e.onGround = true; break;
        }
      }
    }
  }
}

/* ================== ИГРОК ================== */
class Player {
  constructor(x, y) {
    this.x = x; this.y = y; this.w = 10; this.h = 22;
    this.vx = 0; this.vy = 0;
    this.face = 1; this.onGround = false;
    this.hp = 5; this.maxHp = 5;
    this.coyote = 0; this.buffer = 0;
    this.inv = 0; this.hurtT = 0;
    this.cd = 0; this.atkT = 0; this.atkHit = false;
    this.melee = WEAPONS.fist; this.gun = null; this.ammo = 0;
    this.forceMelee = false;
    this.t = 0; this.state = 'idle';
    this.dead = false; this.deadT = 0;
    this.aim = 0;
    this.flashPick = 0;
    this.stepT = 0;
    this.winPose = false;
    this.safeX = x; this.safeY = y; this.safeT = 0;
  }

  get cx() { return this.x + this.w / 2; }
  get cy() { return this.y + this.h / 2; }

  giveWeapon(id) {
    const w = WEAPONS[id];
    if (!w) return;
    if (w.kind === 'melee') this.melee = w;
    else { this.gun = w; this.ammo = w.ammo; this.forceMelee = false; }
    this.flashPick = 1;
  }

  hurt(dmg) {
    if (this.inv > 0 || this.dead) return;
    this.hp -= dmg;
    this.inv = 1.35; this.hurtT = 0.5;
    Game.shake = Math.max(Game.shake, 5);
    Game.hitStop = 0.07;
    if (this.hp <= 0) { this.hp = 0; this.die(); }
    else Audio8.sfx.hurt();
  }

  die() {
    if (this.dead) return;
    this.dead = true; this.deadT = 0;
    this.vy = -240; this.vx = -this.face * 50;
    Audio8.sfx.death();
    Audio8.fadeOutStop ? Audio8.fadeOutStop(300) : Audio8.stop();
    Game.shake = 8;
  }

  update(dt) {
    this.t += dt;
    if (this.inv > 0) this.inv -= dt;
    if (this.hurtT > 0) this.hurtT -= dt;
    if (this.flashPick > 0) this.flashPick -= dt * 2;
    if (this.cd > 0) this.cd -= dt;

    if (this.dead) {
      this.deadT += dt;
      this.vy += GRAV * dt;
      this.x += this.vx * dt; this.y += this.vy * dt;
      return;
    }
    if (this.winPose) {
      this.vx = approach(this.vx, 0, 900 * dt);
      moveAndCollide(this, dt);
      this.state = this.onGround ? 'idle' : 'fall';
      return;
    }

    const left = Input.down('left'), right = Input.down('right');
    const ACC = this.onGround ? 1150 : 720;
    const MAX = 128;
    if (left && !right) { this.vx = approach(this.vx, -MAX, ACC * dt); this.face = -1; }
    else if (right && !left) { this.vx = approach(this.vx, MAX, ACC * dt); this.face = 1; }
    else this.vx = approach(this.vx, 0, (this.onGround ? 1500 : 420) * dt);

    // прицел вверх/вниз
    this.aim = Input.down('up') ? -1 : (Input.down('down') && !this.onGround ? 1 : 0);

    // прыжок
    if (this.onGround) this.coyote = 0.11; else this.coyote -= dt;
    if (Input.hit('jump')) this.buffer = 0.13; else this.buffer -= dt;
    if (this.buffer > 0 && this.coyote > 0) {
      this.vy = -352; this.coyote = 0; this.buffer = 0;
      this.onGround = false;
      Audio8.sfx.jump();
      Game.spawnDust(this.cx, this.y + this.h, 4);
    }
    if (!Input.down('jump') && this.vy < -110) this.vy += 1150 * dt;

    // смена режима
    if (Input.hit('swap')) { this.forceMelee = !this.forceMelee; Audio8.sfx.select(); }

    // атака
    const usingGun = this.gun && this.ammo > 0 && !this.forceMelee;
    const wpn = usingGun ? this.gun : this.melee;
    const wantFire = wpn.auto ? Input.down('fire') : Input.hit('fire');
    if (wantFire && this.cd <= 0) {
      if (usingGun) this.shoot(wpn); else this.swing(wpn);
    }

    if (this.atkT > 0) {
      this.atkT -= dt;
      if (!this.atkHit && this.atkT < this.atkDur * 0.62) { this.atkHit = true; this.meleeHit(); }
    }

    const wasGround = this.onGround;
    moveAndCollide(this, dt);
    if (!wasGround && this.onGround && this.vyPrev > 120) {
      Audio8.sfx.land();
      Game.spawnDust(this.cx, this.y + this.h, 5);
    }
    this.vyPrev = this.vy;

    // запоминаем последнюю безопасную точку
    this.safeT -= dt;
    if (this.onGround && this.safeT <= 0 && !Game.hazardAt(this.cx, this.y + this.h + 2)) {
      this.safeT = 0.25;
      this.safeX = this.x; this.safeY = this.y - 2;
    }

    // шаги
    if (this.onGround && Math.abs(this.vx) > 30) {
      this.stepT -= dt;
      if (this.stepT <= 0) { this.stepT = 0.26; Game.spawnDust(this.cx - this.face * 4, this.y + this.h, 1); }
    }

    // состояние анимации
    if (this.atkT > 0 && this.melee === wpn && !usingGun) this.state = 'attackM';
    else if (!this.onGround) this.state = this.vy < 0 ? 'jump' : 'fall';
    else if (Math.abs(this.vx) > 12) this.state = 'run';
    else this.state = 'idle';

    // границы
    if (this.x < 0) { this.x = 0; this.vx = 0; }
    if (this.x + this.w > Game.level.pxWidth) { this.x = Game.level.pxWidth - this.w; this.vx = 0; }
    if (this.y > Game.level.pxHeight + 40) this.fellInPit();

    // шипы / радиация
    if (Game.hazardAt(this.x + 2, this.y + this.h - 1) || Game.hazardAt(this.x + this.w - 2, this.y + this.h - 1)) {
      this.hurt(1);
      this.vy = -220; this.vx = -this.face * 90;
    }
  }

  fellInPit() {
    this.hp -= 1;
    Audio8.sfx.hurt();
    Game.shake = 5;
    if (this.hp <= 0) { this.hp = 0; this.die(); return; }
    this.x = this.safeX; this.y = this.safeY;
    this.vx = 0; this.vy = 0;
    this.inv = 1.4; this.hurtT = 0.5;
    Game.toast('ОСТОРОЖНО, ПРОВАЛ!', '#ff8a6a');
    Game.spawnDust(this.cx, this.y + this.h, 8);
  }

  shoot(w) {
    this.cd = w.cd;
    this.ammo--;
    const dirY = this.aim;
    let dx = this.face, dy = 0;
    if (dirY === -1) { dx = 0; dy = -1; }
    else if (dirY === 1) { dx = 0; dy = 1; }
    const mx = this.cx + dx * 9 + (dy !== 0 ? this.face * 2 : 0);
    const my = this.cy - 2 + dy * 8;
    const n = w.pellets || 1;
    for (let i = 0; i < n; i++) {
      const a = Math.atan2(dy, dx) + (Math.random() - 0.5) * (w.spread || 0) * 2;
      Game.bullets.push(new Bullet(mx, my, Math.cos(a) * w.speed, Math.sin(a) * w.speed, {
        dmg: w.dmg, type: w.bullet, pierce: w.pierce, owner: 'player', life: w.life || 1.4, kb: w.kb
      }));
    }
    Audio8.sfx[w.sfx] && Audio8.sfx[w.sfx]();
    if (w.shake) Game.shake = Math.max(Game.shake, w.shake);
    this.vx -= dx * (w.id === 'shotgun' ? 45 : 8);
    Game.muzzle = { x: mx, y: my, t: 0.06, dx, dy, big: w.id === 'shotgun' || w.id === 'ak' };
    if (this.ammo <= 0) Game.toast('ПАТРОНЫ КОНЧИЛИСЬ', '#ff8a6a');
  }

  swing(w) {
    this.cd = w.cd;
    this.atkT = this.atkDur = Math.min(0.26, w.cd * 0.9);
    this.atkHit = false;
    if (w.id === 'sword' || w.id === 'bat') Audio8.sfx.sword(); else Audio8.sfx.swing();
  }

  meleeHit() {
    const w = this.melee;
    const hx = this.face > 0 ? this.x + this.w : this.x - w.range;
    const box = { x: hx, y: this.y + 2, w: w.range, h: this.h - 4 };
    let hitAny = false;
    for (const e of Game.enemies) {
      if (e.dead) continue;
      if (aabb(box, e)) {
        e.damage(w.dmg, this.face, w.kb);
        hitAny = true;
        Game.spawnHitFx(e.x + e.w / 2, e.y + e.h / 2);
        if (!w.multi) break;
      }
    }
    if (Game.boss && !Game.boss.dead && aabb(box, Game.boss)) {
      Game.boss.damage(w.dmg, this.face, 0); hitAny = true;
      Game.spawnHitFx(this.x + this.face * 14, this.cy);
    }
    // сбиваем вражеские пули мечом
    if (w.id === 'sword') {
      for (const b of Game.bullets) {
        if (b.owner === 'enemy' && rectsOverlap(box.x, box.y, box.w, box.h, b.x - 2, b.y - 2, 5, 5)) {
          b.dead = true; Game.spawnHitFx(b.x, b.y);
        }
      }
    }
    if (hitAny) { Game.hitStop = 0.045; Game.shake = Math.max(Game.shake, 2); Audio8.sfx.hit(); }
  }

  draw(ctx) {
    if (this.inv > 0 && !this.dead && Math.floor(this.t * 22) % 2 === 0) return;
    const st = this.dead ? 'fall' : this.state;
    const opt = {
      face: this.face, state: st, t: this.t,
      weapon: (this.gun && this.ammo > 0 && !this.forceMelee) ? this.gun.id : this.melee.id,
      shooting: this.cd > 0 && this.gun && this.ammo > 0 && !this.forceMelee,
      aim: this.aim, atkT: this.atkDur ? 1 - this.atkT / this.atkDur : 0,
      hurt: Math.max(0, this.hurtT * 2)
    };
    const tint = clamp(this.hurtT * 1.6, 0, 0.7);
    if (tint > 0.02) Art.flashDraw(ctx, this.x - 2, this.y - 2, g => Art.rina(g, 0, 0, opt), tint, '#ff5a6a');
    else Art.rina(ctx, this.x - 2, this.y - 2, opt);
    // след меча
    if (this.atkT > 0 && this.melee.id !== 'fist') {
      const p = 1 - this.atkT / this.atkDur;
      const r = this.melee.range;
      ctx.globalAlpha = 0.55 * (1 - p);
      ctx.strokeStyle = this.melee.id === 'sword' ? '#bfe9ff' : '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      const a0 = -1.1 + p * 2.0;
      ctx.arc(this.cx, this.cy, r * 0.95, a0 * this.face - (this.face < 0 ? Math.PI : 0), (a0 + 0.9) * this.face - (this.face < 0 ? Math.PI : 0), this.face < 0);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }
}

/* ================== ПУЛИ ================== */
class Bullet {
  constructor(x, y, vx, vy, o) {
    this.x = x; this.y = y; this.vx = vx; this.vy = vy;
    this.dmg = o.dmg; this.type = o.type || 'normal';
    this.owner = o.owner; this.pierce = !!o.pierce;
    this.life = o.life || 1.5; this.dead = false;
    this.kb = o.kb || 40; this.t = 0;
    this.hitList = [];
    this.grav = (this.type === 'seed' || this.type === 'bottle') ? 320 : 0;
    this.r = this.type === 'flame' ? 5 : (this.type === 'laser' ? 3 : 2);
  }
  update(dt) {
    this.t += dt;
    this.life -= dt;
    if (this.life <= 0) { this.dead = true; return; }
    if (this.grav) this.vy += this.grav * dt;
    this.x += this.vx * dt; this.y += this.vy * dt;

    if (this.type === 'flame') { this.vx *= (1 - 1.1 * dt); this.vy -= 40 * dt; }

    if (Game.rectSolid(this.x - 1, this.y - 1, 3, 3)) {
      this.dead = true;
      if (this.type !== 'flame') Game.spawnSpark(this.x, this.y, this.type === 'laser' ? '#8fe8ff' : '#ffd08a');
      if (this.type === 'seed') Game.splat(this.x, this.y);
      return;
    }
    if (this.x < Game.camX - 40 || this.x > Game.camX + 520) this.dead = true;

    const box = { x: this.x - this.r, y: this.y - this.r, w: this.r * 2, h: this.r * 2 };
    if (this.owner === 'player') {
      for (const e of Game.enemies) {
        if (e.dead || this.hitList.indexOf(e) >= 0) continue;
        if (aabb(box, e)) {
          e.damage(this.dmg, sign(this.vx) || 1, this.kb);
          Game.spawnHitFx(this.x, this.y);
          this.hitList.push(e);
          if (!this.pierce) { this.dead = true; return; }
        }
      }
      const B = Game.boss;
      if (B && !B.dead && this.hitList.indexOf(B) < 0 && aabb(box, B)) {
        B.damage(this.dmg, sign(this.vx) || 1, 0);
        Game.spawnHitFx(this.x, this.y);
        this.hitList.push(B);
        if (!this.pierce) { this.dead = true; }
      }
    } else {
      const p = Game.player;
      if (!p.dead && aabb(box, p)) {
        p.hurt(1);
        this.dead = true;
        if (this.type === 'seed') Game.splat(this.x, this.y);
      }
    }
  }
  draw(ctx) {
    const x = Math.round(this.x), y = Math.round(this.y);
    switch (this.type) {
      case 'laser':
        ctx.fillStyle = '#8fe8ff'; ctx.fillRect(x - 6, y - 1, 12, 3);
        ctx.fillStyle = '#ffffff'; ctx.fillRect(x - 4, y, 9, 1);
        break;
      case 'flame': {
        const p = clamp(this.t / 0.42, 0, 1);
        const s = 3 + p * 7;
        ctx.globalAlpha = 0.85 * (1 - p * 0.8);
        ctx.fillStyle = p < 0.35 ? '#fff3a0' : (p < 0.7 ? '#ff9a3a' : '#c4442a');
        ctx.fillRect(x - s / 2, y - s / 2, s, s);
        ctx.globalAlpha = 1;
        break;
      }
      case 'pellet':
        ctx.fillStyle = '#ffe08a'; ctx.fillRect(x - 1, y - 1, 3, 2);
        break;
      case 'seed':
        ctx.fillStyle = '#f2f4ee'; ctx.fillRect(x - 3, y - 2, 6, 5);
        ctx.fillStyle = '#ffffff'; ctx.fillRect(x - 2, y - 3, 4, 2);
        ctx.fillStyle = '#d8dcd0'; ctx.fillRect(x - 3, y + 2, 6, 1);
        break;
      case 'bottle':
        ctx.fillStyle = '#4a8a5a'; ctx.fillRect(x - 2, y - 3, 4, 6);
        ctx.fillStyle = '#8ad0a0'; ctx.fillRect(x - 1, y - 4, 2, 2);
        break;
      case 'enemy':
        ctx.fillStyle = '#ff8a5a'; ctx.fillRect(x - 2, y - 1, 5, 3);
        ctx.fillStyle = '#ffd8a0'; ctx.fillRect(x - 1, y, 3, 1);
        break;
      case 'shock': {
        const h = 8 + Math.sin(this.t * 30) * 3;
        ctx.globalAlpha = clamp(this.life, 0, 1);
        ctx.fillStyle = '#e8e0c8';
        ctx.fillRect(x - 2, y - h / 2, 3, h);
        ctx.fillStyle = '#fffbe8';
        ctx.fillRect(x - 1, y - h / 4, 1, h / 2);
        ctx.globalAlpha = clamp(this.life, 0, 1) * 0.4;
        ctx.fillRect(x - 6, y - h / 3, 4, h * 0.6);
        ctx.globalAlpha = 1;
        break;
      }
      default:
        ctx.fillStyle = '#fff0b0'; ctx.fillRect(x - 2, y - 1, 5, 2);
        ctx.fillStyle = '#ffffff'; ctx.fillRect(x - 1, y, 2, 1);
    }
  }
}

/* ================== ВРАГИ ================== */
const ENEMY_DEF = {
  gopnik: { w: 10, h: 20, hp: 3, speed: 42, chase: 78, score: 100, art: 'gopnik', ox: -2, oy: -2, cry: 'А ну стоять!' },
  bandit: { w: 10, h: 20, hp: 3, speed: 30, chase: 0, score: 150, art: 'bandit', ox: -2, oy: -2, ranged: true },
  orc:    { w: 15, h: 24, hp: 9, speed: 32, chase: 118, score: 250, art: 'orc', ox: -3, oy: -2, heavy: true },
  zombie: { w: 10, h: 20, hp: 4, speed: 24, chase: 34, score: 80, art: 'zombie', ox: -2, oy: -2, dumb: true },
  dog:    { w: 16, h: 11, hp: 2, speed: 96, chase: 150, score: 120, art: 'dog', ox: -2, oy: -2, low: true }
};

class Enemy {
  constructor(x, y, type) {
    const d = ENEMY_DEF[type];
    this.type = type; this.def = d;
    this.w = d.w; this.h = d.h;
    this.x = x; this.y = y - d.h;
    this.vx = 0; this.vy = 0;
    this.hp = this.maxHp = d.hp;
    this.face = -1; this.t = rnd(0, 3);
    this.dead = false; this.hurtT = 0;
    this.shootT = rnd(0.6, 2.2);
    this.chargeT = 0; this.stun = 0;
    this.onGround = false;
    this.jumpT = rnd(1, 3);
    this.active = false;
  }
  get cx() { return this.x + this.w / 2; }
  get cy() { return this.y + this.h / 2; }

  damage(d, dir, kb) {
    if (this.dead) return;
    this.hp -= d;
    this.hurtT = 0.16;
    this.stun = this.def.heavy ? 0.06 : 0.14;
    this.vx += dir * (kb || 60) * (this.def.heavy ? 0.35 : 1);
    if (this.hp <= 0) this.kill(dir);
    else Audio8.sfx.hit();
  }

  kill(dir) {
    this.dead = true;
    Game.score += this.def.score;
    Game.kills++;
    Audio8.sfx.kill();
    Game.spawnGibs(this.cx, this.cy, this.type);
    Game.floats.push(new FloatText(this.cx, this.y, '+' + this.def.score, '#ffe08a'));
    Game.maybeDrop(this.cx, this.y + this.h);
  }

  update(dt) {
    this.t += dt;
    if (this.hurtT > 0) this.hurtT -= dt;
    if (this.stun > 0) { this.stun -= dt; this.vx = approach(this.vx, 0, 300 * dt); moveAndCollide(this, dt); return; }

    const p = Game.player;
    const dx = p.cx - this.cx, adx = Math.abs(dx), ady = Math.abs(p.cy - this.cy);
    const d = this.def;

    if (!this.active) {
      if (this.x < Game.camX + 520 && this.x > Game.camX - 60) this.active = true;
      else return;
    }

    if (d.ranged) {
      // бандит: держит дистанцию и стреляет
      if (adx < 190 && ady < 40 && !p.dead) {
        this.face = sign(dx) || this.face;
        this.shootT -= dt;
        if (adx < 60) this.vx = approach(this.vx, -sign(dx) * d.speed, 400 * dt);
        else if (adx > 130) this.vx = approach(this.vx, sign(dx) * d.speed, 400 * dt);
        else this.vx = approach(this.vx, 0, 400 * dt);
        if (this.shootT <= 0) {
          this.shootT = rnd(1.1, 2.0);
          Game.bullets.push(new Bullet(this.cx + this.face * 9, this.cy - 2, this.face * 190, 0,
            { dmg: 1, type: 'enemy', owner: 'enemy', life: 2.2 }));
          Audio8.sfx.pistol();
        }
      } else {
        this.patrol(dt, d.speed * 0.6);
      }
    } else if (d.dumb) {
      // зомби: тупо прёт на игрока
      if (adx < 240) this.face = sign(dx) || this.face;
      this.vx = approach(this.vx, this.face * d.speed, 240 * dt);
      if (this.hitWall && this.onGround) { this.vy = -230; }
    } else {
      // орк / гопник / пёс
      if (adx < d.chase && ady < 60 && !p.dead) {
        this.face = sign(dx) || this.face;
        const sp = d.speed * (d.heavy ? 2.1 : 1.7);
        this.vx = approach(this.vx, this.face * sp, 500 * dt);
        if (this.type === 'dog' && this.onGround) {
          this.jumpT -= dt;
          if (this.jumpT <= 0 && adx < 60) { this.vy = -230; this.jumpT = rnd(1.2, 2.4); }
        }
        if (this.hitWall && this.onGround) this.vy = -250;
      } else {
        this.patrol(dt, d.speed);
      }
    }

    moveAndCollide(this, dt);

    if (this.y > Game.level.pxHeight + 30) { this.dead = true; }

    // урон касанием
    if (!p.dead && aabb(this, p)) {
      // подпрыгивание сверху = добивание
      if (p.vy > 60 && p.y + p.h - 8 < this.y) {
        this.damage(d.heavy ? 3 : 99, sign(p.vx) || 1, 40);
        p.vy = -250;
        Game.hitStop = 0.06;
        Game.shake = Math.max(Game.shake, 3);
      } else {
        p.hurt(1);
        p.vx = sign(p.cx - this.cx) * 130;
        p.vy = -140;
      }
    }
  }

  patrol(dt, sp) {
    this.vx = approach(this.vx, this.face * sp, 250 * dt);
    // разворот у стены или обрыва
    const aheadX = this.face > 0 ? this.x + this.w + 3 : this.x - 3;
    const groundAhead = Game.rectSolid(aheadX, this.y + this.h + 2, 2, 3) ||
                        Game.tileAt(Math.floor(aheadX / TILE), Math.floor((this.y + this.h + 4) / TILE)) === 2;
    if (this.hitWall || (this.onGround && !groundAhead)) this.face *= -1;
  }

  draw(ctx) {
    const d = this.def;
    const flash = this.hurtT > 0 ? 0.8 : 0;
    const opt = { face: this.face, t: this.t };
    if (flash) Art.flashDraw(ctx, this.x + d.ox, this.y + d.oy, g => Art[d.art](g, 0, 0, opt), flash, '#ffffff');
    else Art[d.art](ctx, this.x + d.ox, this.y + d.oy, opt);
    // полоска здоровья у крепких
    if (this.maxHp > 4 && this.hp < this.maxHp) {
      const w = this.w + 4, hpw = Math.ceil(w * this.hp / this.maxHp);
      const bx = Math.round(this.x) - 2, by = Math.round(this.y) - 6;
      ctx.fillStyle = '#20141a'; ctx.fillRect(bx, by, w, 2);
      ctx.fillStyle = '#e8384f'; ctx.fillRect(bx, by, hpw, 2);
    }
  }
}

/* ================== ПОДБОРЫ ================== */
class Pickup {
  constructor(x, y, kind, id) {
    this.kind = kind;           // 'weapon' | 'heart' | 'ammo'
    this.id = id;
    this.w = kind === 'weapon' ? 18 : 12;
    this.h = kind === 'weapon' ? 12 : 10;
    this.x = x - this.w / 2; this.y = y - this.h - 2;
    this.vy = -60; this.vx = rnd(-20, 20);
    this.t = rnd(0, 3); this.dead = false;
    this.life = 22;
    this.onGround = false;
    this.gravMul = 0.55;
  }
  update(dt) {
    this.t += dt; this.life -= dt;
    if (this.life <= 0) { this.dead = true; return; }
    if (!this.onGround) {
      this.vx = approach(this.vx, 0, 60 * dt);
      moveAndCollide(this, dt);
    }
    const p = Game.player;
    if (!p.dead && aabb(this, p)) this.take(p);
  }
  take(p) {
    this.dead = true;
    if (this.kind === 'weapon') {
      p.giveWeapon(this.id);
      Audio8.voice('found');
      Audio8.sfx.pickup();
      Game.floats.push(new FloatText(this.x + this.w / 2, this.y, WEAPONS[this.id].name, '#8fe8ff'));
      Game.toast(WEAPONS[this.id].name + ' — ' + WEAPONS[this.id].desc, '#8fe8ff');
    } else if (this.kind === 'heart') {
      p.hp = Math.min(p.maxHp, p.hp + 1);
      Audio8.sfx.heart();
      Game.floats.push(new FloatText(this.x + this.w / 2, this.y, '+1 HP', '#ff8fa0'));
    } else {
      if (p.gun) { p.ammo += Math.ceil(p.gun.ammo * 0.5); Game.floats.push(new FloatText(this.x + this.w / 2, this.y, 'ПАТРОНЫ', '#ffe08a')); }
      else { p.hp = Math.min(p.maxHp, p.hp + 1); }
      Audio8.sfx.pickup();
      Audio8.voice('found');
    }
    Game.spawnSpark(this.x + this.w / 2, this.y + this.h / 2, '#ffe08a', 10);
  }
  draw(ctx) {
    const bob = Math.round(Math.sin(this.t * 3) * 1.5);
    const blink = this.life < 4 && Math.floor(this.life * 8) % 2 === 0;
    if (blink) return;
    const x = Math.round(this.x), y = Math.round(this.y) + bob;
    // свечение
    ctx.globalAlpha = 0.18 + Math.sin(this.t * 4) * 0.06;
    ctx.fillStyle = this.kind === 'heart' ? '#ff5a7a' : '#7ae0ff';
    ctx.fillRect(x - 3, y - 3, Math.round(this.w) + 6, Math.round(this.h) + 6);
    ctx.globalAlpha = 1;
    if (this.kind === 'weapon') Art.weaponIcon(ctx, this.id, x, y - 2, 1);
    else if (this.kind === 'heart') Art.heart(ctx, x + 1, y, true);
    else {
      ctx.fillStyle = '#4a4a58'; ctx.fillRect(x, y, 12, 9);
      ctx.fillStyle = '#6a6a7a'; ctx.fillRect(x, y, 12, 2);
      ctx.fillStyle = '#ffd06a'; ctx.fillRect(x + 2, y + 3, 2, 4); ctx.fillRect(x + 5, y + 3, 2, 4); ctx.fillRect(x + 8, y + 3, 2, 4);
    }
  }
}

/* ================== КОШЕЧКА ================== */
class Cat {
  constructor(x, y) {
    this.w = 12; this.h = 11;
    this.x = x; this.y = y - this.h;
    this.vx = 0; this.vy = 0;
    this.face = -1; this.t = rnd(0, 3);
    this.dead = false; this.fleeing = false; this.said = false;
    this.variant = rndi(0, 3);
    this.onGround = false;
    this.life = 26;
    this.spawnFx = 1;
    Audio8.voice('cat_come');
    Audio8.sfx.meow();
    Game.toast('КОШЕЧКА! ДОГОНИ ЕЁ', '#ffd0e0');
  }
  update(dt) {
    this.t += dt;
    this.life -= dt;
    if (this.spawnFx > 0) this.spawnFx -= dt;
    if (this.life <= 0) { this.dead = true; Game.toast('кошечка убежала...', '#8a8a9a'); return; }
    const p = Game.player;
    const dx = this.x - p.cx;
    const adx = Math.abs(dx);

    if (!this.fleeing && adx < 56) {
      this.fleeing = true;
      Audio8.voice('cat_kis');
      Audio8.sfx.meow();
    }
    if (this.fleeing) {
      const dir = sign(dx) || 1;
      // убегает медленно — догнать реально
      this.vx = approach(this.vx, dir * 74, 400 * dt);
      this.face = dir;
      // прыгает через препятствия
      if (this.hitWall && this.onGround) this.vy = -230;
      if (this.x < 4) { this.x = 4; this.vx = 40; }
      if (this.x + this.w > Game.level.pxWidth - 4) { this.x = Game.level.pxWidth - 4 - this.w; this.vx = -40; }
    } else {
      this.vx = approach(this.vx, 0, 200 * dt);
      this.face = p.cx > this.cx ? 1 : -1;
    }
    moveAndCollide(this, dt);
    if (this.y > Game.level.pxHeight + 20) this.dead = true;

    if (!p.dead && aabb(this, p)) this.caught();
  }
  get cx() { return this.x + this.w / 2; }
  caught() {
    this.dead = true;
    const p = Game.player;
    Game.catCount++;
    Game.score += 500;
    if (p.hp < p.maxHp) { p.hp++; Game.floats.push(new FloatText(this.cx, this.y, '+1 HP', '#ff8fa0')); }
    else { Game.score += 500; Game.floats.push(new FloatText(this.cx, this.y, '+1000', '#ffe08a')); }
    Audio8.sfx.heart();
    Audio8.sfx.meow();
    Game.toast('МУР! КОШЕЧКА СПАСЕНА', '#8fffc0');
    for (let i = 0; i < 12; i++) Game.particles.push(new Particle(this.cx, this.cy, rnd(-70, 70), rnd(-110, -20), '#ffb0c8', 0.7, 2));
  }
  get cy() { return this.y + this.h / 2; }
  draw(ctx) {
    if (this.spawnFx > 0) {
      ctx.globalAlpha = this.spawnFx;
      ctx.fillStyle = '#ffd0e0';
      const r = Math.round((1 - this.spawnFx) * 22);
      const kx = Math.round(this.cx), ky = Math.round(this.cy);
      ctx.fillRect(kx - r, ky - r, r * 2, 1);
      ctx.fillRect(kx - r, ky + r, r * 2, 1);
      ctx.globalAlpha = 1;
    }
    // сердечко над кошкой
    const bob = Math.round(Math.sin(this.t * 3) * 1.5);
    ctx.globalAlpha = 0.75;
    Art.heart(ctx, this.x + 1, this.y - 11 + bob, true);
    ctx.globalAlpha = 1;
    Art.cat(ctx, this.x - 1, this.y - 1, { face: this.face, t: this.t, run: this.fleeing, variant: this.variant });
  }
}

/* ================== ЧАСТИЦЫ И ТЕКСТ ================== */
class Particle {
  constructor(x, y, vx, vy, col, life, size, grav) {
    this.x = x; this.y = y; this.vx = vx; this.vy = vy;
    this.col = col; this.life = life; this.max = life;
    this.size = size || 2; this.dead = false;
    this.grav = grav === undefined ? 420 : grav;
  }
  update(dt) {
    this.life -= dt;
    if (this.life <= 0) { this.dead = true; return; }
    this.vy += this.grav * dt;
    this.x += this.vx * dt; this.y += this.vy * dt;
  }
  draw(ctx) {
    const a = clamp(this.life / this.max, 0, 1);
    ctx.globalAlpha = a > 0.6 ? 1 : a / 0.6;
    ctx.fillStyle = this.col;
    const s = Math.max(1, Math.round(this.size * (0.5 + a * 0.5)));
    ctx.fillRect(Math.round(this.x), Math.round(this.y), s, s);
    ctx.globalAlpha = 1;
  }
}

class FloatText {
  constructor(x, y, text, col) {
    this.x = x; this.y = y; this.text = text; this.col = col || '#ffffff';
    this.life = 0.9; this.dead = false;
  }
  update(dt) { this.life -= dt; this.y -= 26 * dt; if (this.life <= 0) this.dead = true; }
  draw(ctx) {
    ctx.globalAlpha = clamp(this.life / 0.4, 0, 1);
    PixelText.centerShadow(ctx, this.text, this.x, this.y, 8, this.col, true);
    ctx.globalAlpha = 1;
  }
}
