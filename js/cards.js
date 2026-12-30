// Card data. Row: id bonus points paws ability cost
// Bonus: A pebble, B dewdrop, C leaf, D maple, E slate ("A2" = double), copy, none. Cost R = lotus.
const RAW = `
1-01 A 0 0 - B1D2|1-02 A 0 1 - C2E2|1-03 A 0 0 TURN B3D2|1-04 A 0 0 MATCH D3|1-05 A 1 0 - B1C1E3|1-06 B 0 0 - C1E2|1-07 B 0 1 - A2D2|1-08 B 0 0 TURN C3E2|1-09 B 0 0 MATCH E3|1-10 B 1 0 - A3C1D1|1-11 C 0 0 - A2D1|1-12 C 0 1 - B2E2|1-13 C 0 0 TURN A2D3|1-14 C 0 0 MATCH A3|1-15 C 1 0 - B3D1E1|1-16 D 0 0 - B2E1|1-17 D 0 1 - A2C2|1-18 D 0 0 TURN B2E3|1-19 D 0 0 MATCH B3|1-20 D 1 0 - A1C3E1|1-21 E 0 0 - A1C2|1-22 E 0 1 - B2D2|1-23 E 0 0 TURN A3C2|1-24 E 0 0 MATCH C3|1-25 E 1 0 - A1B1D3|1-26 copy 0 1 COPY C3E2|1-27 copy 1 0 COPY B5|1-28 copy 1 0 COPY A2D3R1|1-29 none 2 0 - A2D4|1-30 copy 0 0 COPY+FAVOUR B2C1E1
2-01 A 1 2 - B4D2R1|2-02 A 2 0 STEAL C3E3R1|2-03 A 1 0 FAVOUR B2C2D2|2-04 A2 1 0 - D4E2|2-05 B 1 2 - C4E2R1|2-06 B 2 0 STEAL A3D3R1|2-07 B 1 0 FAVOUR C2D2E2|2-08 B2 1 0 - A2E4|2-09 C 1 2 - A2D4R1|2-10 C 2 0 STEAL B3E3R1|2-11 C 1 0 FAVOUR A2D2E2|2-12 C2 1 0 - A4B2|2-13 D 1 2 - B2E4R1|2-14 D 2 0 STEAL A3C3R1|2-15 D 1 0 FAVOUR A2B2E2|2-16 D2 1 0 - B4C2|2-17 E 1 2 - A4C2R1|2-18 E 2 0 STEAL B3D3R1|2-19 E 1 0 FAVOUR A2B2C2|2-20 E2 1 0 - C4D2|2-21 copy 1 1 COPY A4B2R1|2-22 copy 2 0 COPY+TURN C2D5R1|2-23 copy 0 2 COPY A3E4|2-24 none 4 0 - B5D2
3-01 A 5 0 - A4C3D3R1|3-02 A 2 2 - B5E3|3-03 B 5 0 - B4D3E3R1|3-04 B 2 2 - A3C5|3-05 C 5 0 - A3C4E3R1|3-06 C 2 2 - B3D5|3-07 D 5 0 - A3B3D4R1|3-08 D 2 2 - C3E5|3-09 E 5 0 - B3C3E4R1|3-10 E 2 2 - A5D3|3-11 copy 2 2 COPY+STEAL A4C4R1|3-12 copy 4 0 COPY B5E3R1|3-13 none 5 1 - D7`;

export const BASIC = ['A', 'B', 'C', 'D', 'E'];
export const KINDS = [...BASIC, 'R', 'W'];
export const TOKEN = {
  A: { name: 'Pebble', many: 'pebbles', col: '#e8dfc9' }, B: { name: 'Dewdrop', many: 'dewdrops', col: '#3f93c4' },
  C: { name: 'Leaf', many: 'leaves', col: '#5d9e3f' }, D: { name: 'Maple', many: 'maples', col: '#cf4a30' },
  E: { name: 'Slate', many: 'slates', col: '#484b57' }, R: { name: 'Lotus', many: 'lotuses', col: '#e88fb0' },
  W: { name: 'Koi', many: 'koi', col: '#eeae2c' },
};
const ANIMAL = {
  1: { A: 'hare', B: 'tit', C: 'frog', D: 'squirrel', E: 'mouse', copy: 'snail', none: 'bee' },
  2: { A: 'snowyowl', B: 'otter', C: 'turtle', D: 'fox', E: 'badger', copy: 'butterfly', none: 'hamster' },
  3: { A: 'wolf', B: 'heron', C: 'snake', D: 'stag', E: 'raven', copy: 'peacock', none: 'bear' },
};
export const NAMES = { hare: 'Hare', tit: 'Blue tit', frog: 'Frog', squirrel: 'Squirrel', mouse: 'Mouse', snail: 'Snail', bee: 'Bee',
  snowyowl: 'Snowy owl', otter: 'Otter', turtle: 'Turtle', fox: 'Fox', badger: 'Badger', butterfly: 'Butterfly', hamster: 'Hamster',
  wolf: 'White wolf', heron: 'Heron', snake: 'Grass snake', stag: 'Stag', raven: 'Raven', peacock: 'Peacock', bear: 'Bear',
  magpie: 'Magpie', cat: 'Cat', owl: 'Owl', toad: 'Toad' };

export const CARDS = {};
for (const row of RAW.trim().split(/[|\n]/)) {
  const [id, b, pts, paws, ab, cost] = row.trim().split(' ');
  const bonus = b.length === 2 ? b[0] : b, c = {};
  for (const m of cost.matchAll(/([A-ER])(\d)/g)) if (+m[2]) c[m[1]] = +m[2];
  CARDS[id] = { id, level: +id[0], bonus, n: b.length === 2 ? 2 : bonus === 'none' ? 0 : 1, pts: +pts, paws: +paws, ab: ab === '-' ? [] : ab.split('+'), cost: c, animal: ANIMAL[id[0]][bonus] };
}
export const ELDERS = {
  'M-1': { id: 'M-1', pts: 3, ab: ['STEAL'], animal: 'magpie' }, 'M-2': { id: 'M-2', pts: 1, ab: ['TURN'], animal: 'cat' },
  'M-3': { id: 'M-3', pts: 3, ab: ['FAVOUR'], animal: 'owl' }, 'M-4': { id: 'M-4', pts: 4, ab: [], animal: 'toad' },
};
export const ABILITY = {
  TURN: ['Extra turn', 'Take another turn after this one.'], COPY: ['Mimic', 'Joins one of your colours and counts as that colour.'],
  MATCH: ['Forage', 'Take one matching token from the pond.'], FAVOUR: ['Acorn', 'Gain one acorn.'],
  STEAL: ['Pilfer', 'Take one token from your rival (not a koi).'],
};
