'use strict';
/* ==========================================================
   Оружие — у каждого свой характер, как в Contra
   ========================================================== */
const WEAPONS = {
  fist: {
    id: 'fist', name: 'КУЛАКИ', kind: 'melee', dmg: 1, cd: 0.32,
    range: 13, reach: 9, kb: 90, ammo: Infinity, desc: 'быстро, но слабо'
  },
  knife: {
    id: 'knife', name: 'НОЖ', kind: 'melee', dmg: 2, cd: 0.20,
    range: 16, reach: 10, kb: 80, ammo: Infinity, desc: 'очень быстрый'
  },
  bat: {
    id: 'bat', name: 'БИТА', kind: 'melee', dmg: 3, cd: 0.46,
    range: 20, reach: 13, kb: 230, ammo: Infinity, desc: 'отбрасывает врагов'
  },
  sword: {
    id: 'sword', name: 'МЕЧ', kind: 'melee', dmg: 5, cd: 0.38,
    range: 26, reach: 17, kb: 150, ammo: Infinity, multi: true, desc: 'рубит нескольких'
  },
  pistol: {
    id: 'pistol', name: 'ПМ', kind: 'gun', dmg: 2, cd: 0.26, auto: false,
    ammo: 45, speed: 300, spread: 0.01, bullet: 'normal', sfx: 'pistol', desc: 'точный, экономный'
  },
  ak: {
    id: 'ak', name: 'АК-74', kind: 'gun', dmg: 2, cd: 0.085, auto: true,
    ammo: 110, speed: 340, spread: 0.07, bullet: 'normal', sfx: 'rifle', shake: 0, desc: 'шквал огня'
  },
  shotgun: {
    id: 'shotgun', name: 'ОБРЕЗ', kind: 'gun', dmg: 3, cd: 0.62, auto: false,
    ammo: 26, speed: 260, spread: 0.30, pellets: 5, bullet: 'pellet', sfx: 'shotgun', shake: 2.4,
    kb: 120, desc: 'веер дроби в упор'
  },
  flamer: {
    id: 'flamer', name: 'ОГНЕМЁТ', kind: 'gun', dmg: 1, cd: 0.045, auto: true,
    ammo: 260, speed: 150, spread: 0.22, bullet: 'flame', sfx: 'flame', life: 0.42, desc: 'выжигает толпу'
  },
  laser: {
    id: 'laser', name: 'ПЛАЗМА', kind: 'gun', dmg: 4, cd: 0.20, auto: true,
    ammo: 55, speed: 460, spread: 0, bullet: 'laser', pierce: true, sfx: 'laser', shake: 0,
    desc: 'прошивает насквозь'
  }
};

const MELEE_IDS = ['knife', 'bat', 'sword'];
const GUN_IDS = ['pistol', 'ak', 'shotgun', 'flamer', 'laser'];

/* Что может выпасть на уровне N (0-9) */
function weaponPoolFor(level) {
  const pool = ['knife', 'pistol'];
  if (level >= 1) pool.push('bat', 'ak');
  if (level >= 2) pool.push('shotgun');
  if (level >= 4) pool.push('sword');
  if (level >= 5) pool.push('flamer');
  if (level >= 7) pool.push('laser');
  return pool;
}
