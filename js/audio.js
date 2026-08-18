'use strict';
/* ==========================================================
   Audio8 — чиптюн-движок (NES-подобный) + SFX + голосовые фразы
   ========================================================== */
const NOTE_IDX = { c:0, 'c#':1, db:1, d:2, 'd#':3, eb:3, e:4, f:5, 'f#':6, gb:6, g:7, 'g#':8, ab:8, a:9, 'a#':10, bb:10, b:11 };

function noteFreq(name) {
  if (!name || name === '.' || name === '-') return 0;
  const m = /^([a-g](?:#|b)?)(-?\d)$/i.exec(name.trim());
  if (!m) return 0;
  const semi = NOTE_IDX[m[1].toLowerCase()];
  const oct = parseInt(m[2], 10);
  const midi = (oct + 1) * 12 + semi;
  return 440 * Math.pow(2, (midi - 69) / 12);
}
const bar = s => s.trim().split(/\s+/);

/* ---------- Музыкальный материал ----------
   Каждый канал — массив тактов; такт — 16 шестнадцатых. */
const TRACKS = {
  intro: {
    bpm: 92,
    lead: [
      'a4 .  .  .  c5 .  .  .  b4 .  .  .  e4 .  .  . ',
      'f4 .  .  .  a4 .  .  .  g4 .  .  .  .  .  .  . ',
      'a4 .  .  .  c5 .  .  .  e5 .  .  .  d5 .  .  . ',
      'c5 .  .  .  b4 .  .  .  a4 .  .  .  .  .  .  . '
    ],
    harm: [
      'e3 .  a3 .  c4 .  a3 .  e3 .  a3 .  b3 .  a3 . ',
      'c3 .  f3 .  a3 .  f3 .  c3 .  g3 .  b3 .  g3 . ',
      'e3 .  a3 .  c4 .  a3 .  e3 .  b3 .  e4 .  d4 . ',
      'c3 .  e3 .  g3 .  e3 .  a2 .  e3 .  a3 .  .  . '
    ],
    bass: [
      'a1 .  .  .  a1 .  .  .  e1 .  .  .  e1 .  .  . ',
      'f1 .  .  .  f1 .  .  .  g1 .  .  .  g1 .  .  . ',
      'a1 .  .  .  a1 .  .  .  b1 .  .  .  b1 .  .  . ',
      'c2 .  .  .  c2 .  .  .  e1 .  .  .  e1 .  .  . '
    ],
    drum: [
      '. . . . . . . . . . . . . . . .',
      '. . . . . . . . . . . . . . . .',
      '. . . . . . . . . . . . . . . .',
      '. . . . . . . . . . . . . . h h'
    ]
  },

  menu: {
    bpm: 116,
    lead: [
      'a4 .  e4 .  a4 .  c5 .  b4 .  .  .  e4 .  .  . ',
      'f4 .  c4 .  f4 .  a4 .  g4 .  .  .  c4 .  .  . ',
      'c5 .  g4 .  c5 .  e5 .  d5 .  .  .  g4 .  .  . ',
      'e5 .  d5 .  c5 .  b4 .  a4 .  .  .  .  .  b4 c5'
    ],
    harm: [
      'a3 c4 e4 c4 a3 c4 e4 c4 e3 g3 b3 g3 e3 g3 b3 g3',
      'f3 a3 c4 a3 f3 a3 c4 a3 g3 b3 d4 b3 g3 b3 d4 b3',
      'c4 e4 g4 e4 c4 e4 g4 e4 g3 b3 d4 b3 g3 b3 d4 b3',
      'a3 c4 e4 c4 a3 c4 e4 c4 e3 g#3 b3 g#3 e3 b3 e4 b3'
    ],
    bass: [
      'a1 .  a2 .  a1 .  a2 .  e1 .  e2 .  e1 .  e2 . ',
      'f1 .  f2 .  f1 .  f2 .  g1 .  g2 .  g1 .  g2 . ',
      'c2 .  c3 .  c2 .  c3 .  g1 .  g2 .  g1 .  g2 . ',
      'a1 .  a2 .  a1 .  a2 .  e1 .  e2 .  e1 .  b1 . '
    ],
    drum: [
      'k . . h s . . h k . k h s . . h',
      'k . . h s . . h k . k h s . h h',
      'k . . h s . . h k . k h s . . h',
      'k . . h s . . h k . k h s s s s'
    ]
  },

  /* Основной уровневый трек — героический */
  level_a: {
    bpm: 154,
    lead: [
      'a4 .  c5 .  e5 .  d5 .  c5 .  .  .  a4 .  .  . ',
      'f4 .  a4 .  c5 .  a4 .  g4 .  .  .  f4 .  e4 f4',
      'c5 .  e5 .  g5 .  e5 .  d5 .  .  .  c5 .  .  . ',
      'b4 .  d5 .  g5 .  f5 .  e5 .  d5 .  c5 .  b4 . ',
      'a4 a4 .  c5 e5 .  a5 .  g5 .  e5 .  d5 .  c5 . ',
      'f5 .  e5 .  d5 .  c5 .  b4 .  a4 .  g4 .  f4 . ',
      'e5 .  e5 .  g5 .  e5 .  c5 .  d5 .  e5 .  g5 . ',
      'a5 .  .  .  e5 .  .  .  c5 .  b4 .  a4 .  .  . '
    ],
    harm: [
      'a3 e4 a4 e4 a3 e4 a4 e4 a3 e4 a4 e4 a3 e4 a4 e4',
      'f3 c4 f4 c4 f3 c4 f4 c4 g3 d4 g4 d4 g3 d4 g4 d4',
      'c4 g4 c5 g4 c4 g4 c5 g4 c4 g4 c5 g4 c4 g4 c5 g4',
      'g3 d4 g4 d4 g3 d4 g4 d4 g3 b3 d4 b3 g3 b3 d4 b3',
      'a3 e4 a4 e4 a3 e4 a4 e4 c4 g4 c5 g4 c4 g4 c5 g4',
      'f3 c4 f4 c4 f3 c4 f4 c4 e3 b3 e4 b3 e3 b3 e4 b3',
      'c4 e4 g4 e4 c4 e4 g4 e4 a3 c4 e4 c4 a3 c4 e4 c4',
      'e3 a3 c4 e4 a4 e4 c4 a3 e3 g#3 b3 e4 b3 g#3 e3 b2'
    ],
    bass: [
      'a1 .  a2 .  a1 .  a2 .  a1 .  a2 .  a1 .  e2 . ',
      'f1 .  f2 .  f1 .  f2 .  g1 .  g2 .  g1 .  d2 . ',
      'c2 .  c3 .  c2 .  c3 .  c2 .  c3 .  c2 .  g2 . ',
      'g1 .  g2 .  g1 .  g2 .  g1 .  g2 .  g1 .  d2 . ',
      'a1 .  a2 .  a1 .  a2 .  c2 .  c3 .  c2 .  g2 . ',
      'f1 .  f2 .  f1 .  f2 .  e1 .  e2 .  e1 .  b1 . ',
      'c2 .  c3 .  c2 .  c3 .  a1 .  a2 .  a1 .  a2 . ',
      'e1 .  e2 .  e1 .  e2 .  e1 e1 e2 .  e1 .  e2 . '
    ],
    drum: [
      'k . h . s . h . k . k . s . h h',
      'k . h . s . h . k . k . s . h h',
      'k . h . s . h . k . k . s . h h',
      'k . h . s . h . k . k . s s h h',
      'k . h . s . h . k . k . s . h h',
      'k . h . s . h . k . k . s . h h',
      'k . h . s . h . k . k . s . h h',
      'k . h . s . h . k k s . s s s s'
    ]
  },

  /* Тёмный, тревожный */
  level_b: {
    bpm: 142,
    lead: [
      'd4 .  .  f4 a4 .  .  g4 f4 .  .  .  d4 .  .  . ',
      'c4 .  .  e4 g4 .  .  f4 e4 .  .  .  c4 .  .  . ',
      'a#4 .  .  a4 g4 .  .  f4 e4 .  .  .  d4 .  .  . ',
      'a4 .  .  .  g4 .  f4 .  e4 .  d4 .  c#4 .  .  . ',
      'd5 .  .  f5 a5 .  .  g5 f5 .  .  .  d5 .  .  . ',
      'c5 .  .  e5 g5 .  .  f5 e5 .  .  .  c5 .  .  . ',
      'a#4 .  a4 .  g4 .  f4 .  e4 .  f4 .  g4 .  a4 . ',
      'd5 .  .  .  a4 .  .  .  f4 .  e4 .  d4 .  .  . '
    ],
    harm: [
      'd3 a3 d4 a3 d3 a3 d4 a3 d3 a3 d4 a3 d3 a3 d4 a3',
      'c3 g3 c4 g3 c3 g3 c4 g3 c3 g3 c4 g3 c3 g3 c4 g3',
      'a#2 f3 a#3 f3 a#2 f3 a#3 f3 a2 e3 a3 e3 a2 e3 a3 e3',
      'a2 e3 a3 c#4 a3 e3 a2 e3 a2 e3 a3 c#4 a3 e3 a2 e3',
      'd3 f3 a3 d4 a3 f3 d3 f3 d3 f3 a3 d4 a3 f3 d3 f3',
      'c3 e3 g3 c4 g3 e3 c3 e3 c3 e3 g3 c4 g3 e3 c3 e3',
      'a#2 d3 f3 a#3 f3 d3 a#2 d3 a2 c#3 e3 a3 e3 c#3 a2 e3',
      'd3 a3 d4 f4 d4 a3 d3 a3 a2 e3 a3 c#4 a3 e3 a2 e3'
    ],
    bass: [
      'd1 .  d1 .  d2 .  d1 .  d1 .  d1 .  a1 .  .  . ',
      'c1 .  c1 .  c2 .  c1 .  c1 .  c1 .  g1 .  .  . ',
      'a#1 .  a#1 .  a#2 .  a#1 .  a1 .  a1 .  e1 .  .  . ',
      'a1 .  a1 .  a2 .  a1 .  a1 .  e1 .  a1 .  .  . ',
      'd1 .  d2 .  d1 .  d2 .  d1 .  d2 .  a1 .  a2 . ',
      'c1 .  c2 .  c1 .  c2 .  c1 .  c2 .  g1 .  g2 . ',
      'a#1 .  a#2 .  a#1 .  a#2 .  a1 .  a2 .  e1 .  e2 . ',
      'd1 .  d2 .  a1 .  a2 .  d1 .  d2 .  a1 a1 a1 a1'
    ],
    drum: [
      'k . . h . . s . k . . h s . . .',
      'k . . h . . s . k . . h s . . h',
      'k . . h . . s . k . . h s . . .',
      'k . . h . . s . k . k h s . s s',
      'k h . h s h . h k h k h s h . h',
      'k h . h s h . h k h k h s h . h',
      'k h . h s h . h k h k h s h . h',
      'k h . h s h . h k k s . s s s s'
    ]
  },

  /* Быстрый экшн */
  level_c: {
    bpm: 168,
    lead: [
      'e5 .  b4 .  e5 .  g5 .  f#5 .  e5 .  d5 .  b4 . ',
      'c5 .  g4 .  c5 .  e5 .  d5 .  c5 .  b4 .  g4 . ',
      'a4 .  e5 .  a5 .  g5 .  f5 .  e5 .  d5 .  c5 . ',
      'b4 .  d5 .  f5 .  a5 .  g5 .  f5 .  e5 .  d5 . ',
      'e5 e5 .  g5 b5 .  a5 .  g5 .  e5 .  b4 .  .  . ',
      'c5 c5 .  e5 g5 .  f5 .  e5 .  c5 .  g4 .  .  . ',
      'a5 .  g5 .  f5 .  e5 .  d5 .  c5 .  b4 .  a4 . ',
      'e5 .  .  .  b5 .  .  .  e6 .  .  .  .  .  .  . '
    ],
    harm: [
      'e4 g4 b4 g4 e4 g4 b4 g4 e4 g4 b4 g4 e4 g4 b4 g4',
      'c4 e4 g4 e4 c4 e4 g4 e4 g3 b3 d4 b3 g3 b3 d4 b3',
      'a3 c4 e4 c4 a3 c4 e4 c4 a3 c4 e4 c4 a3 c4 e4 c4',
      'b3 d4 f4 d4 b3 d4 f4 d4 b3 d4 g4 d4 b3 d4 f4 d4',
      'e4 b4 e5 b4 e4 b4 e5 b4 g4 b4 e5 b4 g4 b4 e5 b4',
      'c4 g4 c5 g4 c4 g4 c5 g4 e4 g4 c5 g4 e4 g4 c5 g4',
      'a3 e4 a4 e4 a3 e4 a4 e4 b3 f4 b4 f4 b3 f4 b4 f4',
      'e4 g#4 b4 e5 b4 g#4 e4 b3 e4 g#4 b4 e5 b4 g#4 e4 b3'
    ],
    bass: [
      'e1 e2 e1 e2 e1 e2 e1 e2 e1 e2 e1 e2 b1 b2 b1 b2',
      'c2 c3 c2 c3 c2 c3 c2 c3 g1 g2 g1 g2 g1 g2 g1 g2',
      'a1 a2 a1 a2 a1 a2 a1 a2 a1 a2 a1 a2 e2 e2 e2 e2',
      'b1 b2 b1 b2 b1 b2 b1 b2 b1 b2 b1 b2 f#2 .  b1 . ',
      'e1 e2 e1 e2 e1 e2 e1 e2 g1 g2 g1 g2 g1 g2 g1 g2',
      'c2 c3 c2 c3 c2 c3 c2 c3 e1 e2 e1 e2 e1 e2 e1 e2',
      'a1 a2 a1 a2 a1 a2 a1 a2 b1 b2 b1 b2 b1 b2 b1 b2',
      'e1 e2 e1 e2 e1 e2 e1 e2 e1 e1 e1 e1 e2 e2 e2 e2'
    ],
    drum: [
      'k h s h k h s h k h s h k h s s',
      'k h s h k h s h k h s h k h s s',
      'k h s h k h s h k h s h k h s s',
      'k h s h k h s h k h s h s s s s',
      'k h s h k h s h k h s h k h s s',
      'k h s h k h s h k h s h k h s s',
      'k h s h k h s h k h s h k h s s',
      'k h s h k h s h k k s s s s s s'
    ]
  },

  /* Мини-босс */
  boss: {
    bpm: 148,
    lead: [
      'd4 .  d4 .  d#4 .  d4 .  a4 .  .  .  g#4 .  g4 . ',
      'd4 .  d4 .  d#4 .  d4 .  c5 .  .  .  b4 .  a4 . ',
      'a#4 .  a4 .  g#4 .  g4 .  f4 .  e4 .  d#4 .  d4 . ',
      'a4 .  .  .  d5 .  .  .  a#4 .  a4 .  .  .  .  . '
    ],
    harm: [
      'd3 .  a3 .  d3 .  a3 .  d3 .  a#3 .  d3 .  a3 . ',
      'd3 .  a3 .  d3 .  a3 .  f3 .  c4 .  f3 .  c4 . ',
      'a#2 .  f3 .  a#2 .  f3 .  a2 .  e3 .  a2 .  e3 . ',
      'd3 .  f3 .  a3 .  d4 .  a3 .  f3 .  d3 .  a2 . '
    ],
    bass: [
      'd1 d1 .  d1 d1 .  d1 .  d1 d1 .  d1 d1 .  d1 . ',
      'd1 d1 .  d1 d1 .  d1 .  f1 f1 .  f1 f1 .  f1 . ',
      'a#1 a#1 .  a#1 a#1 .  a#1 .  a1 a1 .  a1 a1 .  a1 . ',
      'd1 d1 .  d1 d1 .  d1 .  a1 a1 a1 a1 d1 d1 d1 d1'
    ],
    drum: [
      'k . k h s . . h k . k h s . s .',
      'k . k h s . . h k . k h s . s .',
      'k . k h s . . h k . k h s . s .',
      'k . k h s . . h k k s s s s s s'
    ]
  },

  /* Финальный босс — «Хранитель Семени» */
  final: {
    bpm: 160,
    lead: [
      'c4 .  c4 .  c4 c4 .  d#4 c4 .  a#3 .  c4 .  .  . ',
      'c4 .  c4 .  c4 c4 .  d#4 f4 .  d#4 .  d4 .  c4 . ',
      'g4 .  g4 .  g#4 .  g4 .  f4 .  d#4 .  d4 .  c4 . ',
      'd#5 .  d5 .  c5 .  a#4 .  g#4 .  g4 .  f4 .  d#4 . ',
      'c5 .  .  .  g5 .  .  .  d#5 .  f5 .  g5 .  .  . ',
      'g#5 .  g5 .  f5 .  d#5 .  d5 .  c5 .  a#4 .  g#4 . ',
      'c5 c5 .  d#5 g5 .  c6 .  a#5 .  g5 .  f5 .  d#5 . ',
      'c5 .  .  .  .  .  .  .  g4 .  g#4 .  a#4 .  c5 . '
    ],
    harm: [
      'c3 g3 c4 g3 c3 g3 c4 g3 c3 g3 c4 g3 c3 g3 c4 g3',
      'c3 g3 c4 g3 c3 g3 c4 g3 f3 c4 f4 c4 f3 c4 f4 c4',
      'g3 d4 g4 d4 g3 d4 g4 d4 d#3 a#3 d#4 a#3 d#3 a#3 d#4 a#3',
      'g#3 d#4 g#4 d#4 g3 d4 g4 d4 c4 g4 c5 g4 c4 g4 c5 g4',
      'c4 d#4 g4 c5 g4 d#4 c4 d#4 g3 a#3 d4 g4 d4 a#3 g3 a#3',
      'g#3 c4 d#4 g#4 d#4 c4 g#3 c4 g3 a#3 d4 g4 d4 a#3 g3 b3',
      'c4 d#4 g4 c5 g4 d#4 c4 d#4 f3 g#3 c4 f4 c4 g#3 f3 g#3',
      'c4 g3 c4 d#4 g4 d#4 c4 g3 g3 b3 d4 g4 d4 b3 g3 b3'
    ],
    bass: [
      'c1 c1 .  c1 c2 .  c1 .  c1 c1 .  c1 c2 .  c1 . ',
      'c1 c1 .  c1 c2 .  c1 .  f1 f1 .  f1 f2 .  f1 . ',
      'g1 g1 .  g1 g2 .  g1 .  d#1 d#1 .  d#1 d#2 .  d#1 . ',
      'g#1 .  g#2 .  g1 .  g2 .  c2 .  c3 .  c2 .  g1 . ',
      'c1 c2 c1 c2 c1 c2 c1 c2 g1 g2 g1 g2 g1 g2 g1 g2',
      'g#1 g#2 g#1 g#2 g1 g2 g1 g2 c1 c2 c1 c2 c1 c2 c1 c2',
      'c1 c2 c1 c2 c1 c2 c1 c2 f1 f2 f1 f2 g1 g2 g1 g2',
      'c1 .  c2 .  c1 .  c2 .  g1 g1 g1 g1 c1 c1 c1 c1'
    ],
    drum: [
      'k . k h s . k h k . k h s . s s',
      'k . k h s . k h k . k h s . s s',
      'k . k h s . k h k . k h s . s s',
      'k . k h s . k h k k s s s s s s',
      'k h k h s h k h k h k h s h s s',
      'k h k h s h k h k h k h s h s s',
      'k h k h s h k h k h k h s h s s',
      'k h k h s h k h k k s s s s s s'
    ]
  },

  victory: {
    bpm: 140, loop: false,
    lead: [
      'c5 .  e5 .  g5 .  c6 .  .  .  g5 .  c6 .  .  . ',
      'a5 .  .  .  g5 .  .  .  e5 .  g5 .  c6 .  .  . '
    ],
    harm: [
      'c4 e4 g4 c5 e5 c5 g4 e4 c4 e4 g4 c5 g4 e4 c4 g3',
      'f4 a4 c5 f5 c5 a4 f4 a4 c4 e4 g4 c5 g4 e4 c4 . '
    ],
    bass: [
      'c2 .  c3 .  c2 .  c3 .  c2 .  c3 .  g1 .  g2 . ',
      'f1 .  f2 .  f1 .  f2 .  c2 .  c3 .  c2 .  c2 . '
    ],
    drum: [
      'k . h . s . h . k . k . s . s s',
      'k . h . s . h . k k s s s s s s'
    ]
  }
};

const Audio8 = {
  ctx: null, master: null, musicBus: null, sfxBus: null,
  muted: false, unlocked: false, pendingTrack: null,
  cur: null, curName: null, step: 0, nextTime: 0, timer: null,
  voices: {},
  musicVol: 0.32, sfxVol: 0.45,

  init() {
    ['cat_come', 'cat_kis', 'found'].forEach(n => {
      const a = new Audio('assets/sfx/' + n + '.mp3');
      a.preload = 'auto'; a.volume = 0.95;
      this.voices[n] = a;
    });
  },

  unlock() {
    if (this.unlocked) {
      if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.85;
      this.master.connect(this.ctx.destination);

      this.musicBus = this.ctx.createGain();
      this.musicBus.gain.value = this.musicVol;
      const delay = this.ctx.createDelay(1.0); delay.delayTime.value = 0.19;
      const fb = this.ctx.createGain(); fb.gain.value = 0.2;
      const wet = this.ctx.createGain(); wet.gain.value = 0.28;
      this.musicBus.connect(this.master);
      this.musicBus.connect(delay); delay.connect(fb); fb.connect(delay);
      delay.connect(wet); wet.connect(this.master);

      this.sfxBus = this.ctx.createGain();
      this.sfxBus.gain.value = this.sfxVol;
      this.sfxBus.connect(this.master);
      this.unlocked = true;
      if (this.pendingTrack) { const t = this.pendingTrack; this.pendingTrack = null; this.curName = null; this.play(t); }
    } catch (e) { /* нет аудио — играем молча */ }
  },

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.85;
    Object.keys(this.voices).forEach(k => { this.voices[k].muted = this.muted; });
    return this.muted;
  },

  /* ---------- голосовые фразы ---------- */
  voice(name) {
    const a = this.voices[name];
    if (!a || this.muted) return;
    try { a.currentTime = 0; const p = a.play(); if (p && p.catch) p.catch(() => {}); } catch (e) {}
  },

  /* ---------- примитивы SFX ---------- */
  tone(freq, dur, type, vol, slideTo, delay) {
    if (!this.ctx || this.muted) return;
    type = type || 'square'; vol = vol === undefined ? 0.3 : vol; delay = delay || 0;
    const t = this.ctx.currentTime + delay;
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(this.sfxBus);
    o.start(t); o.stop(t + dur + 0.02);
  },

  noise(dur, vol, freq, type, delay, sweepTo) {
    if (!this.ctx || this.muted) return;
    vol = vol === undefined ? 0.3 : vol; freq = freq || 1200; type = type || 'highpass'; delay = delay || 0;
    const t = this.ctx.currentTime + delay;
    const n = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buf = this.ctx.createBuffer(1, n, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource(); src.buffer = buf;
    const f = this.ctx.createBiquadFilter(); f.type = type; f.frequency.setValueAtTime(freq, t);
    if (sweepTo) f.frequency.exponentialRampToValueAtTime(sweepTo, t + dur);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f); f.connect(g); g.connect(this.sfxBus);
    src.start(t); src.stop(t + dur);
  },

  sfx: {},

  /* ---------- музыка ---------- */
  play(name) {
    if (this.curName === name) return;
    if (!this.unlocked) { this.pendingTrack = name; this.curName = name; return; }
    this.stop();
    const tr = TRACKS[name];
    if (!tr) return;
    this.curName = name;
    this.cur = {
      bpm: tr.bpm, loop: tr.loop !== false,
      lead: tr.lead.map(bar), harm: tr.harm.map(bar),
      bass: tr.bass.map(bar), drum: tr.drum.map(bar),
      bars: tr.lead.length
    };
    this.step = 0;
    this.nextTime = this.ctx.currentTime + 0.06;
    if (this.musicBus) this.musicBus.gain.setValueAtTime(this.musicVol, this.ctx.currentTime);
    this.timer = setInterval(() => this.scheduler(), 25);
  },

  stop() {
    if (this.timer) clearInterval(this.timer);
    this.timer = null; this.cur = null; this.curName = null;
  },

  fadeOutStop(ms) {
    ms = ms || 400;
    if (!this.ctx || !this.musicBus) { this.stop(); return; }
    const t = this.ctx.currentTime;
    const g = this.musicBus.gain;
    g.cancelScheduledValues(t);
    g.setValueAtTime(g.value, t);
    g.linearRampToValueAtTime(0.0001, t + ms / 1000);
    setTimeout(() => {
      this.stop();
      if (this.ctx) this.musicBus.gain.setValueAtTime(this.musicVol, this.ctx.currentTime);
    }, ms + 40);
  },

  scheduler() {
    if (!this.cur || !this.ctx) return;
    const spb = 60 / this.cur.bpm / 4;
    let guard = 0;
    while (this.nextTime < this.ctx.currentTime + 0.14 && guard++ < 64) {
      this.playStep(this.step, this.nextTime, spb);
      this.nextTime += spb;
      this.step++;
      const total = this.cur.bars * 16;
      if (this.step >= total) {
        if (this.cur.loop) this.step = 0;
        else { setTimeout(() => this.stop(), 900); return; }
      }
    }
  },

  mnote(freq, time, dur, type, vol, detune) {
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type; o.frequency.value = freq; o.detune.value = detune || 0;
    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(vol, time + 0.008);
    g.gain.setValueAtTime(vol, time + dur * 0.45);
    g.gain.exponentialRampToValueAtTime(0.0001, time + dur);
    o.connect(g); g.connect(this.musicBus);
    o.start(time); o.stop(time + dur + 0.02);
  },

  mnoise(time, dur, vol, freq) {
    const n = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buf = this.ctx.createBuffer(1, n, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let k = 0; k < n; k++) d[k] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource(); src.buffer = buf;
    const f = this.ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = freq;
    const g = this.ctx.createGain(); g.gain.setValueAtTime(vol, time);
    g.gain.exponentialRampToValueAtTime(0.0001, time + dur);
    src.connect(f); f.connect(g); g.connect(this.musicBus);
    src.start(time); src.stop(time + dur);
  },

  playStep(step, time, spb) {
    const c = this.cur;
    const b = Math.floor(step / 16) % c.bars, i = step % 16;
    const L = c.lead[b][i], H = c.harm[b][i], B = c.bass[b][i], D = c.drum[b][i];

    let f = noteFreq(L);
    if (f) {
      this.mnote(f, time, spb * 2.4, 'square', 0.20, 0);
      this.mnote(f, time, spb * 2.4, 'square', 0.075, 9);
    }
    f = noteFreq(H);
    if (f) this.mnote(f, time, spb * 1.1, 'square', 0.07, -6);
    f = noteFreq(B);
    if (f) {
      this.mnote(f, time, spb * 1.6, 'triangle', 0.30, 0);
      this.mnote(f, time, spb * 1.2, 'sine', 0.15, 0);
    }

    if (D === 'k') {
      const o = this.ctx.createOscillator(), g = this.ctx.createGain();
      o.type = 'sine'; o.frequency.setValueAtTime(160, time);
      o.frequency.exponentialRampToValueAtTime(42, time + 0.11);
      g.gain.setValueAtTime(0.40, time);
      g.gain.exponentialRampToValueAtTime(0.0001, time + 0.13);
      o.connect(g); g.connect(this.musicBus); o.start(time); o.stop(time + 0.15);
    }
    if (D === 's') this.mnoise(time, 0.085, 0.19, 1700);
    if (D === 'h') this.mnoise(time, 0.028, 0.07, 6500);
  }
};

/* ---------- Каталог звуковых эффектов ---------- */
Audio8.sfx = {
  jump()    { Audio8.tone(320, 0.14, 'square', 0.22, 620); },
  land()    { Audio8.noise(0.05, 0.14, 400, 'lowpass'); },
  pistol()  { Audio8.tone(900, 0.07, 'square', 0.22, 180); Audio8.noise(0.06, 0.18, 2200); },
  rifle()   { Audio8.tone(760, 0.05, 'square', 0.16, 220); Audio8.noise(0.045, 0.14, 2600); },
  shotgun() { Audio8.noise(0.22, 0.32, 1200, 'lowpass', 0, 200); Audio8.tone(200, 0.18, 'square', 0.18, 60); },
  laser()   { Audio8.tone(1500, 0.16, 'sawtooth', 0.16, 300); Audio8.tone(2200, 0.1, 'square', 0.07, 500); },
  flame()   { Audio8.noise(0.14, 0.11, 700, 'bandpass'); },
  swing()   { Audio8.noise(0.12, 0.14, 900, 'bandpass', 0, 2600); },
  sword()   { Audio8.tone(700, 0.1, 'sawtooth', 0.14, 1800); Audio8.noise(0.13, 0.14, 1500, 'bandpass', 0, 3400); },
  hit()     { Audio8.tone(180, 0.07, 'square', 0.22, 90); Audio8.noise(0.05, 0.14, 800); },
  kill()    { Audio8.tone(420, 0.1, 'square', 0.18, 80); Audio8.noise(0.18, 0.18, 900, 'lowpass', 0.03, 200); },
  explode() { Audio8.noise(0.42, 0.38, 1400, 'lowpass', 0, 90); Audio8.tone(120, 0.35, 'square', 0.2, 35); },
  hurt()    { Audio8.tone(300, 0.18, 'sawtooth', 0.26, 110); Audio8.tone(150, 0.22, 'square', 0.15, 70, 0.04); },
  heart()   { Audio8.tone(660, 0.09, 'square', 0.2); Audio8.tone(880, 0.09, 'square', 0.2, null, 0.09); Audio8.tone(1320, 0.16, 'square', 0.2, null, 0.18); },
  pickup()  { Audio8.tone(880, 0.06, 'square', 0.18); Audio8.tone(1320, 0.1, 'square', 0.18, null, 0.06); },
  meow()    { Audio8.tone(680, 0.12, 'sine', 0.16, 980); Audio8.tone(900, 0.16, 'sine', 0.11, 520, 0.12); },
  select()  { Audio8.tone(520, 0.05, 'square', 0.16); },
  confirm() { Audio8.tone(520, 0.06, 'square', 0.2); Audio8.tone(780, 0.12, 'square', 0.2, null, 0.06); },
  roar()    { Audio8.tone(90, 0.7, 'sawtooth', 0.28, 45); Audio8.noise(0.7, 0.2, 500, 'lowpass', 0, 120); },
  splat()   { Audio8.noise(0.16, 0.2, 500, 'lowpass', 0, 1400); Audio8.tone(240, 0.1, 'sine', 0.12, 120); },
  bossHit() { Audio8.tone(260, 0.09, 'square', 0.24, 130); Audio8.noise(0.09, 0.18, 1200); },
  levelUp() { [523, 659, 784, 1047].forEach((f, i) => Audio8.tone(f, 0.14, 'square', 0.2, null, i * 0.08)); },
  death()   { [440, 392, 330, 262, 196].forEach((f, i) => Audio8.tone(f, 0.22, 'square', 0.2, null, i * 0.14)); },
  alarm()   { Audio8.tone(520, 0.3, 'sawtooth', 0.13, 300); },
  type()    { Audio8.tone(1200, 0.02, 'square', 0.05); }
};
