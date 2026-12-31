const $ = s => document.querySelector(s), app = $('#app');
const COLOR = { a: 'var(--a)', r: 'var(--r)', c: 'var(--c)', f: 'var(--f)' };
const load = () => { try { return JSON.parse(localStorage.pokerStudy) || {}; } catch { return {}; } };
let stats = load(); // { skill: [right, total, drill id, stack] }
const lib = { bb: 100, hero: 'BTN', villain: null, hand: 0 }, tr = { bb: 0, spot: '' };
const press = (on, attrs, text) => `<button aria-pressed="${on}" ${attrs}>${text}</button>`;
const p100 = x => (x * 100).toFixed(x && x < .1 ? 1 : 0) + '%';

function matrix(chart, sel) {
  return `<div class="grid" role="group" aria-label="Starting hands">${HANDS.map((h, i) => {
    let at = 0; const parts = ['a', 'r', 'c', 'f'].filter(k => chart.f[k]?.[i]), stops = parts.map(k => `${COLOR[k]} ${at}% ${at += chart.f[k][i] * 100}%`);
    return `<button data-hand="${i}" class="${chart.mask[i] ? '' : 'off '}${i === sel ? 'sel' : ''}" style="background:${chart.mask[i] ? `linear-gradient(90deg,${stops})` : 'var(--off)'}" aria-label="${h}: ${parts.map(k => chart.names[k] + ' ' + p100(chart.f[k][i])).join(', ') || 'not opened'}">${h}</button>`;
  }).join('')}</div>`;
}
const bars = (chart, get) => `<div class="bars">${['a', 'r', 'c', 'f'].filter(k => chart.f[k]).map(k => { const v = get(chart.f[k]); return `<div><span>${chart.names[k]}</span><i style="width:${v * 100}%;background:${COLOR[k]}"></i><span>${p100(v)}</span></div>`; }).join('')}</div>`;
const handPanel = chart => `<h3>${HANDS[lib.hand]}</h3>${chart.mask[lib.hand] ? bars(chart, f => f[lib.hand]) : '<p class="mute">You would not have opened this hand.</p>'}`;

function ranges() {
  if (lib.hero === 'BB' && !lib.villain) lib.villain = 'BTN';
  let chart = getChart(lib.bb, lib.hero, lib.villain); if (!chart) { lib.villain = null; chart = getChart(lib.bb, lib.hero, null); }
  const h = POS.indexOf(lib.hero), short = lib.bb <= 15, total = pct(chart.mask);
  const seat = (p, i) => { const word = i < h ? (short ? 'All-in' : 'Opens') : i > h && !short ? (lib.bb === 25 ? 'All-in' : '3-bets') : '';
    return `<div class="seat ${i === h ? 'me' : ''}">${press(i === h, `data-hero="${p}"`, p)}${word ? press(lib.villain === p, `data-villain="${p}" aria-label="${p} ${word}"`, word) : `<small>${i === h ? 'You' : ''}</small>`}</div>`; };
  app.innerHTML = `<h1>Preflop ranges</h1><p class="mute">Pick a stack and your seat. Then press what another player did, or leave it if everyone folded to you.</p>
  ${['Tournament', 'Cash'].map(f => `<div class="row"><span>${f === 'Cash' ? 'Cash, no ante' : 'Tournament, 1bb ante'}</span>${STACKS.filter(s => s.fmt === f).map(s => press(s.bb === lib.bb, `data-bb="${s.bb}"`, s.bb + 'bb')).join('')}</div>`).join('')}
  <div class="seats">${POS.map(seat).join('')}</div>
  <div class="lib"><div>${matrix(chart, lib.hand)}</div><div><h2 style="margin-top:0">${chart.title}</h2>${bars(chart, f => pct(f) / total)}
  <div id="hand">${handPanel(chart)}</div><button class="go" data-train="1">Practice ${lib.bb}bb hands</button>
  <p class="mute" style="margin-top:16px">${chart.note} ${chart.solved ? 'Calculated push/fold equilibrium. It assumes one caller at most and ignores payouts.' : 'Approximate: written by hand to follow typical solver ranges, not a solver run.'}</p></div></div>`;
  app.querySelectorAll('[data-hand]').forEach(b => b.onmouseenter = b.onfocus = b.onclick = () => { lib.hand = +b.dataset.hand; app.querySelector('.sel')?.classList.remove('sel'); b.classList.add('sel'); $('#hand').innerHTML = handPanel(chart); });
}

