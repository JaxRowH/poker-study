// The big flowchart: one tree of questions. A question is { q, tip, o: [[answer, next], ...] }, an ending is { do, why, src: 'videoId m:ss' }.
// Summarized from Hungry Horse Poker videos. test.js checks every ending and, when the notes are present, every source.
if (typeof module !== 'undefined') Object.assign(globalThis, require('./data.js'));
const Q = (q, o, tip = '') => ({ q, tip, o: Object.entries(o) }), A = (what, why, src) => ({ do: what, why, src });

const BLUFFTIP = 'Go by dollars, not pot size. At $2/5, $400 or more is big. At $5/10, $800 or more.';
const MINE = 'What do you have?';
const HAVE = { mon: 'Monster: two pair or better', big: 'Strong pair: overpair, top pair with a big kicker', mid: 'Medium: weak top pair, second pair', small: 'Small pair or ace high', good: 'Good draw: flush draw, open-ender', gut: 'Weak draw: gutshot', air: 'Nothing' };

// Turns one of the existing "preflop caller" charts into a "what do you have?" question
const fromChart = (id, branch, tip) => {
  const f = FLOWS.find(x => x.id === id), t = `${f.at / 60 | 0}:${String(f.at % 60).padStart(2, '0')}`, src = f.src.url.slice(-11) + ' ' + t;
  const o = {};
  for (const [k, [name, desc]] of Object.entries(HANDTYPES)) {
    const got = Object.entries(f.b[branch]).flatMap(([act, hs]) => hs.filter(h => h.replace(/[*†]/g, '') === k).map(h => [ACTS[act], h.slice(k.length)]));
    if (!got.length) continue;
    const always = got.filter(([, m]) => !m.includes('*')), low = got.find(([, m]) => m === '*'), over = got.find(([, m]) => m === '**');
    const what = always.length > 1 ? 'Check-call good draws, check-fold weak ones' : always[0]?.[0] || (low && over ? `${over[0]} if they bluff a lot, ${low[0].toLowerCase()} if they rarely bluff` : over ? `${over[0]} only if they bluff a lot` : `${low[0]} if they rarely bluff`);
    o[`${name}: ${desc[0].toLowerCase()}${desc.slice(1).replace(/\.$/, '')}`] = A(what, always[0]?.[1] === '†' ? 'Only when your cards block their two pairs. Otherwise check and fold to a bet.' : f.note.startsWith('†') ? 'They will often bet for you, so checking wins more than betting.' : f.note, src);
  }
  return Q(MINE, o, tip);
};

// ---------- facing a river bet, used from several places ----------
const CATCH = Q(MINE, {
  'Monster: happy to play for all the money': Q('Is their bet big, or small?', {
    'Big: they have a great hand or nothing': A('Raise all-in', 'Their great hands won’t fold and their bluffs fold to any raise, so raise as much as you can.', 'ewfxSHN09CU 36:54'),
    'Small: usually one decent pair': A('Raise small to medium', 'They have few great hands here. Pick a raise that one pair can still call.', 'ewfxSHN09CU 36:54') }),
  'Something in the middle: a pair, even two pair on a scary board': Q('Is this a spot live players almost never bluff?', {
    'Yes, one of these': A('Fold', 'Live players bluff these spots far too little. Folding even two pair here is fine.', 'q5uzRc2fBwk 0:32'),
    'No': Q('Did you look weak earlier?', {
      'No, I showed strength the whole way': A('Fold most of the time', 'People bluff when you look weak. If you never did, a river bet is usually real.', 'bRdF4OUXy4Q 0:09'),
      'Yes: I checked a street, only called, or bet tiny': Q('Is the bet big for your game?', {
        'Big': A('Fold, unless they are wild or stuck', 'Big live river bets are mostly value. Loose, losing or tilted players are the exception.', 'ewfxSHN09CU 3:31'),
        'Small or medium': Q('Did obvious draws miss?', {
          'Yes': A('Call', 'You looked weak, it’s cheap, and they have hands that can only win by betting.', 'bRdF4OUXy4Q 3:59'),
          'No': A('Fold most of the time', 'With no missed draws they have few natural bluffs.', 'iH5u6mbPbqM 20:09') }) }, BLUFFTIP) }) },
    'They raised the turn or river after you kept betting. They check-raised the turn. They bet all three streets on an ace-high board. They acted last and bet all three streets with a small river bet. They suddenly bet big into you.') ,
  'Nothing: can’t beat a bluff': Q('Is their bet big, or small?', {
    'Big': A('Fold', 'A minimum raise can fold better bluffs like king high, but only use it on players who bluff.', 'ewfxSHN09CU 36:08'),
    'Small on several streets': A('Fold, or raise big if they can fold one pair', 'Small bets all the way usually mean one pair, which hates a big raise.', 'ewfxSHN09CU 28:07') }) },
  'Ask what their bet means before you look at how pretty your hand is.');

