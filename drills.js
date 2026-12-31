if (typeof require !== 'undefined') Object.assign(globalThis, require('./data.js'));

const pick = a => a[Math.random() * a.length | 0];
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const DECK = Array.from({ length: 52 }, (_, i) => i);
const suitMax = b => Math.max(...[0, 1, 2, 3].map(s => b.filter(c => (c & 3) === s).length));
const rankMask = b => b.reduce((m, c) => m | 1 << (c >> 2), 0);
const bits = m => { let n = 0; for (; m; m &= m - 1) n++; return n; };
const windows = [0x100f, ...Array.from({ length: 9 }, (_, i) => 31 << i)];
// Most distinct ranks inside any five-card straight
const connect = b => Math.max(...windows.map(w => bits(w & rankMask(b))));
const paired = b => bits(rankMask(b)) < b.length;
const wet = b => !paired(b) && suitMax(b) === 2 && connect(b) === 3;
const dry = b => !paired(b) && suitMax(b) === 1 && connect(b) < 3 && Math.max(...b.map(c => c >> 2)) >= 9;

const straightOuts = (hole, board) => Array.from({ length: 13 }, (_, r) => r).filter(r => straightHigh(rankMask([...hole, ...board]) | 1 << r) >= 0 && straightHigh(rankMask(board) | 1 << r) < 0).length;
// Puts a hand in one of the flow chart types, or null when it is too close to call, so drills never ask about it.
function classify(hole, board, multi) {
  const all = [...hole, ...board], cat = score(all) >> 20, river = board.length === 5, bp = paired(board);
  const br = [...new Set(board.map(c => c >> 2))].sort((a, b) => b - a), [x, y] = hole.map(c => c >> 2).sort((a, b) => b - a);
  const flushBoard = suitMax(board) >= 3, my = [0, 1, 2, 3].map(s => [hole.filter(c => (c & 3) === s).length, board.filter(c => (c & 3) === s).length]);
  if (connect(board) > 3 || suitMax(board) > 3) return null;
  if (cat >= 4) return board.length === 5 && score(all) === score(board) ? null : 'CPFS';
  if (cat === 3) return flushBoard || (bp && x !== y && Math.max(x, y) < 6) ? null : 'CPFS';
  if (cat === 2 && !bp) return flushBoard || x === y || !br.includes(x) || !br.includes(y) ? null : 'CPFS';
  const mine = x === y ? x : br.includes(x) ? x : br.includes(y) ? y : -1;
  if (cat === 2 && bp && mine < 0) return null;
  const fd = !river && my.some(([h, b]) => h === 2 && b === 2);
  if (!river && flushBoard && my.some(([h, b]) => h === 1 && b === 3)) return null;
  const outs = river ? 0 : straightOuts(hole, board);
  if (mine >= 0) {
    if (fd || outs) return null;
    if (bp) return mine > br[0] ? null : mine === br[0] ? null : 'SDV';
    if (x === y) return x > br[0] ? (multi && x < 9 ? null : 'THICK') : x > br[1] ? 'THIN' : 'SDV';
    const k = mine === x ? y : x;
    if (mine === br[0]) { const better = Array.from({ length: 13 }, (_, r) => r).filter(r => r > k && !br.includes(r)).length; return better <= (multi ? 0 : 1) ? 'THICK' : better >= 4 ? 'THIN' : null; }
    return mine === br[1] ? 'THIN' : 'SDV';
  }
  if (fd) return multi ? (hole.some(c => c >> 2 >= 10) || outs ? 'HE DRAWS' : null) : 'DRAWS';
  if (outs && flushBoard) return null;
  if (outs) return multi ? (outs > 1 ? 'HE DRAWS' : 'LE DRAWS') : 'DRAWS';
  if (x === 12) return 'SDV';
  return x <= 10 && !(x > br[0]) ? 'AIR' : null;
}