// 'preflop' drills the solver-style charts, so it opens from the Ranges page and stays off the Drills list
const DRILLS = { spots: ['Preflop', 'His opens, re-raises, calls and folds, based on who you’re up against.'], preflop: ['GTO range trainer', ''], facing: ['Facing bets as the caller', 'Read their range, name your hand, choose the play. Flop, turn and river.'], checked: ['Turn after a checked flop', 'Will they bet if you check, and are they capped?'], multiway: ['Multiway as the raiser', 'Bet or check into several players.'], reads: ['Multiway reads', 'Red flags, bluffs and bet sizes.'], math: ['Outs and pot odds', 'General poker math, not from his videos. Count your outs, then call or fold.'] };
const card = c => `<span class="pc s${c & 3}">${RK[c >> 2]}\n${'♣♦♥♠'[c & 3]}</span>`, set = (label, cs) => cs ? `<div><span>${label}</span><span class="set">${cs.map(card).join('')}</span></div>` : '';
let spot, step, streak = 0;
function drills(id) {
  if (!DRILLS[id]) { app.innerHTML = `<h1>Drills</h1><p class="mute">From Hungry Horse Poker’s videos. Every answer is saved, and the Leaks page shows what to work on. To practice the GTO charts, use the button on the Ranges page.</p><div class="pickd">${Object.entries(DRILLS).filter(([k]) => k !== 'preflop').map(([k, [n, d]]) => `<button data-go="drills/${k}"><b>${n}</b><span>${d}</span></button>`).join('')}</div>`; return; }
  const tune = id !== 'preflop' ? '' : `<div class="row"><span>Stack</span>${[0, ...STACKS.map(s => s.bb)].map(b => press(tr.bb === b, `data-tbb="${b}"`, b ? b + 'bb' : 'Any')).join('')}</div><div class="row"><span>Spot</span>${[['', 'Any'], ['Folded to you', 'Folded to you'], ['Facing an open', 'Facing an open'], ['Facing a 3-bet', 'Facing a 3-bet']].map(([v, n]) => press(tr.spot === v, `data-tspot="${v}" ${v === 'Facing a 3-bet' && tr.bb && tr.bb <= 15 ? 'disabled' : ''}`, n)).join('')}</div>`;
  app.innerHTML = `<div class="drill"><h1>${DRILLS[id][0]}</h1>${tune}<div id="spot" class="card"></div></div>`; deal(id);
}
function deal(id) {
  spot = { id, ...GEN[id](tr.bb, tr.spot) }; step = 0;
  $('#spot').innerHTML = `<ul class="lines">${spot.lines.map(l => `<li>${l}</li>`).join('')}</ul>${spot.tag ? `<p class="mute">${spot.tag}</p>` : ''}${spot.hole ? `<div class="cards">${set('You', spot.hole)}${set('Board', spot.board)}${set('They show', spot.villain)}</div>` : ''}<div id="steps"></div>`; ask();
}
function ask() {
  const s = spot.steps[step]; $('#steps').insertAdjacentHTML('beforeend', `<div class="step"><h3>${s.q}</h3><div class="row">${s.opts.map(o => `<button data-ans="${o}">${o}</button>`).join('')}</div><div role="status"></div></div>`);
}
function answer(btn) {
  const s = spot.steps[step], box = $('#steps').lastElementChild, right = s.ok.includes(btn.dataset.ans);
  box.querySelectorAll('[data-ans]').forEach(b => { b.disabled = true; if (s.ok.includes(b.dataset.ans)) b.classList.add('ok'); else if (b === btn) b.classList.add('no'); });
  const [r, n] = (stats = load())[s.skill] || [0, 0]; stats[s.skill] = [r + right, n + 1, spot.id, spot.link?.[0] || 0];
  try { localStorage.pokerStudy = JSON.stringify(stats); } catch { /* private window: progress lasts until it closes */ }
  streak = right ? streak + 1 : 0; const more = ++step < spot.steps.length;
  box.querySelector('[role=status]').innerHTML = `<p><span class="${right ? 'good' : 'bad'}">${right ? 'Right.' : 'Not quite.'}</span> ${s.why}</p>${more ? '' : `${spot.src ? from(spot.src) : ''}<div class="row"><button class="go" data-next="1">Next hand</button>${spot.chart ? '<button data-see="1">See the chart</button>' : spot.flow ? `<button data-go="map/${spot.flow === 'multiway' ? 2 : 1.1}">See the flowchart</button>` : ''}<span>${streak > 1 ? streak + ' right in a row' : ''}</span></div>`}`;
  if (more) ask(); else $('[data-next]').focus();
}