// ---------- you bet or act on the river ----------
const RIVERBET = Q('Can they still have a monster?', {
  'No. They would have raised earlier': Q('Will their decent hands fold to a big bet?', {
    'Yes: one pair, deep stacks (200bb or so)': Q(MINE, {
      'A hand worse hands can call': A('Bet small to medium', 'Ask: what would I bet to make top pair fold? Go below that so it calls.', 'iH5u6mbPbqM 1:14'),
      'A pair that only beats bluffs': A('Check', 'Better hands call and worse hands fold, so betting gains nothing.', '7zlh-B0dSII 0:00'),
      'Nothing': A('Bet huge: pot to 2.5x pot', 'One pair folds to a very big river bet when stacks are deep.', 'Vrqdf3aJlig 10:14') }),
    'No: they have two pair, stacks are 100bb, or they never fold': Q(MINE, {
      'A hand that beats what they call with': A('Bet huge or all-in', 'They won’t fold, so charge the most.', 'Vrqdf3aJlig 11:52'),
      'A pair that only beats bluffs': A('Check', 'Better hands call and worse hands fold, so betting gains nothing.', '7zlh-B0dSII 0:00'),
      'Nothing': A('Bet small, or give up', 'A small bet folds missed draws cheaply. Don’t try to fold top pair at 100bb.', 'Fk0AUlXeEfQ 22:24') }) }),
  'Yes. The river made a flush, straight or better': Q(MINE, {
    'The top hand, and they raise their good hands': A('Bet small', 'Top pair calls and their weaker flushes raise, which wins you the most.', 'Vrqdf3aJlig 37:34'),
    'The top hand, and they never raise': A('Bet huge', 'They only call with big hands, so make them pay.', 'EQj5sJmn4SQ 33:09'),
    'One pair': A('Check', 'The hands that call you now mostly beat you.', '7zlh-B0dSII 0:00'),
    'Nothing': A('Bet medium', 'Just enough to fold top pair. A huge bluff loses too much when they made it.', 'Vrqdf3aJlig 39:04') }) },
  'Live players usually raise big hands early on wet boards. If they only called and nothing changed, they rarely have one.');
const RIVER = Q('What did they do?', {
  'Checked, or I act first': RIVERBET, 'Bet into me': CATCH,
  'Raised my river bet': A('Fold everything but the best hands', 'A river raise after you kept betting is almost never a bluff.', 'zX8K86Zldic 11:03') });

// ---------- turn after they called your flop bet ----------
const TURNCARD = Q('What did the turn card do?', {
  'Nothing: a blank': Q(MINE, {
    'Strong pair or better': A('Bet big: up to the most top pair will call', 'They would have raised a monster on the flop, so they have one pair or a draw. Neither folds yet.', 'S9ZuUUG-YBg 11:07'),
    'Medium or small pair': A('Check, then call a normal river bet', 'You look weak now, so they bluff rivers too much.', 'zX8K86Zldic 24:39'),
    'Draw or nothing': Q('How deep are you?', {
      '200bb or more': A('Bet big, then huge on a blank river', 'The best bluff gets called on the turn and folds out one pair on the river.', 'Fk0AUlXeEfQ 14:38'),
      'About 100bb': A('Bet small, or check', 'You can’t make top pair fold at this depth. Only fire big when they can’t have it.', 'Fk0AUlXeEfQ 16:48') }) }),
  'Finished a flush or straight': Q(MINE, {
    'Strong pair or better': A('Bet small', 'They played draws quietly, so they can have it now. Flushes raise a small bet and weak hands still call.', 'Vrqdf3aJlig 13:23'),
    'Medium or small pair': A('Check', 'Get to showdown cheaply.', 'EQj5sJmn4SQ 25:53'),
    'Nothing': A('Bet small, then big on the river if they just call', 'If they had the flush they would usually raise. A call means one pair.', 'R9NfdIjKKOc 8:05') }),
  'Put four of one suit out there': Q(MINE, {
    'A strong flush': A('Bet big', 'They won’t raise, but a hand with one card of the suit won’t fold either.', 'EQj5sJmn4SQ 24:17'),
    'Anything else': A('Check', 'They can hold the ace of the suit and will just call. If they also check the river, you can bluff.', 'Vrqdf3aJlig 21:10') }),
  'Paired the top card': Q(MINE, {
    'Strong pair or better': A('Bet small', 'A big bet folds the small pairs you beat. A small one gets calls, and hidden trips raise and warn you.', 'bqkz5_tVa2A 5:41'),
    'Anything else': A('Check', 'Too much of what calls has you beaten.', '') }),
  'An ace or king, in a re-raised pot': Q(MINE, {
    'Two pair or better': A('Bet big', 'They fear ace-king and won’t raise, but their good hands won’t fold.', 'S9ZuUUG-YBg 12:45'),
    'One pair or nothing': A('Check. With nothing, bluff the river if they check again', 'If they had it they would bet the river.', 'S9ZuUUG-YBg 12:45') }) },
  'If they are the type who hides big hands, bet small on a blank turn to give them one more chance to raise.');