function dealBoard(n, ok) { for (;;) { const b = shuffle(DECK).slice(0, n); if (ok(b)) return b; } }
// Finds a hand of the wanted type that is actually in the preflop range
function dealHand(board, range, type, multi) {
  const rest = shuffle(DECK.filter(c => !board.includes(c)));
  for (let i = 1; i < rest.length; i++) for (let j = 0; j < i; j++) { const h = [rest[i], rest[j]]; if (range[handOf(...h)] > 0 && classify(h, board, multi) === type) return h; }
  return null;
}
const CARD = c => RK[c >> 2] + '♣♦♥♠'[c & 3];
const typeStep = t => { const opts = t.includes(' ') || t === 'LE DRAWS' ? ['CPFS', 'THICK', 'THIN', 'SDV', 'HE DRAWS', 'LE DRAWS', 'AIR'] : ['CPFS', 'THICK', 'THIN', 'SDV', 'DRAWS', 'AIR']; return { skill: 'Naming your hand type', q: 'What type of hand do you have?', opts: opts.map(o => HANDTYPES[o][0]), ok: [HANDTYPES[t][0]], why: `${HANDTYPES[t][0]}. ${HANDTYPES[t][1]}` }; };
const planStep = (flow, branch, type, over, why) => { const f = FLOWS.find(x => x.id === flow), ok = flowAnswers(flow, branch, type, over); return { skill: f.name + ': choosing the play', q: 'What’s your plan?', opts: Object.keys(f.b[branch]).map(a => ACTS[a]), ok: ok.map(a => ACTS[a]), why: `The chart says ${ok.map(a => ACTS[a].toLowerCase()).join(' or ')} with ${HANDTYPES[type][0].toLowerCase()} here.${why || ''}` }; };

const flowSrc = id => { const f = FLOWS.find(x => x.id === id); return `${f.src.url.slice(-11)} ${f.at / 60 | 0}:${String(f.at % 60).padStart(2, '0')}`; };
// Two cards of the hand at this grid position, in random suits
const dealCards = i => { const r = i / 13 | 0, c = i % 13, s1 = Math.random() * 4 | 0, s2 = r < c ? s1 : (s1 + 1 + (Math.random() * 3 | 0)) % 4; return [(12 - Math.min(r, c)) << 2 | s1, (12 - Math.max(r, c)) << 2 | s2]; };