// The big flowchart. #map/1.0.2 is the path of answers so far; #map/all.1.0.2 draws everything below that point.
const PARTS = [['0', 'Before the flop'], ['1.0.0', 'I raised, act last'], ['1.0.1', 'I raised, act first'], ['1.1', 'They raised, I called'], ['2', 'Several opponents'], ['3', 'Player types']];
const at = path => path.reduce((n, i) => n?.o?.[i]?.[1], MAP);
const playColor = s => /^(fold|stop|check and give|check-fold|check, then fold)/i.test(s) ? COLOR.f : /^(call|just call|check-call|limp|check$|check[ ,](?!.*raise))/i.test(s) ? COLOR.c : COLOR.r;
// Zoom the whole chart to z, keeping the point under (x, y) still. No z means fit it all in the window
let zoom = 1;
function setZoom(z, x, y) {
  const t = $('.tree'), top = $('.tree .top'), r = t.getBoundingClientRect(), size = top.parentNode;
  const fit = Math.min(1, (t.clientWidth - 36) / top.offsetWidth, (t.clientHeight - 36) / top.offsetHeight);
  x ??= r.left + t.clientWidth / 2; y ??= r.top + t.clientHeight / 2;
  const b = size.getBoundingClientRect(), px = (x - b.left) / zoom, py = (y - b.top) / zoom;
  zoom = Math.min(2, Math.max(fit, z || fit));
  top.style.transform = `scale(${zoom})`; size.style.width = top.offsetWidth * zoom + 'px'; size.style.height = top.offsetHeight * zoom + 'px';
  const a = size.getBoundingClientRect(); t.scrollLeft += a.left + px * zoom - x; t.scrollTop += a.top + py * zoom - y;
  $('#zoom').textContent = Math.round(zoom * 100) + '%';
}
const from = src => { const [v, t] = src.split(' '); return src ? `<p class="mute">From <a href="https://www.youtube.com/watch?v=${v}&t=${t.split(':').reduce((a, x) => a * 60 + +x, 0)}s" target="_blank" rel="noopener">“${TITLES[v]}” at ${t}</a></p>` : '<p class="mute">General advice, not from a video.</p>'; };
const playCard = (n, buttons) => `<div class="card play now" tabindex="-1" style="--k:${playColor(n.do)}"><h2>${n.do}</h2><p>${n.why}</p>${from(n.src)}<div class="row">${buttons}</div></div>`;
function map(id = '') {
  const all = id.startsWith('all'), path = id.replace(/^all\.?/, '').split('.').filter(Boolean).map(Number), node = at(path);
  if (!node) return go('map');
  const head = `<h1>Big flowchart</h1><p class="mute">${all ? 'Zoom with the buttons, or hold Ctrl and scroll. When zoomed out, click a spot to zoom in there. Press a box to open it.' : 'Answer one question at a time until you reach a play.'}</p><div class="row">${press(!all, `data-go="map${all && path.length ? '/' + path.join('.') : ''}"`, 'Step by step')}${press(all, `data-go="map/all.${all ? path.join('.') : (PARTS.find(([p]) => path.join('.').startsWith(p)) || [''])[0]}"`, 'See the whole chart')}${!all && path.length ? '<button data-go="map">Start over</button>' : ''}</div>`;
  if (all) {
    const tree = (n, p) => n.do ? `<button class="leaf" style="--k:${playColor(n.do)}" data-go="map/${p}">${n.do}</button>` : `<button class="ask" data-go="map/${p}">${n.q}</button><ul>${n.o.map(([k, x], i) => `<li><span class="lab">${k}</span>${tree(x, p ? p + '.' + i : '' + i)}</li>`).join('')}</ul>`;
    const branch = p => `<div class="branch">${tree(at(p.split('.')), p)}</div>`, title = p => PARTS.find(x => x[0] === p)[1];
    const whole = [['0', '2', '3'], ['1.0.0'], ['1.0.1'], ['1.1']].map(col => `<div>${col.map(p => `<h2>${title(p)}</h2>${branch(p)}`).join('')}</div>`).join('');
    app.innerHTML = `${head}<div class="row">${[['', 'Everything'], ...PARTS].map(([p, n]) => press(p === path.join('.'), `data-go="map/all.${p}"`, n)).join('')}</div><div class="chart"><div class="row"><button data-zoom="out" aria-label="Zoom out">−</button><output id="zoom"></output><button data-zoom="in" aria-label="Zoom in">+</button><button data-zoom="fit">Fit all</button><button data-zoom="full">Full size</button><button data-full="1">Full screen</button></div><div class="tree" tabindex="0" role="region" aria-label="Whole chart"><div><div class="top">${path.length ? branch(path.join('.')) : whole}</div></div></div></div>`;
    zoom = 1; setZoom(path.length ? 1 : 0); $('.tree').scrollTo(0, 0); $('.chart').scrollIntoView({ block: 'nearest' });
    return;
  }
  const steps = []; let n = MAP;
  for (let d = 0; d <= path.length; d++) {
    const here = path.slice(0, d), last = d === path.length;
    if (n.do) { steps.push(playCard(n, `<button class="go" data-go="map">New hand</button>${path[0] === 0 ? '<button data-go="ranges">Open the range charts</button>' : ''}`)); break; }
    if (!last) { steps.push(`<button class="past" data-go="${['map', here.join('.')].filter(Boolean).join('/')}"><span>${n.q}</span><b>${n.o[path[d]][0]}</b><small>Change</small></button>`); n = n.o[path[d]][1]; continue; }
    steps.push(`<div class="card qs now" tabindex="-1"><h2>${n.q}</h2>${n.tip ? `<p class="mute">${n.tip}</p>` : ''}<div class="opts">${n.o.map(([k], i) => `<button data-go="map/${[...here, i].join('.')}">${k}</button>`).join('')}</div></div>`);
  }
  app.innerHTML = `${head}<div class="walk">${steps.join('<i class="stem"></i>')}</div>`;
  if (path.length) { const now = $('.now'); now.focus({ preventScroll: true }); now.scrollIntoView({ block: 'nearest' }); }
}