// ---------- heads-up, you raised, you act last ----------
const IPRAISER = Q('Which street?', {
  Flop: Q('What did they do?', {
    'Checked to me': Q('What kind of pot and board?', {
      'Pot was re-raised preflop': A('Bet small with everything: about 1/3 pot', 'They raise their strong hands and call with weak ones. Bigger bets make them hide the good ones.', 'EQj5sJmn4SQ 20:34'),
      'Single raise, and turn cards will change things': A('Bet about 1/2 pot with everything', 'The size to find: the biggest where they still raise strong hands and call weak ones. Use 1/3 pot at 100bb.', 'S9ZuUUG-YBg 1:23'),
      'Single raise, dry ace-high like A-7-2': Q(MINE, {
        'Strong pair or better': A('Bet very big: pot to 1.5x pot', 'They hide monsters here and weak aces won’t fold once, so charge them.', 'S9ZuUUG-YBg 5:03'),
        'Medium or small pair': A('Check', 'A small bet doesn’t tell you anything on this board.', 'Vrqdf3aJlig 4:20'),
        'Nothing': A('Check, then bet big if they check the turn', 'If they check twice they rarely have a good ace.', 'rdWIudnHDjY 3:27') }) },
      'Low boards like 9-4-2 look dry, but many turn cards change them. Treat those as changing boards.'),
    'Bet into me': Q('How big?', {
      'Half pot or less': A('Call with everything', 'A small bet into the raiser is usually weak. Calling keeps their junk betting.', '6VnJiSBu-p8 35:03'),
      'Big, or it’s a re-raised pot': A('Play tight: raise strong hands, call big draws, fold the rest', 'A big bet into you is much stronger than a small one.', '6VnJiSBu-p8 38:04') }),
    'Check-raised me': Q(MINE, {
      [HAVE.mon]: A('Raise again, unless they only trap or bluff', 'Most players raise here with hands that won’t fold. Against a wild player just call and let them bet.', 'ZhniGTx19GY 7:53'),
      'Strong pair or a good draw': A('Call once, then slow down', 'If they bet big again on the turn, one pair is usually beaten.', 'HOq682jc1LA 42:08'),
      'Weak draw': A('Call if 200bb deep, fold at 100bb', 'You need money behind to make the call worth it.', 'Fk0AUlXeEfQ 7:33'),
      'Less than that': A('Fold', 'You will face another big bet on the turn.', '') }) }),
  Turn: Q('What has happened?', {
    'They called my flop bet, now they check': TURNCARD,
    'We both checked the flop, now they check again': Q(MINE, {
      'Strong pair or better': A('Bet big', 'Two checks means few strong hands, and an ace or pair won’t fold yet.', 'Vrqdf3aJlig 9:50'),
      'Medium or small pair': A('Check', 'You can win at showdown.', '7zlh-B0dSII 0:00'),
      'Nothing': A('Bet big, then go huge on the river', 'They would have bet a good hand by now.', 'Vrqdf3aJlig 9:50') }),
    'We both checked the flop, now they bet small': Q(MINE, {
      'Any pair or ace high': A('Call', 'Live players stab here with far too much junk.', 'zX8K86Zldic 18:38'),
      'Nothing': A('Fold', 'Calling needs a hand that can win at showdown.', 'zX8K86Zldic 18:38') }),
    'They check-raised the flop, now they check': Q('What did the turn card do?', {
      'Finished a flush or straight': Q('How deep are you?', {
        '200bb or more': A('Bet very big, then all-in on the river', 'Live players rarely check-raise draws, so they have two pair or a set and just got scared.', '4VqO8f5PKuY 9:46'),
        'About 100bb': A('Check without a strong hand', 'Two pair and sets won’t fold at this depth. If you made the best hand, bet big.', '4cO0wFas-fk 11:02') }),
      'Paired the board': A('Check, or bet half pot at most', 'Their two pair or set may just have become a full house. They are trapping, not weak.', 'VYx-LddJryw 11:48') }),
    'They bet small on the flop, then small again': A('Raise your bluffs to about 4x, call with your pairs', 'They have weak pairs. Raise the turn, then go all-in on a blank river.', 'RZs502lh4Q8 12:23'),
    'They raised my turn bet': A('Fold everything but monsters', 'Turn raises are one of the least bluffed plays in live poker. Fold even top two pair to an all-in.', 'AzEinuabTio 35:14') }),
  River: RIVER });