const GEN = {
  spots() {
    const s = pick(SPOTS), [ok, [range, why]] = pick(Object.entries(s.a)), f = parseRange(range), i = pick(HANDS.map((_, i) => i).filter(i => f[i]));
    return { src: s.src, hole: dealCards(i), lines: s.lines, steps: [{ skill: 'Preflop: ' + s.name.toLowerCase(), q: `${HANDS[i]}: what do you do?`, opts: s.opts, ok: ok.split('|'), why }] };
  },
  facing() {
    for (;;) {
      const flow = pick(['flop', 'turn', 'river']), branch = pick(['Strong', 'Weak']), over = Math.random() < .5, n = { flop: 3, turn: 4, river: 5 }[flow];
      const early = branch === 'Strong' && Math.random() < .5, range = getChart(100, 'BB', early ? 'UTG' : 'BTN').f.c;
      const type = pick(flow === 'river' ? ['CPFS', 'THICK', 'THIN', 'SDV', 'AIR'] : ['CPFS', 'THICK', 'THIN', 'SDV', 'DRAWS', 'AIR']);
      if (!flowAnswers(flow, branch, type, over).length) continue;
      const board = dealBoard(n, b => !paired(b) && suitMax(b) < 3 && connect(b) < 4 && (branch === 'Strong' || wet(b.slice(0, 3)))), hole = dealHand(board, range, type);
      // He sometimes raises flush draw plus straight draw into a strong bet, so there is no single answer
      if (!hole || (flow === 'flop' && branch === 'Strong' && type === 'DRAWS' && hole[0] % 4 === hole[1] % 4 && board.filter(c => c % 4 === hole[0] % 4).length === 2 && straightOuts(hole, board))) continue;
      const big = branch === 'Strong', s1 = big ? pick(['75% pot', 'full pot']) : pick(['25% pot', '33% pot']), lines = [early ? 'UTG opens, the CO and BTN call, and you call in the BB. Four players see the flop.' : 'BTN opens and you call in the BB. Heads-up.', `Flop: you check, they bet ${s1}.${early ? ' The others fold.' : ''}`];
      if (n > 3) lines[1] += ' You call.', lines.push(n === 4 ? 'Turn: it’s your turn to act.' : `Turn: you check, they bet ${big ? '80% pot' : 'exactly double their flop bet'}. You call.`);
      if (n === 5) lines.push('River: it’s your turn to act.');
      const tells = [early && 'a UTG open', early && 'betting into three players', big ? 'a big flop bet' : 'a small bet on a wet board', !big && 'wide button against big blind ranges', n === 5 && (big ? 'a big second bet' : 'a turn bet exactly double the flop bet')].filter(Boolean);
      return { flow, src: flowSrc(flow), hole, board, lines, tag: over ? 'This player bluffs too much on later streets.' : 'This player bluffs too little on later streets.', steps: [
        { skill: 'Reading their range', q: 'Is their range strong or weak?', opts: ['Strong', 'Weak'], ok: [branch], why: `${branch}. The clues: ${tells.join(', ')}.` }, typeStep(type), planStep(flow, branch, type, over)] };
    }
  },
  checked() {
    for (;;) {
      const branch = pick(['Likely, capped', 'Likely, not capped', 'Unlikely']), type = pick(['CPFS', 'THICK', 'THIN', 'SDV', 'DRAWS', 'AIR']);
      if (branch === 'Likely, not capped' && type === 'SDV') continue; // depends on blockers, so the chart has no single answer
      const board = dealBoard(4, b => {
        const f = b.slice(0, 3), t = b[3] >> 2, top = Math.max(...f.map(c => c >> 2)), low = Math.min(...f.map(c => c >> 2));
        if (paired(f) || suitMax(f) > 2 || top > 10 || top < 7 || connect(b) > 3) return false;
        if (branch === 'Unlikely') return suitMax(b) === 3 ? !paired(b) && t < 11 : paired(b) && t !== low;
        if (paired(b) || suitMax(b) > 2) return false;
        return branch === 'Likely, capped' ? t < low && connect(b) === connect(f) : t >= 11;
      }), hole = dealHand(board, getChart(100, 'BB', 'BTN').f.c, type);
      if (!hole) continue;
      const why = { 'Likely, capped': 'The turn changes nothing, so they feel safe betting, and they would have bet their best hands on the flop.', 'Likely, not capped': 'An ace or king is a card they like to bet, and they checked plenty of those hands on the flop.', Unlikely: suitMax(board) === 3 ? 'The turn completes a flush, which slows them down.' : 'The turn pairs a big flop card, which slows them down.' }[branch];
      return { flow: 'checked', src: flowSrc('checked'), hole, board, lines: ['BTN opens and you call in the BB. Heads-up.', 'Flop: you check, they check back.', 'Turn: it’s your turn to act.'], steps: [
        { skill: 'Will they bet the turn?', q: 'If you check, will they bet? And is their range capped?', opts: ['Likely, capped', 'Likely, not capped', 'Unlikely'], ok: [branch], why }, typeStep(type), planStep('checked', branch, type)] };
    }
  },
  multiway() {
    for (;;) {
      const branch = pick(['Yes', 'No']), type = pick(['CPFS', 'THICK', 'THIN', 'SDV', 'HE DRAWS', 'LE DRAWS', 'AIR']);
      if (!flowAnswers('multiway', branch, type).length) continue;
      const hero = branch === 'Yes' ? 'HJ' : pick(['CO', 'BTN']), board = dealBoard(3, branch === 'Yes' ? wet : dry), hole = dealHand(board, parseRange(hero === 'BTN' ? BTNOPEN : HJOPEN), type, true);
      if (!hole) continue;
      const callers = { HJ: 'The CO, BTN and BB call', CO: 'The BTN, SB and BB call', BTN: 'The SB and BB call' }[hero], behind = { HJ: 'two players', CO: 'one player', BTN: 'nobody' }[hero];
      const t = typeStep(type); t.opts = ['CPFS', 'THICK', 'THIN', 'SDV', 'HE DRAWS', 'LE DRAWS', 'AIR'].map(o => HANDTYPES[o][0]);
      return { flow: 'multiway', src: flowSrc('multiway'), hole, board, lines: [`You raise in the ${hero}. ${callers}.`, 'Flop: they check to you.'], steps: [
        { skill: 'Will someone bet if you check?', q: 'If you check, is someone likely to bet?', opts: ['Yes', 'No'], ok: [branch], why: `${branch}. The board is ${branch === 'Yes' ? 'wet and likely to change' : 'dry and rarely changes'}, with ${behind} behind you.` }, t, planStep('multiway', branch, type)] };
    }
  },
  reads() { const [q, opts, ok, why, at] = pick(READS); return { flow: 'multiway', src: 'gxnkA5P-Gvw ' + at, lines: [q], steps: [{ skill: 'Multiway reads', q: 'What’s best?', opts: shuffle(opts), ok: [opts[ok]], why }] }; },
  math() {
    for (;;) {
      const board = dealBoard(4, b => !paired(b) && suitMax(b) < 3 && connect(b) < 4), hole = dealHand(board, getChart(100, 'BB', 'BTN').f.c, 'DRAWS'), rest = board.concat(hole || []);
      if (!hole) continue;
      const top = Math.max(...board.map(c => c >> 2)), vs = shuffle(DECK.filter(c => !rest.includes(c))), a = vs.find(c => c >> 2 === top), v = [a, vs.find(c => c >> 2 !== top && !board.some(b => b >> 2 === c >> 2) && c >> 2 > 6)];
      if (a === undefined || v[1] === undefined) continue;
      const cards = DECK.filter(c => ![...rest, ...v].includes(c)), res = cards.map(c => Math.sign(score([...hole, ...board, c]) - score([...v, ...board, c])));
      if (res.includes(0)) continue;
      const outs = res.filter(r => r > 0).length, pot = pick([12, 20, 30, 40]), bet = Math.round(pot * pick([.25, .33, .5, .75, 1])), eq = outs / 44, need = bet / (pot + 2 * bet), ev = eq * (pot + bet) - (1 - eq) * bet;
      if (outs < 3 || Math.abs(eq - need) < .02) continue;
      const opts = [...new Set([outs, outs + 3, Math.max(1, outs - 3), outs + 6])].sort((p, q) => p - q);
      return { hole, board, villain: v, lines: [`Pot is ${pot}bb. They bet ${bet}bb all-in on the turn.`], steps: [
        { skill: 'Counting outs', q: 'How many river cards win for you?', opts: opts.map(String), ok: [String(outs)], why: `${outs} of the 44 unseen cards win: ${cards.filter((_, i) => res[i] > 0).map(CARD).join(' ')}. That is ${(eq * 100).toFixed(0)}% equity.` },
        { skill: 'Pot odds', q: 'Call or fold?', opts: ['Call', 'Fold'], ok: [ev > 0 ? 'Call' : 'Fold'], why: `You need ${bet} ÷ (${pot} + ${bet} + ${bet}) = ${(need * 100).toFixed(0)}% and you have ${(eq * 100).toFixed(0)}%. Calling is worth ${ev > 0 ? '+' : ''}${ev.toFixed(1)}bb on average.` }] };
    }
  },
  preflop(bb, spot) {
    for (;;) {
      const s = bb || pick(STACKS).bb, hero = pick(POS), h = POS.indexOf(hero), villain = pick([null, ...POS.filter(p => p !== hero)]), chart = getChart(s, hero, villain);
      if (!chart || (spot && chart.spot.replace('all-in', 'open') !== spot)) continue;
      const main = i => ['a', 'r', 'c', 'f'].reduce((m, k) => (chart.f[k]?.[i] || 0) > (chart.f[m]?.[i] || 0) ? k : m, 'f');
      const near = i => [i - 13, i + 13, i % 13 ? i - 1 : -1, i % 13 < 12 ? i + 1 : -1].filter(j => j >= 0 && j < 169 && chart.mask[j]);
      const legal = HANDS.map((_, i) => i).filter(i => chart.mask[i]), edge = legal.filter(i => near(i).some(j => main(j) !== main(i)));
      const i = pick(Math.random() < .7 && edge.length ? edge : legal), keys = ['f', 'c', 'r', 'a'].filter(k => chart.f[k]), freq = k => chart.f[k][i];
      return { hole: dealCards(i), hand: i, chart, link: [s, hero, villain], lines: [`${s}bb ${STACKS.find(x => x.bb === s).fmt.toLowerCase()}, 8 players.`, `${chart.title}.`], steps: [
        { skill: `Preflop ${s}bb: ${chart.spot.toLowerCase()}`, q: `${HANDS[i]}: what do you do?`, opts: keys.map(k => chart.names[k]), ok: keys.filter(k => freq(k) >= .2).map(k => chart.names[k]), why: `${HANDS[i]}: ${keys.filter(k => freq(k) > .001).sort((p, q) => freq(q) - freq(p)).map(k => `${chart.names[k].toLowerCase()} ${Math.round(freq(k) * 100)}%`).join(', ')}.` }] };
    }
  } };
if (typeof module !== 'undefined') module.exports = { GEN, classify };