// Flashcards: one card per flowchart ending. Cards you got stay out of the deck until you start that part over.
// shortcut: known cards are saved by flowchart path, so reordering map.js answers mixes them up; give endings ids if that starts to happen
const known = () => { try { return JSON.parse(localStorage.pokerCards) || []; } catch { return []; } };
const saveKnown = list => { try { localStorage.pokerCards = JSON.stringify(list); } catch { /* private window: progress lasts until it closes */ } };
const inPart = (key, p) => !p || key.startsWith(p + '.'), VAGUE = /^(anything else|less than that|any other)|with anything else$/i;
let deck = [], part = '';
function cards(id = '') {
  if (id && !PARTS.some(([p]) => p === id)) return go('cards');
  const done = known(); part = id; deck = shuffle(CARDS.filter(c => inPart(c.key, id) && !done.includes(c.key))); drawCard();
}
function drawCard(flipped) {
  const total = CARDS.filter(c => inPart(c.key, part)).length, c = deck[0], got = total - deck.length;
  const line = ([n, k]) => `<dt>${n.q}</dt><dd>${k}${VAGUE.test(k) ? `<small>Not one of these: ${n.o.map(x => x[0]).filter(x => x !== k).join('; ')}</small>` : ''}</dd>`, tips = c ? c.path.filter(([n]) => n.tip) : [];
  app.innerHTML = `<h1>Flashcards</h1><p class="mute">Read the situation and say what you would do. Then flip the card and mark it honestly. Cards you miss come back.</p>
  <div class="row">${[['', 'Everything'], ...PARTS].map(([p, n]) => press(p === part, `data-go="cards${p && '/' + p}"`, n)).join('')}</div>
  <div class="walk"><div class="row"><progress max="${total}" value="${got}" aria-label="Cards you know"></progress><span>${got} of ${total} known</span></div>
  ${c ? `<div class="card front"><dl>${c.path.map(line).join('')}</dl>${tips.length ? `<details><summary>Explain these questions</summary>${tips.map(([n]) => `<p><b>${n.q}</b> ${n.tip}</p>`).join('')}</details>` : ''}${flipped ? '' : '<h2>What do you do?</h2><button class="go" data-flip="1">Flip the card</button>'}</div>${flipped ? playCard(c.end, `<button data-got="1">I got it</button><button data-got="0">I missed it</button><button data-go="map/${c.key}">See it in the flowchart</button>`) : ''}`
  : `<div class="card"><h2 style="margin-top:0">You know every card here</h2><button class="go" data-again="1">Study them again</button></div>`}</div>`;
  if (flipped) { const now = $('.now'); now.focus({ preventScroll: true }); now.scrollIntoView({ block: 'nearest' }); }
}
function grade(got) {
  const c = deck.shift(), p = PARTS.find(([p]) => inPart(c.key, p)), skill = 'Flashcards: ' + p[1], [r, n] = (stats = load())[skill] || [0, 0];
  stats[skill] = [r + got, n + 1, 'cards/' + p[0], 0];
  try { localStorage.pokerStudy = JSON.stringify(stats); } catch { /* private window: progress lasts until it closes */ }
  if (got) saveKnown([...known(), c.key]); else deck.splice(4, 0, c); // back in about four cards
  drawCard(); scrollTo(0, 0); app.querySelector('[data-flip],[data-again]').focus({ preventScroll: true });
}