// ---------- heads-up, you raised, you act first ----------
const BIGSTAB = Q(MINE, {
  [HAVE.mon]: A('Check-raise big: 6 to 10x their bet', 'A big bet means they won’t fold. Get the money in.', 'jZSssZZAw3Y 11:37'),
  'Big draw: flush draw plus straight draw': A('Check-raise big', 'You have lots of ways to win when called.', 'jZSssZZAw3Y 11:37'),
  'Strong or medium pair, or a normal good draw': A('Call', 'Their range is strong, so raising only gets called by better.', 'jZSssZZAw3Y 11:37'),
  'Small pair, ace high, weak draw or nothing': A('Fold', 'They are telling you they like their hand.', 'jZSssZZAw3Y 11:37') });
const SMALLSTAB = Q(MINE, {
  'Strong pair or better': A('Check-raise big: 6 to 10x their bet', 'Weak hands call one raise no matter the size.', 'jZSssZZAw3Y 14:53'),
  'Any draw, even a gutshot': A('Check-raise big', 'A small bet is weak, so you win a lot of pots right here.', 'jZSssZZAw3Y 14:53'),
  'Medium or small pair, ace high': A('Call', 'You are often ahead, and most players stop betting on the turn.', 'jZSssZZAw3Y 14:53'),
  'Nothing': A('Fold', 'You need a pair or a draw to continue.', 'jZSssZZAw3Y 14:53') });
const OOPRAISER = Q('Which street?', {
  Flop: Q('If you check, are they likely to bet?', {
    'Yes: wet or changing board, or an aggressive player': Q('Check everything. Then what?', {
      'They bet big: 2/3 pot or more': BIGSTAB,
      'They bet small': SMALLSTAB,
      'They check': A('Check again on a blank turn, planning to check-raise', 'They will bet weak pairs and junk. A big check-raise folds almost all of it.', 'rdWIudnHDjY 7:19') },
      'Live players bet too often when you check, and their size tells you how strong they are.'),
    'No: dry board like A-7-2, or a passive player': Q('How deep are you for this pot?', {
      'Deep: over 15 times the pot (about 200bb, single raise)': Q(MINE, {
        'Strong pair, like ace-king on A-7-2': A('Bet, three streets', 'Worse aces pay you. A check-raise would fold them.', 'jZSssZZAw3Y 4:42'),
        'Monster': A('Check, then check-raise', 'You need the extra raise to get this much money in.', 'jZSssZZAw3Y 7:08'),
        'Anything else': A('Check', 'Not strong enough to bet three times out of position.', 'jZSssZZAw3Y 4:42') }),
      'Not that deep: 15 times the pot or less': Q(MINE, {
        'Strong pair or monster': A('Bet every street', 'Three normal bets get all the money in.', 'jZSssZZAw3Y 9:00'),
        'Anything else': A('Check', 'Keep the pot small and let them show you what they have.', 'jZSssZZAw3Y 9:00') }) }) }),
  Turn: Q('What happened on the flop?', {
    'We both checked': Q('How deep are you?', {
      'About 200bb or more': Q(MINE, {
        'Strong top pair or better': A('Check, then check-raise', 'They will bet weak pairs and junk for you.', '0bGb643Sry0 13:15'),
        'Any draw': A('Check, then check-raise and go all-in on the river', 'They gave up their strong hands by checking the flop.', '0bGb643Sry0 13:15'),
        'Medium or small pair': A('Check, then call', 'You beat what they bet with.', '0bGb643Sry0 13:15'),
        'Nothing': A('Check, then fold', 'Against someone who folds a lot you can check-raise this too.', '0bGb643Sry0 13:15') }),
      'About 100bb': A('Bet big if they can’t have top pair, otherwise check', 'There isn’t enough money for a check-raise to scare anyone.', 'Fk0AUlXeEfQ 18:00') }),
    'I called a big bet': Q(MINE, {
      'Monster or big combo draw': A('Check, then check-raise', 'They were strong on the flop, so they will bet again.', 'jZSssZZAw3Y 20:13'),
      'Good pair or good draw': A('Check, then call', 'Drop a hand one level if the turn was bad for it.', 'jZSssZZAw3Y 20:13'),
      'Small pair or weak draw': A('Check, then fold', 'A second big bet is serious.', 'jZSssZZAw3Y 20:13') }),
    'I called a small bet': Q(MINE, {
      'Just made a strong hand': A('Bet into them', 'They were weak and will often check, so bet it yourself.', 'jZSssZZAw3Y 22:12'),
      'Just picked up a big draw': A('Check, then check-raise', 'You either win now or see the river for free.', 'jZSssZZAw3Y 23:25'),
      'Middle pair or better, or any draw': A('Check, then call', 'Most players fire once and stop.', '0bGb643Sry0 16:38'),
      'Less than that': A('Check, then fold', 'You were hoping for a free card.', '0bGb643Sry0 16:38') }),
    'I check-raised and they called': Q('What do you have now?', {
      'Monster': A('Bet big, unless the board paired', 'If the board paired and you have a full house, bet small. They are drawing dead, so keep them in.', '0bGb643Sry0 10:12'),
      'Good draw, 8 outs or more': A('Bet again, but stop if the board paired', 'With less than two pots behind go all-in. Deeper, leave enough for a huge river bet.', '0bGb643Sry0 8:45'),
      'Weak draw or nothing': A('Check and give up', 'They got much stronger by calling a big raise.', '0bGb643Sry0 6:27') }),
    'I bet and they called': TURNCARD }),
  River: Q('What is the spot?', {
    'I just hit my flush after calling twice': A('Bet into them', 'Top pair will call but won’t bet for you. Against a strong, aggressive player check instead.', '0bGb643Sry0 17:00'),
    'I act first with anything else': RIVERBET, 'They bet': CATCH,
    'Raised my river bet': A('Fold everything but the best hands', 'A river raise after you kept betting is almost never a bluff.', 'zX8K86Zldic 11:03') }) });

