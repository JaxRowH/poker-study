// Cards are 0..51: rank = c>>2 (0 is a deuce, 12 an ace), suit = c&3.
// Starting hands are 0..168: row*13+col on the usual grid, aces first, suited above the diagonal.
const RK = '23456789TJQKA', POS = ['UTG', 'UTG1', 'LJ', 'HJ', 'CO', 'BTN', 'SB', 'BB'];
const handName = i => { const r = i / 13 | 0, c = i % 13, h = RK[12 - Math.min(r, c)], l = RK[12 - Math.max(r, c)]; return r === c ? h + l : h + l + (r < c ? 's' : 'o'); };
const HANDS = Array.from({ length: 169 }, (_, i) => handName(i));
const combos = i => i % 14 === 0 ? 6 : (i / 13 | 0) < i % 13 ? 4 : 12;
const handOf = (a, b) => { const x = 12 - Math.max(a >> 2, b >> 2), y = 12 - Math.min(a >> 2, b >> 2); return (a & 3) === (b & 3) ? x * 13 + y : y * 13 + x; };
const pct = f => f.reduce((s, x, i) => s + x * combos(i), 0) / 1326;

// "77+, A5s-A2s, KTo+:40" -> 169 frequencies, where :40 means 40% of the time
function parseRange(str) {
  const out = Array(169).fill(0);
  for (const tok of (str || '').split(',').map(s => s.trim()).filter(Boolean)) {
    const m = tok.match(/^([2-9TJQKA])([2-9TJQKA])([so]?)(\+|-([2-9TJQKA])([2-9TJQKA])\3)?(?::(\d+))?$/);
    if (!m) throw Error('Bad range token: ' + tok);
    const [h, l] = [RK.indexOf(m[1]), RK.indexOf(m[2])], pair = h === l;
    if (pair ? m[3] : !m[3] || l > h) throw Error('Bad range token: ' + tok);
    let lo = l, hi = l;
    if (m[4] === '+') hi = pair ? 12 : h - 1;
    else if (m[4]) { lo = RK.indexOf(m[6]); if (lo > l || (!pair && m[5] !== m[1])) throw Error('Bad range token: ' + tok); }
    for (let k = lo; k <= hi; k++) out[HANDS.indexOf(pair ? RK[k] + RK[k] : RK[h] + RK[k] + m[3])] = (m[7] ?? 100) / 100;
  }
  return out;
}

const straightHigh = m => { for (let h = 12; h > 3; h--) if ((m >> (h - 4) & 31) === 31) return h; return (m & 0x100f) === 0x100f ? 3 : -1; };
// Higher is better. score >> 20 is the category: 0 high card, 1 pair, 2 two pair, 3 trips, 4 straight, 5 flush, 6 full house, 7 quads, 8 straight flush
function score(cs) {
  const n = new Uint8Array(13), sm = [0, 0, 0, 0], sc = [0, 0, 0, 0]; let mask = 0;
  for (const c of cs) { n[c >> 2]++; mask |= 1 << (c >> 2); sm[c & 3] |= 1 << (c >> 2); sc[c & 3]++; }
  const f = sc.findIndex(x => x > 4);
  if (f >= 0) { const s = straightHigh(sm[f]); if (s >= 0) return 8 << 20 | s; }
  let q = -1, t = -1, t2 = -1, p = -1, p2 = -1;
  for (let r = 12; r >= 0; r--) {
    if (n[r] === 4) q = r; else if (n[r] === 3) { if (t < 0) t = r; else if (t2 < 0) t2 = r; } else if (n[r] === 2) { if (p < 0) p = r; else if (p2 < 0) p2 = r; }
  }
  const kick = (m, k, not1 = -1, not2 = -1) => { let v = 0; for (let r = 12; r >= 0 && k; r--) if (m >> r & 1 && r !== not1 && r !== not2) { v = v << 4 | r; k--; } return v; };
  if (q >= 0) return 7 << 20 | q << 4 | kick(mask, 1, q);
  if (t >= 0 && Math.max(p, t2) >= 0) return 6 << 20 | t << 4 | Math.max(p, t2);
  if (f >= 0) return 5 << 20 | kick(sm[f], 5);
  const s = straightHigh(mask); if (s >= 0) return 4 << 20 | s;
  if (t >= 0) return 3 << 20 | t << 8 | kick(mask, 2, t);
  if (p2 >= 0) return 2 << 20 | p << 8 | p2 << 4 | kick(mask, 1, p, p2);
  if (p >= 0) return 1 << 20 | p << 12 | kick(mask, 3, p);
  return kick(mask, 5);
}
if (typeof module !== 'undefined') module.exports = { RK, POS, HANDS, combos, handOf, pct, parseRange, straightHigh, score };