function leaks() {
  stats = load(); const rows = Object.entries(stats).sort(([, a], [, b]) => (a[1] < 5) - (b[1] < 5) || a[0] / a[1] - b[0] / b[1]);
  app.innerHTML = `<h1>Leaks</h1>${rows.length ? `<p class="mute">Weakest first. Skills with fewer than 5 answers are at the bottom.</p><table><tr><th>Skill</th><th>Right</th><th>Answers</th><th></th></tr>${rows.map(([k, [r, n, id, bb]]) => `<tr><td>${k}</td><td>${n < 5 ? '–' : Math.round(r / n * 100) + '%'}</td><td>${n}</td><td><button data-leak="${id}" data-lbb="${bb}">Practice</button></td></tr>`).join('')}</table><p style="margin-top:20px"><button data-reset="1">Clear my results</button></p>` : '<p>Nothing here yet. Answer some drills and your weakest spots will show up.</p><button class="go" data-go="drills">Start a drill</button>'}`;
}

const PAGES = { ranges: ['Ranges', ranges], drills: ['Drills', drills], map: ['Big flowchart', map], cards: ['Flashcards', cards], leaks: ['Leaks', leaks] };
function route() {
  const [p, id] = location.hash.slice(1).split('/'), page = PAGES[p] ? p : 'ranges';
  $('nav').innerHTML = Object.entries(PAGES).map(([k, [n]]) => `<a href="#${k}" ${k === page ? 'aria-current="page"' : ''}>${n}</a>`).join('');
  if (page !== 'map' || !id) scrollTo(0, 0);
  PAGES[page][1](id);
}
const go = h => location.hash === '#' + h ? route() : location.hash = h;
// Redrawing replaces the pressed button, so put keyboard focus back on its replacement
const redraw = (fn, attr, v) => { fn(); app.querySelector(`[data-${attr}="${v}"]`)?.focus(); };
app.addEventListener('wheel', e => { if (e.ctrlKey && e.target.closest('.tree')) { e.preventDefault(); setZoom(zoom * Math.exp(-Math.max(-100, Math.min(100, e.deltaY)) / 400), e.clientX, e.clientY); } }, { passive: false });
app.addEventListener('click', e => {
  // Boxes are too small to hit when zoomed out, so a mouse click zooms in there instead
  if (e.detail && zoom < 0.5 && e.target.closest('.tree')) return setZoom(1, e.clientX, e.clientY);
  const b = e.target.closest('button'); if (!b || b.disabled) return; const d = b.dataset;
  if (d.bb) { lib.bb = +d.bb; redraw(ranges, 'bb', d.bb); }
  else if (d.hero) { lib.hero = d.hero; lib.villain = null; redraw(ranges, 'hero', d.hero); }
  else if (d.villain) { lib.villain = lib.villain === d.villain ? null : d.villain; redraw(ranges, 'villain', d.villain); }
  else if (d.train) { tr.bb = lib.bb; tr.spot = ''; go('drills/preflop'); }
  else if (d.tbb) { tr.bb = +d.tbb; if (tr.bb && tr.bb <= 15 && tr.spot === 'Facing a 3-bet') tr.spot = ''; redraw(() => drills('preflop'), 'tbb', d.tbb); }
  else if (d.tspot !== undefined) { tr.spot = d.tspot; redraw(() => drills('preflop'), 'tspot', d.tspot); }
  else if (d.ans) answer(b);
  else if (d.next) deal(spot.id);
  else if (d.see) { [lib.bb, lib.hero, lib.villain] = spot.link; lib.hand = spot.hand; go('ranges'); }
  else if (d.leak) { tr.bb = +d.lbb; tr.spot = ''; go(d.leak.startsWith('cards/') ? d.leak : 'drills/' + d.leak); }
  else if (d.reset) { if (confirm('Clear all your drill and flashcard results? This can’t be undone.')) { localStorage.removeItem('pokerStudy'); localStorage.removeItem('pokerCards'); leaks(); } }
  else if (d.flip) drawCard(true);
  else if (d.got) grade(+d.got);
  else if (d.again) { saveKnown(known().filter(k => !inPart(k, part))); cards(part); $('[data-flip]').focus(); }
  else if (d.zoom) setZoom({ in: zoom * 1.4, out: zoom / 1.4, fit: 0, full: 1 }[d.zoom]);
  else if (d.full) document.fullscreenElement ? document.exitFullscreen() : $('.chart').requestFullscreen();
  else if (d.go) go(d.go);
});
document.addEventListener('fullscreenchange', () => { const b = $('[data-full]'); if (b) { b.textContent = document.fullscreenElement ? 'Exit full screen' : 'Full screen'; setZoom(0); } });
addEventListener('hashchange', route); route();