// ---------- heads-up, they raised and you called ----------
const RANGETIP = 'Strong: a big bet (2/3 pot or more), or a tight pot like early seat against early seat. Weak: a small bet on a wet board with wide ranges, like button against big blind. A small bet on a dry board tells you nothing, so assume strong.';
const LAST = 'Written for when you act first. If you act last, raise instead of check-raising.';
const CALLER = Q('Which street?', {
  Flop: Q('Does their bet look strong or weak?', { Strong: fromChart('flop', 'Strong', LAST), Weak: fromChart('flop', 'Weak', LAST), 'They checked to me': A('Bet small', 'Most live raisers bet their good hands, so a check is usually ace-king type cards that hate calling. Careful with tricky players.', 'yxuOjh85WBc 14:35') }, RANGETIP),
  Turn: Q('What happened?', {
    'They bet again, and look strong': fromChart('turn', 'Strong', LAST),
    'They bet again, and look weak': fromChart('turn', 'Weak', LAST),
    'They checked the flop, and will likely bet now': Q('Could they have a strong hand?', {
      'No, a blank turn changed nothing': fromChart('checked', 'Likely, capped'),
      'Yes, the turn was an ace or king': fromChart('checked', 'Likely, not capped') }),
    'They checked the flop, and won’t bet now': fromChart('checked', 'Unlikely') },
    'A turn bet exactly double the flop bet is usually weak. A much bigger one is strong.'),
  River: Q('What happened?', {
    'They bet flop and turn, and look strong': fromChart('river', 'Strong', LAST),
    'They bet flop and turn, and look weak': fromChart('river', 'Weak', LAST),
    'Someone checked earlier, now they bet': CATCH, 'It is checked to me, or I act first': RIVERBET }) });

// ---------- several players ----------
const MULTI = Q('Who raised before the flop?', {
  'I did': Q('What is happening?', {
    'Flop, and it’s on me': Q('If you check, is someone likely to bet?', {
      'Yes: wet board with players still to act behind me': Q(MINE, {
        'Monster or a big draw': A('Check, then check-raise', 'Someone will usually bet for you.', 'gxnkA5P-Gvw 2:12'),
        'Strong pair': A('Bet', 'Big gets the most from pairs and draws. Check-raising one pair into a crowd goes badly.', 'gxnkA5P-Gvw 4:34'),
        'Anything else': A('Check', 'Fold to a big bet. With several players in, someone usually has something.', 'gxnkA5P-Gvw 15:44') }),
      'No: dry board, or almost nobody behind me': Q(MINE, {
        'Monster': A('Bet small: 1/4 to 1/3 pot', 'Strong hands raise and weak ones call.', 'gxnkA5P-Gvw 10:07'),
        'Strong pair, or a draw to the best hand': A('Bet', 'Four players in means about two streets of value, not three.', 'gxnkA5P-Gvw 7:29'),
        'Nothing, but I block their best hands': A('Bluff big on all three streets', 'Example: K5 on A-5-2 blocks 55, A5 and AK. Without blockers, check.', 'gxnkA5P-Gvw 12:21'),
        'Anything else': A('Check', 'Weak pairs, weak draws and air don’t bet into a crowd.', 'gxnkA5P-Gvw 3:22') }) }),
    'I bet and the very next player called': Q(MINE, {
      'Monster': A('Bet huge on the turn', 'That call shows real strength, and it won’t fold.', 'gxnkA5P-Gvw 27:00'),
      'Bluff or draw': A('Stop betting', 'Calling with players still behind means a strong hand.', 'gxnkA5P-Gvw 27:00'),
      'Strong pair': A('Bet once more on a safe turn, then slow down', 'Top pair pays you, but this is where people trap.', 'q5uzRc2fBwk 1:50') }),
    'Someone bet into me': A('Fold all but strong hands and big draws', 'Betting into a crowd means a good hand, even when it’s small.', 'gxnkA5P-Gvw 31:45'),
    'The last player to act check-raised me': A('Fold one pair, even aces', 'They could have just called with a draw, so this is rarely a bluff.', 'gxnkA5P-Gvw 32:39'),
    'They called the flop, then bet the turn into me': A('Fold one pair', 'This is two pair or better almost every time.', 'gxnkA5P-Gvw 33:11'),
    'It’s the river': RIVER }),
  'Someone else, and I called': Q('What is happening?', {
    'I have a monster and act before the raiser': Q('Where are the weak players?', {
      'Between me and the raiser': A('Bet it yourself', 'If you check, the raiser may check too, and a check-raise would scare the weak players out.', 'gxnkA5P-Gvw 24:36'),
      'Behind the raiser': A('Check, then raise', 'They get a chance to bet or call first.', '8Xl05zrCYzg 7:11') }),
    'I have a medium hand or a draw': A('Check', 'Check-raise strong draws. A free card is fine with the rest.', '8Xl05zrCYzg 4:47'),
    'A solid player bets into everyone': A('Fold all but strong top pair, better hands and big draws', 'A thinking player doesn’t bluff into three people.', 'gxnkA5P-Gvw 17:52'),
    'There is a bet and a call before me': A('Fold most one-pair hands, even top pair', 'Both of them are showing strength.', 'gxnkA5P-Gvw 19:28'),
    'Everyone checked the flop': A('Check the turn, then check-raise a stab', 'They all look weak and you don’t. A check-raise folds out even top pair.', 'gxnkA5P-Gvw 20:38'),
    'It’s the river and someone bets after checks': A('Fold weak pairs', 'A bluffer would have started on the turn.', 'zX8K86Zldic 12:14') }) },
  'Hands lose value with more players in. Be tighter and bluff less.');

// ---------- before the flop ----------
const PRE = Q('What happened before you?', {
  'Everyone folded': Q('Where are you sitting?', {
    'Early': A('Raise about 12% of hands, fold the rest', 'Mostly pairs, suited aces and big suited cards. The exact hands are on the Ranges page.', 'pEewzFHvZgM 2:48'),
    'Middle': A('Raise about 20% of hands', 'Add all pairs from fours up, every suited ace, ace-ten and king-jack.', 'pEewzFHvZgM 3:51'),
    'Button': A('Raise about 44% of hands', 'Go wider if the blinds are weak and passive, tighter if they fight back.', 'pEewzFHvZgM 4:31'),
    'Anywhere, with 15bb or less': A('All-in or fold', 'Use the 6 to 15bb charts on the Ranges page. These are calculated, not from the videos.', '') },
    'Don’t just call the blind when you’re first in. Raise or fold.'),
  'Someone just called the blind (limped)': Q('What kind of limp?', {
    'From an early seat': A('Raise big, but only good hands', '6bb plus 1 for each limper, or 7bb plus 1 if you act first after the flop. Early limps are stronger.', 'TDSBx9W6QrU 8:06'),
    'From a late seat, or they limp everything': A('Raise big with lots of hands', 'Any pair, big cards and suited connectors on the button. You want them alone.', 'ZhniGTx19GY 1:42'),
    'They like to limp and then re-raise': A('Limp behind or fold more', 'They hide big hands. When they do raise again, fold almost everything.', 'ZhniGTx19GY 0:14') }),
  'Someone raised': Q('Where are you?', {
    'Big blind': Q('How often do they raise?', {
      'Rarely': A('Mostly call, re-raise only great hands', 'Re-raise jacks or queens and up, plus ace-king. No bluffs, they won’t fold. Drop your weakest hands.', 'TDSBx9W6QrU 10:27'),
      'Often': A('Re-raise all your good hands', 'Big pairs, big suited cards. Best hands first, not random suited junk.', 'pEewzFHvZgM 10:52') }),
    'Button': Q('How often do they raise?', {
      'Rarely': A('Call with pairs and suited aces, re-raise only the top', 'Their range is strong, so see flops cheaply in the best seat.', 'TDSBx9W6QrU 13:54'),
      'Often': A('Re-raise a lot', 'You get a weak player alone, with position.', 'pEewzFHvZgM 8:19') }),
    'Any other seat': Q('Who raised?', {
      'A weak or average player': A('Re-raise or fold', 'Calling lets others in behind you. Get them alone.', 'pEewzFHvZgM 0:51'),
      'A strong player, with weak players behind me': A('Call more', 'You want the weak players in the pot. Re-raise only the very best hands and a few bluffs.', 'pEewzFHvZgM 21:25') }) }),
  'Someone raised and someone called': A('Re-raise good hands, fold the rest', 'About ace-jack and sevens or better. Skip suited connectors, because you’ll often get called.', 'pEewzFHvZgM 11:58'),
  'I raised and got re-raised': Q('What kind of player?', {
    'Passive: only re-raises great hands': Q('Do you act last after the flop?', {
      'Yes': A('Call a lot, re-raise only aces', 'You have position and they tell you what they have.', 'TDSBx9W6QrU 20:26'),
      'No': A('Fold a lot', 'Keep pairs and small suited connectors. Fold ace-queen and king-queen offsuit.', 'pEewzFHvZgM 13:11') }),
    'Aggressive': Q('Do you act last after the flop?', {
      'Yes': A('Re-raise queens up and ace-king, plus a few weak suited aces', 'Call with the middle. Make it 2.4 to 2.8x their bet.', 'TDSBx9W6QrU 21:44'),
      'No': A('Re-raise your best hands in order', 'Include ace-queen and king-queen suited. Make it 3 to 3.5x. No weak bluffs.', 'pEewzFHvZgM 14:07') }) }),
  'Someone raised and someone else re-raised': A('Re-raise or fold, never just call', 'Queens up and ace-king suited against a tight player. Tens up and ace-queen against a wild one.', 'TDSBx9W6QrU 24:01'),
  'I re-raised and got re-raised again': Q('Who is it?', {
    'A weak or passive player': A('Fold all but kings and aces', 'They almost never bluff here. Only aces are happy to go all-in.', 'pEewzFHvZgM 19:51'),
    'A good, aggressive player': A('Just call with your strong hands', 'At 200bb, going all-in only gets called by aces.', 'TDSBx9W6QrU 25:18') }),
  'Something strange': Q('Which one?', {
    'A raise much bigger than usual': A('Fold more. With aces, re-raise huge', 'They have a hand they don’t want to play after the flop, and they won’t fold it.', 'TDSBx9W6QrU 29:09'),
    'A limper suddenly re-raises': A('Fold almost everything', 'It’s aces, kings, queens or ace-king.', 'TDSBx9W6QrU 29:57'),
    'Someone puts in over a third of their stack': A('Fold a lot, sometimes even kings', 'With weak players this is usually aces.', 'pEewzFHvZgM 23:31'),
    'The big blind re-raises my early raise': A('Fold more than normal', 'They could have just called and seen a flop.', 'TDSBx9W6QrU 30:45') }) });

// ---------- player types ----------
const TYPES = Q('Which one sounds like them?', {
  'Tight and old school: only plays great hands': A('Fold to their bets, raise your monsters now', 'They don’t bluff twice. Bluff small, and only at missed draws.', '6VnJiSBu-p8 1:32'),
  'Studies solvers and plays by the book': A('Take them off script', 'Use odd sizes, bet into them, and check-raise big when they can’t be strong.', '6VnJiSBu-p8 5:36'),
  'Scared: makes big folds': A('Bluff big and often', 'Keep firing when deep, and never show a bluff. Tell them nice fold.', '6VnJiSBu-p8 24:06'),
  'Emotional or tilting': A('Stop bluffing, call more, bet huge for value', 'If they are calm again, go back to big bluffs.', '6VnJiSBu-p8 21:51'),
  'Big ego: re-raises too much': A('Re-raise back with good hands', 'Suited ace-jack, king-queen and nines up. They continue with worse.', '6VnJiSBu-p8 30:32'),
  'Splashy: bets all three streets': A('Call more in wide pots, bet huge for value', 'Draws have to have missed, and you have to have looked weak.', '6VnJiSBu-p8 33:00'),
  'Bets into the raiser a lot': A('Call small bets with everything, respect big ones', 'Small means weak. A big second bet means strong.', '6VnJiSBu-p8 35:03'),
  'Tricky: hides big hands': A('Attack their bets, fear their checks', 'When they bet, they lack the monster. When they check, they may have it.', '6VnJiSBu-p8 39:19'),
  'Whale: plays everything, folds little': A('Bet huge for value, bluff small', 'Don’t try to fold top pair. Small bluffs fold ace high and missed draws.', '6VnJiSBu-p8 49:12') },
  'Do this first when you know the player. It beats the general advice.');

const MAP = Q('Where are you in the hand?', {
  'Before the flop': PRE,
  'After the flop, one opponent': Q('Who made the last raise before the flop?', {
    'I did': Q('Do you act last?', { 'Yes, they act first': IPRAISER, 'No, I act first': OOPRAISER }),
    'They did, and I called': CALLER }),
  'After the flop, two or more opponents': MULTI,
  'I want to beat a type of player': TYPES });

const TITLES = {
  "0bGb643Sry0": "Playing Poker OUT OF POSITION: The Ultimate Guide (2024)",
  "3mLfzMp998g": "You're Playing Every Spot Wrong as the Preflop Caller",
  "4VqO8f5PKuY": "The 9 Biggest Mistakes Low Stakes Poker Pros Make",
  "4cO0wFas-fk": "What I Do $500 Deep That I'd Never Do at $1,500",
  "6VnJiSBu-p8": "The 9 Player Types You’ll See Everywhere (and How to Exploit Them)",
  "7zlh-B0dSII": "90% of Hands Aren't the Nuts or Air (How the Best Players Play Them)",
  "8Xl05zrCYzg": "Poker Fundamentals: MULTIWAY POTS",
  "AzEinuabTio": "37 Mistakes Breakeven Players Make That Winning Players Don’t",
  "EQj5sJmn4SQ": "You’re STILL Playing 3-Bet Pots Wrong (Here’s the Complete System)",
  "Fk0AUlXeEfQ": "Short vs. Deep Stack: The Huge Adjustment You’re Missing",
  "HOq682jc1LA": "Why Pocket Jacks Are Actually Hard to Play",
  "R9NfdIjKKOc": "STOP Making This Poker Mistake (Fix This and PROFIT!)",
  "RZs502lh4Q8": "Top 5 Spots to BLUFF in Live Poker",
  "S9ZuUUG-YBg": "You're Sizing Bets WRONG. Here's the Simple Fix.",
  "TDSBx9W6QrU": "Live Poker Preflop Guide (2026)",
  "VYx-LddJryw": "If You “Quit While You’re Ahead” When Deep Stacked, Watch This",
  "Vrqdf3aJlig": "Ask THESE 3 Questions to Make $100/hr in Poker",
  "ZhniGTx19GY": "How to Exploit EVERY Player at Your Table",
  "bRdF4OUXy4Q": "BLUFF BUSTING: Catch Bluffs Like a Poker Pro (5 Step Guide)",
  "bqkz5_tVa2A": "Stop Wasting Time Reviewing Hands (Do This Instead)",
  "ewfxSHN09CU": "How I Know When to Hero Call (Everyone Is Bluffing in 2026)",
  "gxnkA5P-Gvw": "95% of Pots Are Multiway (The System That Fixes Your Winrate)",
  "iH5u6mbPbqM": "90% of Money Is Won on the River (The System That Fixes Your Winrate)",
  "jZSssZZAw3Y": "The 3 Questions That Make Poker Feel EASY (Even Out of Position)",
  "pEewzFHvZgM": "Live Poker PREFLOP BIBLE",
  "q5uzRc2fBwk": "5 UNDER BLUFFED Spots in Poker (Just FOLD!)",
  "rdWIudnHDjY": "Don't Make These 5 Bluffing MISTAKES",
  "yxuOjh85WBc": "I Played Poker Without Looking At My Cards",
  "zX8K86Zldic": "Where Poker Players BLUFF Too Much… And Where They NEVER Bluff"
};

// Every ending as a flashcard: { key: path, end, path: [[question, answer], ...] }
const CARDS = []; (function walk(n, key, path) { if (n.do) CARDS.push({ key: key.join('.'), end: n, path }); else n.o.forEach(([k, x], i) => walk(x, [...key, i], [...path, [n, k]])); })(MAP, [], []);

if (typeof module !== 'undefined') module.exports = { MAP, TITLES, CARDS };
