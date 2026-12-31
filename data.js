if (typeof require !== 'undefined') { Object.assign(globalThis, require('./poker.js')); globalThis.SOLVED = require('./solved.js'); }

const STACKS = [
  { bb: 6, fmt: 'Tournament' }, { bb: 8, fmt: 'Tournament' }, { bb: 10, fmt: 'Tournament' }, { bb: 12, fmt: 'Tournament' }, { bb: 15, fmt: 'Tournament' },
  { bb: 25, fmt: 'Tournament' }, { bb: 40, fmt: 'Tournament' }, { bb: 100, fmt: 'Cash' }];

// 25, 40 and 100bb are hand-written approximations of solver output, not a solve. Order matters: a (all-in), then r (raise), then c (call) take what is left of each hand.
const RFI = {
  25: {
    UTG: { r: '77+,66-55:50,A8s+,A7s:50,A5s-A4s,K9s+,QTs+,JTs,T9s:60,AJo+,ATo:50,KQo' },
    UTG1: { r: '66+,55:50,A7s+,A5s-A3s,K9s+,K8s:40,QTs+,Q9s:40,JTs,J9s:50,T9s,ATo+,KQo,KJo:50' },
    LJ: { r: '55+,44:50,A3s+,A2s:50,K8s+,Q9s+,J9s+,T9s,T8s:40,98s:60,ATo+,KJo+,KTo:40,QJo:30' },
    HJ: { r: '44+,33-22:40,A2s+,K6s+,Q8s+,J8s+,T8s+,98s,87s:50,A9o+,A8o:50,KTo+,QJo,QTo:40' },
    CO: { r: '22+,A2s+,K4s+,Q7s+,J7s+,T7s+,97s+,87s,76s:60,A7o+,A5o:50,KTo+,K9o:50,QTo+,JTo' },
    BTN: { r: '22+,A2s+,K2s+,Q4s+,J6s+,T6s+,96s+,86s+,75s+,65s,54s:60,A2o+,K8o+,K7o:50,Q9o+,J9o+,T8o+,98o:50' },
    SB: { a: '88-22:50,AJo-A7o:40,K9s-K7s:20,KJo-KTo:20,JTs-J9s:20,T9s:20,98s:20', r: '99+:50,AKs-AJs:50,AKo-AQo:50,K7o-K5o:30,Q7o:30,J7o:30,Q4s-Q2s:30,95s:30', c: '22+,A2s+,K2s+,Q2s+,J3s+,T5s+,95s+,85s+,74s+,64s+,53s+,A2o+,K3o+,Q6o+,J7o+,T7o+,97o+,87o' } },
  40: {
    UTG: { r: '66+,55:50,A7s+,A6s:50,A5s-A3s,K9s+,K8s:50,QTs+,Q9s:50,JTs,J9s:50,T9s,98s:40,AJo+,ATo:40,KQo,KJo:40' },
    UTG1: { r: '55+,44:40,A3s+,A2s:50,K8s+,Q9s+,J9s+,T9s,98s:50,ATo+,KQo,KJo:70' },
    LJ: { r: '44+,33-22:40,A2s+,K7s+,K6s:50,Q9s+,Q8s:50,J9s+,J8s:50,T8s+,98s,87s:60,76s:40,ATo+,A9o:40,KJo+,KTo:40,QJo:50' },
    HJ: { r: '33+,22:50,A2s+,K5s+,Q8s+,J8s+,T8s+,97s:50,98s,87s,76s,65s:50,A9o+,A8o:50,KTo+,QJo,QTo:50,JTo:50' },
    CO: { r: '22+,A2s+,K3s+,Q6s+,J7s+,T7s+,97s+,86s+,76s,65s,54s:50,A7o+,A5o:60,KTo+,K9o:50,QTo+,JTo,T9o:40' },
    BTN: { r: '22+,A2s+,K2s+,Q2s+,J4s+,T6s+,96s+,85s+,75s+,64s+,53s+,A2o+,K7o+,K6o-K5o:50,Q9o+,Q8o:50,J9o+,T8o+,98o,87o:40' },
    SB: { r: 'TT+:60,99-77:50,AKs-ATs:60,A5s-A2s:20,KQs-KJs:50,Q4s-Q2s:40,J5s-J3s:40,T5s:40,95s-94s:40,84s:40,AKo-AJo:70,A9o-A6o:30,K8o-K5o:30,K4o-K2o:30,Q8o-Q6o:30,J7o:30,T7o:30', c: '22+,A2s+,K2s+,Q2s+,J3s+,T4s+,94s+,84s+,74s+,63s+,53s+,43s,A2o+,K2o+,Q5o+,J7o+,T7o+,97o+,87o,76o,65o' } },
  100: {
    UTG: { r: '55+,A8s+,A5s-A3s,KTs+,QTs+,JTs,T9s,98s:50,AJo+,KQo' },
    UTG1: { r: '55+,44:50,A7s+,A5s-A2s,K9s+,QTs+,JTs,T9s,98s,87s:50,AJo+,ATo:40,KQo' },
    LJ: { r: '44+,33-22:50,A2s+,K9s+,Q9s+,J9s+,T9s,98s,87s,76s:50,ATo+,KJo+' },
    HJ: { r: '33+,22:50,A2s+,K7s+,Q9s+,J9s+,T8s+,97s:50,98s,87s,76s,65s,ATo+,A9o:50,KJo+,KTo:50,QJo' },
    CO: { r: '22+,A2s+,K4s+,Q7s+,J8s+,T8s+,97s+,86s+,76s,65s,54s,A8o+,KTo+,QTo+,JTo' },
    BTN: { r: '22+,A2s+,K2s+,Q3s+,J5s+,T6s+,96s+,85s+,75s+,64s+,53s+,43s,A3o+,A2o:50,K8o+,Q9o+,J9o+,T8o+,98o' },
    SB: { r: '22+,A2s+,K2s+,Q4s+,J6s+,T6s+,96s+,85s+,75s+,64s+,54s,A4o+,K8o+,Q9o+,J9o+,T9o' } } };

// VS[stack][opener group][your seat]. IP = you act behind the opener and are not in the blinds.
const VS = {
  25: {
    EP: { IP: { a: 'JJ-TT:60,AKo:70,AKs:30,AQs:30', r: 'QQ+,AKs:30', c: 'JJ-88,77:50,AKs-ATs,KQs-KJs,KTs:50,QJs:60,JTs:50,AQo:50' }, SB: { a: 'JJ-99:60,AKo:80,AKs:50,AQs:50,AJs:30', r: 'QQ+', c: 'JJ-77,66-55:40,AKs-ATs,KQs-KTs,QJs,JTs,AQo:50' }, BB: { a: 'QQ:30,JJ-TT:50,AKo:70,AKs:40,AQs:30', r: 'KK+,QQ:50,A5s:20', c: 'QQ-22,AKs-A2s,KQs-K2s,QJs-Q4s,JTs-J6s,T9s-T6s,98s-96s,87s-85s,76s-74s,65s-64s,54s-53s,43s,AKo-A7o,A5o,KQo-KTo,QJo-QTo,JTo,T9o:50' } },
    MP: { IP: { a: 'JJ-88:60,AKo,AQo:50,AKs:50,AQs:50,AJs:30,A5s:20', r: 'QQ+,AKs:30', c: 'JJ-66,AKs-ATs,A9s:50,KQs-KTs,QJs-QTs:70,JTs,T9s:50,AQo:50,AJo:30,KQo:30' }, SB: { a: 'JJ-77:70,66:40,AKo-AQo,AKs-AJs:60,ATs:40,KQs:40,AJo:40', r: 'QQ+', c: 'JJ-55,AKs-A9s,KQs-K9s,QJs-QTs,JTs,T9s,AJo:40,KQo:40' }, BB: { a: 'JJ-88:60,77:30,AKo-AQo:80,AKs-AQs:60,AJs:40,A5s-A4s:30', r: 'QQ+', c: 'JJ-22,AKs-A2s,KQs-K2s,QJs-Q2s,JTs-J5s,T9s-T6s,98s-95s,87s-85s,76s-74s,65s-63s,54s-53s,43s,AKo-A4o,A3o:50,KQo-K9o,QJo-Q9o,JTo-J9o,T9o,98o:50' } },
    CO: { IP: { a: 'JJ-77:70,66-55:50,44:30,AKo-AQo,AJo:60,AKs-ATs:50,KQs:40,A5s-A4s:30,KQo:30', r: 'QQ+', c: 'JJ-55,AKs-A8s,KQs-K9s,QJs-Q9s,JTs-J9s,T9s,98s:50,AJo:40,ATo:40,KQo:50,KJo:40' }, SB: { a: 'JJ-66:80,55-44:60,33-22:40,AKo-AJo,ATo:60,AKs-A9s:60,A5s-A4s:50,KQs-KJs:50,KQo:50', r: 'QQ+', c: 'JJ-44,AKs-A7s,KQs-K9s,QJs-Q9s,JTs-J9s,T9s,KQo' }, BB: { a: 'JJ-66:60,55-22:40,AKo-AJo:80,ATo:50,AKs-ATs:50,A9s-A7s:30,A5s-A4s:30,KQs-KJs:30,KQo:30', r: 'QQ+', c: 'JJ-22,AKs-A2s,KQs-K2s,QJs-Q2s,JTs-J3s,T9s-T5s,98s-95s,87s-84s,76s-74s,65s-63s,54s-52s,43s-42s,32s:50,AKo-A2o,KQo-K7o,K6o:50,QJo-Q8o,JTo-J8o,T9o-T8o,98o-97o,87o,76o:50' } },
    BTN: { SB: { a: 'JJ-55,44-22:70,AKo-A9o,A8o-A7o:50,AKs-A7s:70,A5s-A2s:60,KQs-KTs:60,K9s:40,QJs-QTs:50,JTs:50,KQo-KJo:70,KTo:30', r: 'QQ+', c: 'AKs-A2s,KQs-K7s,QJs-Q9s,JTs-J9s,T9s-T8s,98s,KQo-KTo,QJo:50' }, BB: { a: 'JJ-55:70,44-22:60,AKo-ATo:80,A9o-A7o:50,AKs-A8s:50,A7s-A2s:30,KQs-KTs:40,QJs-QTs:30,JTs:30,KQo-KJo:40', r: 'QQ+', c: 'JJ-22,AKs-A2s,KQs-K2s,QJs-Q2s,JTs-J2s,T9s-T3s,98s-94s,87s-84s,76s-73s,65s-63s,54s-52s,43s-42s,32s,AKo-A2o,KQo-K3o,K2o:50,QJo-Q6o,JTo-J7o,T9o-T7o,98o-97o,87o-86o,76o,65o' } },
    SB: { BB: { a: 'JJ-22:60,AKo-A7o:60,A6o-A2o:30,AKs-A7s:40,KQs-KTs:30,KQo-KTo:40,QJs-QTs:20', r: 'QQ+', c: 'JJ-22,AKs-A2s,KQs-K2s,QJs-Q2s,JTs-J2s,T9s-T2s,98s-93s,87s-83s,76s-73s,65s-62s,54s-52s,43s-42s,32s,AKo-A2o,KQo-K2o,QJo-Q3o,JTo-J5o,T9o-T6o,98o-96o,87o-86o,76o-75o,65o,54o' } } },
  40: {
    EP: { IP: { a: 'JJ:30,AKo:30', r: 'QQ+,AKs:70,AKo:60,AQs:30,A5s:50,A4s:30,KJs:20', c: 'JJ-77,66-55:40,AKs-ATs,KQs-KTs,QJs,QTs:40,JTs,T9s:50,AKo,AQo:70' }, SB: { a: 'JJ-TT:50,AKo:50,AQs:30', r: 'QQ+,AKs:60,AKo:50,A5s:50,KQo:20', c: 'JJ-77,66-22:40,AKs-ATs,KQs-KTs,QJs-QTs,JTs,T9s:60,AQo:60' }, BB: { a: 'JJ:30,AKo:40', r: 'KK+,QQ:60,AKs:50,AKo:30,A5s-A4s:40,K6s:20,AJo:20', c: 'QQ-22,AKs-A2s,KQs-K2s,QJs-Q4s,JTs-J6s,T9s-T6s,98s-96s,87s-85s,76s-74s,65s-64s,54s-53s,43s,AKo-A7o,A5o,KQo-KTo,QJo-QTo,JTo,T9o:50' } },
    MP: { IP: { a: 'TT-99:30,AKo:50,AQo:20', r: 'QQ+,JJ:40,AKs:70,AKo:50,AQs:30,AQo:30,A5s-A4s:50,KTs:20,KQo:30', c: 'JJ-66,55:50,AKs-A9s,KQs-KTs,QJs-QTs,JTs,T9s,98s:50,AQo,AJo:50,KQo:40' }, SB: { a: 'JJ-99:60,88:30,AKo:50,AQo:50,AQs:30,AJs:30', r: 'QQ+,AKs:50,AKo:50,AQs:30,A5s-A4s:50,KQo:30,AJo:20', c: 'JJ-66,55-22:40,AKs-A9s,KQs-K9s,QJs-QTs,JTs-J9s,T9s,98s:50,AQo:50,AJo:40' }, BB: { a: 'TT-99:30,AKo:50,AQo:30', r: 'QQ+,JJ:50,AKs:60,AKo:40,AQs:30,A5s-A3s:40,K5s:20,Q8s:20,AJo:20,KJo:20,75s:20', c: 'JJ-22,AKs-A2s,KQs-K2s,QJs-Q2s,JTs-J5s,T9s-T6s,98s-95s,87s-85s,76s-74s,65s-63s,54s-53s,43s,AKo-A4o,A3o:50,KQo-K9o,QJo-Q9o,JTo-J9o,T9o,98o:50' } },
    CO: { IP: { a: 'TT-88:40,77-66:20,AKo:60,AQo:40,AJo:20', r: 'QQ+,JJ:60,AKs:70,AKo:40,AQs:40,AJs:20,A5s-A4s:50,AJo:20,KQo:30,K9s:20', c: 'JJ-55,44-22:40,AKs-A7s,KQs-K9s,QJs-Q9s,JTs-J9s,T9s-T8s,98s,87s:60,AQo-AJo,ATo:40,KQo-KJo' }, SB: { a: 'TT-77:60,66-55:40,AKo-AQo:70,AJo:50,AJs-ATs:30', r: 'QQ+,JJ:50,AKs:60,AKo-AQo:30,AQs:50,A5s-A3s:40,KJs:30,ATo:30,KJo:30', c: 'JJ-22,AKs-A6s,KQs-K8s,QJs-Q9s,JTs-J9s,T9s-T8s,98s:60,87s:40,AJo:50,KQo' }, BB: { a: 'TT-77:30,AKo-AQo:70,AJo:30', r: 'QQ+,JJ:60,TT:30,AKs-AQs:60,AJs:30,A5s-A2s:30,K4s-K3s:30,Q6s-Q5s:30,J7s:30,96s:30,85s:20,A8o:20,KTo:20,QTo:20', c: 'JJ-22,AKs-A2s,KQs-K2s,QJs-Q2s,JTs-J3s,T9s-T5s,98s-95s,87s-84s,76s-74s,65s-63s,54s-52s,43s-42s,32s:50,AKo-A2o,KQo-K7o,K6o:50,QJo-Q8o,JTo-J8o,T9o-T8o,98o-97o,87o,76o:50' } },
    BTN: { SB: { a: 'TT-55:60,44-22:40,AKo-ATo:70,ATs-A8s:30,KQo:30', r: 'QQ+,JJ:60,AKs:50,AKo-AQo:30,AQs:50,AJs:40,A5s-A2s:40,K9s-K7s:30,Q9s:30,A9o-A8o:30,KTo:30,QJo:30', c: 'JJ-22,AKs-A2s,KQs-K6s,QJs-Q8s,JTs-J8s,T9s-T8s,98s-97s,87s:60,76s:50,AJo-ATo:30,KQo-KJo,KTo:40' }, BB: { a: 'TT-55:40,44-22:20,AKo-ATo:60,ATs-A9s:20,KQo:30', r: 'QQ+,JJ:70,TT:40,AKs-AJs:50,AKo:40,A5s-A2s:20,K5s-K2s:30,Q5s-Q2s:30,J6s-J5s:30,T6s:30,95s:30,84s:20,A7o-A5o:20,K9o-K8o:20,Q9o:20,J9o:20', c: 'JJ-22,AKs-A2s,KQs-K2s,QJs-Q2s,JTs-J2s,T9s-T3s,98s-94s,87s-84s,76s-73s,65s-63s,54s-52s,43s-42s,32s,AKo-A2o,KQo-K3o,K2o:50,QJo-Q6o,JTo-J7o,T9o-T7o,98o-97o,87o-86o,76o,65o' } },
    SB: { BB: { a: 'TT-55:40,44-22:30,AKo-A9o:50,ATs-A8s:20,KQo-KJo:30', r: 'QQ+,JJ:50,AKs-AQs:50,AKo:50,K4s-K2s:20,Q5s-Q3s:30,J5s-J4s:30,95s:30,A4o-A2o:20,K7o-K5o:30,Q8o-Q7o:20', c: 'JJ-22,AKs-A2s,KQs-K2s,QJs-Q2s,JTs-J2s,T9s-T2s,98s-93s,87s-83s,76s-73s,65s-62s,54s-52s,43s-42s,32s,AKo-A2o,KQo-K2o,QJo-Q3o,JTo-J5o,T9o-T6o,98o-96o,87o-86o,76o-75o,65o,54o' } } },
  100: {
    EP: { IP: { r: 'QQ+,JJ:30,AKs,AKo:80,AQs:50,AJs:30,A5s,A4s:50,KQs:40,KJs:30', c: 'JJ-88,77-66:60,AKo,AQs-ATs,KQs-KTs:70,QJs,QTs:40,JTs,T9s:50,AQo:50' }, SB: { r: 'JJ+,TT:50,AKs-AQs,AJs:50,AKo,A5s,A4s:50,KQs,KJs:50', c: 'TT-88:50,AJs:50' }, BB: { r: 'QQ+,JJ:30,AKs,AKo:70,AQs:30,A5s-A4s,KTs:20,76s:20', c: 'JJ-22,AKo,AQs-A2s,KQs-K9s,QJs-Q9s,JTs-J9s,T9s-T8s,98s-97s,87s-86s,76s,65s,54s,AQo-AJo,KQo' } },
    MP: { IP: { r: 'JJ+,TT:50,AKs-AQs,AJs:50,ATs:30,AKo,AQo:50,KQs:60,KJs:40,A5s-A4s,A3s:50,76s:20', c: 'TT-66,55-44:50,AJs-ATs,A9s:30,KQs-KTs,QJs-QTs,JTs,T9s,98s:60,87s:40,AQo,KQo:30' }, SB: { r: 'TT+,99:50,AKs-ATs,A5s-A4s,AKo-AQo,KQs-KTs,QJs,AJo:30,KQo:30', c: '99:50,88:50,77:50,JTs:50' }, BB: { r: 'JJ+,TT:40,AKs-AQs,AJs:30,AKo,AQo:30,A5s-A3s,KJs:20,K9s:30,T8s:20,76s:30,65s:30', c: 'TT-22,AJs-A2s,KQs-K6s,QJs-Q8s,JTs-J8s,T9s-T8s,98s-97s,87s-86s,76s-75s,65s-64s,54s,AQo-ATo,KQo-KJo,QJo' } },
    CO: { IP: { r: 'TT+,99:50,88:20,AKs-AJs,ATs:60,A9s:30,AKo-AQo,AJo:50,KQs-KJs,KTs:50,K9s:30,KQo:50,QJs:40,A5s-A3s,76s:20,65s:30', c: '99-44,33-22:50,ATs-A6s,KTs-K9s,QJs-Q9s,JTs-J9s,T9s-T8s,98s,87s,76s,65s,AJo-ATo,KQo-KJo' }, SB: { r: '88+,77:50,66:30,AKs-A8s,A5s-A3s,AKo-AJo,ATo:30,KQs-K9s,QJs-QTs,JTs-J9s:70,T9s:70,KQo,98s:30,87s:30' }, BB: { r: 'TT+,99:40,AKs-AJs,ATs:40,AKo-AQo,AJo:30,KQs:70,KJs:40,A5s-A2s:70,K7s-K6s:40,Q8s:40,J8s:30,T7s:40,97s:30,86s:40,75s:30,65s:30,54s:30,KQo:30', c: '99-22,ATs-A2s,KQs-K2s,QJs-Q6s,JTs-J7s,T9s-T7s,98s-96s,87s-85s,76s-75s,65s-64s,54s-53s,AJo-A9o,KQo-KTo,QJo-QTo,JTo' } },
    BTN: { SB: { r: '66+,55:50,44:30,AKs-A7s,A6s:50,A5s-A3s,A2s:50,AKo-ATo,A9o:40,KQs-K8s,K7s:40,QJs-Q9s,JTs-J9s,T9s-T8s,98s-97s:60,87s:60,76s:50,65s:40,KQo-KJo,KTo:40,QJo:40' }, BB: { r: '99+,88:40,AKs-ATs,A9s:40,AKo-AJo,ATo:40,KQs-KTs,QJs:60,QTs:40,JTs:50,A5s-A2s:70,K6s-K4s:40,Q7s-Q6s:40,J7s:40,T7s:40,96s:40,85s:40,74s:40,64s:40,53s:40,43s:30,KQo:70,KJo:30,A5o-A4o:20', c: '88-22,A9s-A2s,K9s-K2s,QJs-Q2s,JTs-J4s,T9s-T6s,98s-95s,87s-84s,76s-74s,65s-63s,54s-52s,43s-42s,32s:50,ATo-A2o,KQo-K8o,QJo-Q9o,JTo-J9o,T9o-T8o,98o,87o:50' } },
    SB: { BB: { r: 'TT+,99:50,AKs-AJs,ATs:50,AKo-AQo,AJo:50,KQs-KJs,A5s-A2s:50,K5s-K3s:40,Q6s-Q5s:40,J6s-J5s:40,T6s:50,95s:50,85s-84s:40,74s:40,63s:40,K7o-K6o:30,Q8o:30,J8o:30', c: '99-22,ATs-A2s,KTs-K2s,QJs-Q2s,JTs-J3s,T9s-T5s,98s-95s,87s-84s,76s-74s,65s-63s,54s-52s,43s-42s,32s,AJo-A2o,KQo-K5o,QJo-Q8o,JTo-J8o,T9o-T8o,98o-97o,87o,76o' } } } };

// THREE[stack][your opening group][IP or OOP against the 3-bettor]. At 25bb the 3-bet is all-in, so it is call or fold.
const T25 = { EP: { c: 'TT+,99:60,AQs+,AJs:50,AKo,AQo:50' }, LP: { c: '77+,66:50,ATs+,A9s:50,AJo+,ATo:60,KQs,KJs:40,KQo:30' } };
const THREE = {
  25: { EP: { IP: T25.EP, OOP: T25.EP }, LP: { IP: T25.LP, OOP: T25.LP } },
  40: {
    EP: { OOP: { a: 'QQ-JJ:70,AKs:70,AKo,A5s:30', r: 'KK+:40', c: 'KK+,QQ-99,AKs-AJs,KQs,KJs:40,AQo:30' }, IP: { a: 'QQ-JJ:60,AKs:50,AKo:80,A5s:30', r: 'KK+:40', c: 'KK+,QQ-77,AKs-ATs,KQs-KTs:80,QJs,JTs,T9s:50,AKo,AQo:50' } },
    LP: { OOP: { a: 'QQ-TT:70,99:40,AKs:70,AKo,AQs:30,AQo:40,A5s-A4s:50', r: 'KK+:40', c: 'KK+,QQ-77,AKs-ATs,KQs-KTs,QJs-QTs,JTs,AQo:50,AJo:30' }, IP: { a: 'QQ-99:60,88:40,AKo,AKs:60,AQs:30,AQo:50,A5s-A4s:50', r: 'KK+:40', c: 'KK+,QQ-55,AKs-A8s,KQs-K9s,QJs-Q9s,JTs-J9s,T9s-T8s,98s,87s:60,AQo-AJo,KQo:60' } } },
  100: {
    EP: { OOP: { r: 'KK+,QQ:40,AKs:60,AKo:40,A5s:50', c: 'QQ-99,88:40,AKs-AQs,AJs:50,KQs:60,AKo' }, IP: { r: 'KK+,QQ:30,AKs:40,AKo:40,A5s:50', c: 'QQ-77,66-55:50,AKs-ATs,KQs-KJs,KTs:50,QJs:60,JTs:70,T9s:60,AKo,AQo:40' } },
    LP: { OOP: { r: 'QQ+,JJ:50,AKs,AKo,AQs:30,A5s-A4s,A3s:40,KJs:20,AJo:20', c: 'JJ-88,77-66:50,AQs-ATs,KQs-KTs,QJs-QTs:70,JTs,T9s:60,98s:40,AQo:70' }, IP: { r: 'QQ+,JJ:50,AKs,AKo,AQs:20,A5s-A4s:70,K9s:20,AJo:30', c: 'JJ-66,55-44:50,AQs-A8s,A5s-A4s,KQs-K9s,QJs-Q9s:80,JTs-J9s,T9s-T8s,98s,87s,76s:70,65s:50,AQo-AJo,KQo' } } } };

const group = p => ({ UTG: 'EP', UTG1: 'EP', LJ: 'MP', HJ: 'MP' })[p] || p;
const cache = {};
// villain earlier than hero = villain opened; villain later = hero opened and got 3-bet; no villain = folded to hero. Null when the spot can't happen.
function getChart(bb, hero, villain) {
  const key = [bb, hero, villain].join(); if (key in cache) return cache[key];
  const h = POS.indexOf(hero), v = villain ? POS.indexOf(villain) : -1, short = bb <= 15, dec = s => [...s].map(x => 'abcdefghijk'.indexOf(x) / 10);
  let title, note = '', parts, names, mask = Array(169).fill(1);
  if (!villain) {
    if (hero === 'BB') return cache[key] = null;
    title = `${hero}: folded to you`; names = { a: 'All-in', r: 'Raise', c: 'Limp' };
    if (short) parts = { a: dec(SOLVED[bb].shove[hero]) }; else parts = RFI[bb][hero];
    note = short ? 'All-in or fold.' : hero === 'SB' && bb === 100 ? 'Raise or fold. Solvers also limp some hands here.' : '';
  } else if (v < h) {
    title = `${hero} against ${villain} ${short ? 'all-in' : 'open'}`; names = { a: 'All-in', r: '3-bet', c: 'Call' };
    if (short) parts = { c: dec(SOLVED[bb].call[villain + '-' + hero]) }; else parts = VS[bb][group(villain)][h < 6 ? 'IP' : hero];
  } else {
    if (short) return cache[key] = null;
    title = `${hero}: you opened, ${villain} ${bb === 25 ? 'went all-in' : '3-bet'}`; names = { a: 'All-in', r: '4-bet', c: 'Call' };
    parts = THREE[bb][h < 4 ? 'EP' : 'LP'][v > 5 && hero !== 'SB' ? 'IP' : 'OOP']; mask = getChart(bb, hero).f.r;
    note = 'Dark squares are hands you would not have opened.';
  }
  const left = Array(169).fill(1), f = {};
  for (const k of ['a', 'r', 'c']) if (parts[k]) f[k] = (Array.isArray(parts[k]) ? parts[k] : parseRange(parts[k])).map((x, i) => { const y = mask[i] ? Math.min(x, left[i]) : 0; left[i] -= y; return y; });
  f.f = left.map((x, i) => mask[i] ? x < .001 ? 0 : x : 0);
  return cache[key] = { title, note, f, names: { ...names, f: 'Fold' }, mask, solved: short, spot: !villain ? 'Folded to you' : v < h ? (short ? 'Facing an all-in' : 'Facing an open') : 'Facing a 3-bet' };
}

// Flow charts, from two Hungry Horse Poker videos. * = only if they bluff too little later, ** = only if they bluff too much later, † = see the note.
const HANDTYPES = {
  CPFS: ['Can play for stacks', 'Beats other strong hands: two pair, sets, straights, flushes.'],
  THICK: ['Thick value', 'Good for about three streets: overpairs, top pair with a big kicker.'],
  THIN: ['Thin value', 'Good for one or two streets: second pair, top pair with a weak kicker.'],
  SDV: ['Showdown value', 'Sometimes best, but hates big bets: small pairs, ace high.'],
  DRAWS: ['Draw', 'Flush draws and straight draws.'],
  'HE DRAWS': ['High equity draw', 'Big flush draws and open-ended straight draws.'],
  'LE DRAWS': ['Low equity draw', 'Gutshots.'],
  AIR: ['Air', 'No pair, no draw, nothing much.'] };
const ACTS = { DONK: 'Bet into them', BET: 'Bet', CHECK: 'Check', XR: 'Check-raise', XC: 'Check-call', XF: 'Check-fold' };
const V1 = { name: "You're Playing Every Spot Wrong as the Preflop Caller", url: 'https://www.youtube.com/watch?v=3mLfzMp998g' }, V2 = { name: '95% of Pots Are Multiway', url: 'https://www.youtube.com/watch?v=gxnkA5P-Gvw' };
const FLOWS = [
  { id: 'flop', name: 'Flop', src: V1, at: 101,
    note: 'On a dry board that rarely changes, a small bet tells you nothing. Assume strong.',
    b: { Strong: { XR: ['CPFS', 'THICK*'], XC: ['THICK**', 'THIN', 'DRAWS'], XF: ['SDV', 'AIR'] }, Weak: { XR: ['CPFS', 'THICK*', 'DRAWS'], XC: ['THICK**', 'THIN', 'SDV'], XF: ['AIR'] } } },
  { id: 'turn', name: 'Turn', src: V1, at: 683,
    note: 'Against a strong range, call with good draws and fold weak ones.',
    b: { Strong: { XR: ['CPFS'], XC: ['THICK', 'THIN', 'DRAWS'], XF: ['DRAWS', 'SDV', 'AIR'] }, Weak: { DONK: ['CPFS', 'THICK*'], XR: ['DRAWS'], XC: ['THICK**', 'THIN', 'SDV'], XF: ['AIR'] } } },
  { id: 'river', name: 'River', src: V1, at: 1051,
    note: 'Raise size: against a strong range, raise small as a bluff and huge for value. Against a weak range, do the reverse.',
    b: { Strong: { XR: ['CPFS', 'AIR**'], XC: ['THICK**', 'THIN**', 'SDV**'], XF: ['THICK*', 'THIN*', 'SDV*', 'AIR*'] }, Weak: { DONK: ['CPFS', 'THICK*'], XR: ['THIN*', 'SDV*', 'AIR'], XC: ['THICK**', 'THIN**', 'SDV**'] } } },
  { id: 'checked', name: 'Turn after a checked flop', src: V1, at: 1461,
    note: '† Raise showdown hands only when your cards block their two pairs, such as holding a 5 when A5 is their best hand.',
    b: { 'Likely, capped': { XR: ['CPFS', 'THICK', 'DRAWS', 'AIR'], XC: ['THIN', 'SDV'], XF: [] }, 'Likely, not capped': { XR: ['CPFS', 'SDV†'], XC: ['THICK', 'THIN', 'DRAWS'], XF: ['AIR'] }, Unlikely: { BET: ['CPFS', 'THICK', 'THIN', 'DRAWS', 'AIR'], XR: [], XC: ['SDV'], XF: [] } } },
  { id: 'multiway', name: 'Multiway', src: V2, at: 64,
    note: 'Hands lose value with more players in. King-jack on J92 is worth three bets heads-up, but only about two against three players.',
    b: { Yes: { CHECK: ['CPFS', 'THIN', 'SDV', 'HE DRAWS', 'LE DRAWS', 'AIR'], BET: ['THICK'] }, No: { CHECK: ['THIN', 'LE DRAWS', 'AIR'], BET: ['CPFS', 'THICK', 'HE DRAWS'] } } }];
const flowAnswers = (id, branch, hand, over) => Object.entries(FLOWS.find(f => f.id === id).b[branch]).filter(([, hs]) => hs.some(h => h.replace(/[*†]/g, '') === hand && (h.endsWith('**') ? over : !h.endsWith('*') || !over))).map(([a]) => a);

// Preflop spots from Hungry Horse Poker videos, 200bb cash unless a line says otherwise. Each answer lists only hands his advice clearly covers;
// hands he calls borderline or doesn't mention are left out, so the drill never asks about them. 'Call|Fold' means either is fine.
const HJOPEN = '44+,A2s+,K7s+,Q8s+,J8s+,T8s+,ATo+,KJo+', BTNOPEN = '22+,A2s+,K2s+,Q2s+,J5s+,T8s+,97s+,86s+,75s+,A4o+,KTo+,QTo+,JTo';
const SPOTS = [
  { name: 'First in, early seat', src: 'pEewzFHvZgM 2:48', opts: ['Raise', 'Fold'], lines: ['200bb deep. You’re in an early seat.', 'Nobody has acted yet.'], a: {
    Raise: ['66+,A9s+,A5s-A3s,KTs+,QTs+,JTs,98s,76s,65s,AQo+', 'He opens about 12% here: pairs, strong aces and suited hands that can make the nuts.'],
    Fold: ['44-22,A8s-A6s,A2s,AJo-A7o,KQo-KTo,QJo,K7s-K5s,Q7s-Q6s', 'Too weak this early when deep. Offsuit hands like ace-jack make one pair, and that isn’t enough for all the money.'] } },
  { name: 'First in, early seat, 100bb', src: 'pEewzFHvZgM 3:26', opts: ['Raise', 'Fold'], lines: ['Only 100bb deep. You’re in an early seat.', 'Nobody has acted yet.'], a: {
    Raise: ['77+,A9s+,KTs+,QJs,AJo+,KQo', 'With less money behind, making a strong top pair matters most. That’s why ace-jack and king-queen offsuit get added.'],
    Fold: ['98s,87s,76s,65s,54s,A6s,A2s,ATo-A7o,KJo-KTo,QJo,33-22', 'He cuts suited connectors when shallow. There isn’t enough money behind to pay for the times they hit.'] } },
  { name: 'First in, hijack', src: 'pEewzFHvZgM 3:51', opts: ['Raise', 'Fold'], lines: ['200bb deep. You’re in the hijack, two seats before the button.', 'Everyone folds to you.'], a: {
    Raise: [HJOPEN, 'About 20% of hands: fours and up, every suited ace, king-seven suited and up, and the better offsuit high cards.'],
    Fold: ['33-22,K5s-K2s,Q6s-Q4s,J6s-J5s,A8o-A4o,K9o-K7o,Q9o,J9o', 'Outside his 20%. Wait for the button to open these.'] } },
  { name: 'First in, button', src: 'pEewzFHvZgM 4:31', opts: ['Raise', 'Fold'], lines: ['200bb deep. You’re on the button with average players in the blinds.', 'Everyone folds to you.'], a: {
    Raise: [BTNOPEN, 'About 44% of hands: down to ace-four offsuit, all suited kings and queens, and jack-five suited. Play tighter if you’re newer.'],
    Fold: ['A3o-A2o,K4o-K2o,Q6o-Q4o,J6o-J5o,T6o,95o,J3s-J2s,T3s-T2s,93s-92s,82s', 'Below his 44%. With two very passive weak players in the blinds he opens almost everything.'] } },
  { name: 'Early limper', src: 'pEewzFHvZgM 5:52', opts: ['Raise big', 'Fold'], lines: ['200bb deep. The first player limps (just calls the blind).', 'You’re next, with the whole table still to act.'], a: {
    'Raise big': ['88+,ATs+,KTs+,QJs,AQo+', 'Early limpers don’t plan to fold, so raise big with hands that beat what they call with.'],
    Fold: ['44-22,K8s-K2s,Q8s-Q6s,J8s-J7s,86s,75s,64s,A9o-A6o,KTo-K9o,QTo', 'An early limp is usually a decent hand, and many players can still wake up behind you.'] } },
  { name: 'Weak player raises early', src: 'TDSBx9W6QrU 13:22', opts: ['Re-raise', 'Call', 'Fold'], lines: ['A fairly tight weak player raises early. They play about 15% of hands.', 'You’re also in an early seat.'], a: {
    'Re-raise': ['88+,AJs+,A5s-A4s,KQs,AQo+', 'Away from the button and big blind he re-raises or folds. You want them alone, with position.'],
    Fold: ['55-22,AJo-A8o,KQo-KTo,QJo,A8s-A6s,K8s-K6s,Q8s,J8s', 'Not good enough to re-raise, and he doesn’t just call here.'] } },
  { name: 'Loose player raises, you’re on the button', src: 'pEewzFHvZgM 8:19', opts: ['Re-raise', 'Call', 'Fold'], lines: ['A loose, weak player raises. They play about 30% of hands.', 'You’re on the button.'], a: {
    'Re-raise': ['22+,A2s+,K6s+,QTs+,JTs,T9s,98s,87s,76s,65s,AJo+,KQo', 'He re-raises very wide here to play a big pot alone, in position, against a weaker player. Calling is rare.'],
    Fold: ['K3s-K2s,Q4s-Q2s,J5s-J3s,K7o-K5o,Q8o-Q7o,J8o-J7o,T7o,A5o-A2o', 'Even against a loose player these are too weak.'] } },
  { name: 'Very tight player raises, you’re on the button', src: 'TDSBx9W6QrU 13:54', opts: ['Re-raise', 'Call', 'Fold'], lines: ['A very tight player raises. They only raise about 7% of hands.', 'You’re on the button.'], a: {
    'Re-raise': ['QQ+,AKs', 'Only re-raise the very top. Their range is too strong for anything else.'],
    Call: ['TT-22,A5s-A4s', 'On the button he calls with pairs and hands like ace-five suited.'],
    Fold: ['ATo-A7o,KJo-K9o,QJo-QTo,JTo,K8s-K5s,Q8s-Q6s,J7s', 'You’ll be beaten by better high cards too often against a range this strong.'] } },
  { name: 'Very tight player raises, you’re in the big blind', src: 'pEewzFHvZgM 9:55', opts: ['Re-raise', 'Call', 'Fold'], lines: ['A very tight player raises to 4bb. They only raise about 7% of hands.', 'Everyone folds to you in the big blind.'], a: {
    'Re-raise': ['QQ+,AKs,AKo', 'Only your very best hands. They won’t fold, so bluffs lose money.'],
    Call: ['TT-77,AJs-ATs', 'Good enough to see a flop, not good enough to re-raise a range this strong.'],
    Fold: ['A8o-A2o,K9o-K7o,Q9o-Q8o,J8o-J7o,T7o', 'He defends the big blind fairly tight against a player like this.'] } },
  { name: 'Loose player raises, you’re in the big blind', src: 'TDSBx9W6QrU 11:34', opts: ['Re-raise', 'Call', 'Fold'], lines: ['A loose player raises. They play about 30% of hands.', 'Everyone folds to you in the big blind.'], a: {
    'Re-raise': ['77+,A9s+,K5s+,QTs+,JTs,AJo+,KQo', 'He re-raises all his good hands here. Bigger pots against weak players also make the rake hurt less.'],
    'Call|Fold': ['63s,42s,32s', 'The one mistake is re-raising. The worst suited hands never re-raise.'] } },
  { name: 'A raise and a call before you', src: 'pEewzFHvZgM 11:58', opts: ['Re-raise', 'Call', 'Fold'], lines: ['The hijack raises and the cutoff calls.', 'You’re on the button.'], a: {
    'Re-raise': ['77+,ATs+,KTs+,QJs,AJo+,KQo', 'There’s extra money in the pot and the caller rarely has a great hand. Use good hands, because you’ll often get called.'],
    'Call|Fold': ['75s,65s,54s,K6s-K2s,A4s-A2s', 'The one mistake is re-raising. You’ll usually see a flop, so he only re-raises hands that beat what calls.'] } },
  { name: 'Passive player re-raises, you act first after the flop', src: 'pEewzFHvZgM 13:11', opts: ['4-bet', 'Call', 'Fold'], lines: ['You raise in the hijack. A passive player on the button re-raises.', 'You’ll act first after the flop.'], a: {
    '4-bet': ['KK+', 'They only re-raise great hands, so only the very top wants more money in.'],
    Call: ['JJ-88', 'He prefers pairs here, because they can flop something hidden and huge.'],
    Fold: ['AQo-ATo,KQo-KJo,K8s-K7s,Q8s,J8s', 'Offsuit high cards get you in trouble. Folding a lot is how you beat someone who rarely re-raises.'] } },
  { name: 'Aggressive player re-raises, you act first after the flop', src: 'pEewzFHvZgM 14:14', opts: ['4-bet', 'Call', 'Fold'], lines: ['You raise in the hijack. An aggressive player on the button re-raises.', 'You’ll act first after the flop.'], a: {
    '4-bet': ['TT+,AQs+,KQs,AKo', 'They call a lot in position, so 4-bet hands that beat what they call with, like ace-ten suited.'],
    'Call|Fold': ['A6s,A4s,A2s', 'The one mistake is 4-betting. Weak suited aces are a common 4-bet bluff, but better suited aces just call you.'] } },
  { name: 'Passive player re-raises, you’re on the button', src: 'TDSBx9W6QrU 21:28', opts: ['4-bet', 'Call', 'Fold'], lines: ['You raise the button. A very passive player in the small blind re-raises.', 'You’ll act last after the flop.'], a: {
    '4-bet': ['AA', 'Aces are the only hand he’s really happy to 4-bet here. Deep, never trap with them.'],
    Call: ['QQ-88,AQs-ATs,KQs-KJs,QJs,JTs', 'Position lets you call a lot and outplay them later.'],
    Fold: ['A9o-A4o,KTo,QTo', 'Weak offsuit hands can’t stand up to such a strong range, even in position.'] } },
  { name: 'Aggressive player re-raises, you’re on the button', src: 'TDSBx9W6QrU 22:00', opts: ['4-bet', 'Call', 'Fold'], lines: ['You raise the button. A good, aggressive player who can fold re-raises from the small blind.', 'You’ll act last after the flop.'], a: {
    '4-bet': ['KK+,AKs,A7s-A6s,A3s-A2s', 'The one spot for 4-bet bluffs: the top of your range plus your worst suited aces, which block aces and ace-king.'],
    Call: ['JJ-99,AQs,KQs', 'Strong hands in the middle play well as a call when you have position.'],
    Fold: ['A8o-A4o,KTo,QTo', 'Too weak to call and not the hands he picks to bluff.'] } },
  { name: 'A raise and a tight re-raise before you', src: 'TDSBx9W6QrU 24:20', opts: ['4-bet', 'Call', 'Fold'], lines: ['One player raises. A tight player re-raises.', 'You haven’t put any money in yet.'], a: {
    '4-bet': ['QQ+,AKs', 'He 4-bets or folds here. Calling shows everyone what you have and lets the first player push you out.'],
    Fold: ['TT-55,AQo-AJo,AJs-ATs,KQs-KJs,KQo,QJs,JTs,A5s', 'It looks pretty, but he doesn’t call re-raises cold, and a tight player has you beaten.'] } },
  { name: 'A raise and a loose re-raise before you', src: 'TDSBx9W6QrU 24:59', opts: ['4-bet', 'Call', 'Fold'], lines: ['One player raises. An aggressive player who re-raises a lot re-raises.', 'You haven’t put any money in yet.'], a: {
    '4-bet': ['TT+,AJs+,KQs,AQo+', 'Against a wide re-raise he 4-bets a bit wider, still with his best hands.'],
    Fold: ['77-22,A9s-A6s,A4s-A2s,ATo,KJo,QJo,98s,87s,76s', 'He still doesn’t just call here, and doesn’t bluff with weak suited aces.'] } },
  { name: 'You re-raised and got 4-bet', src: 'pEewzFHvZgM 20:07', opts: ['5-bet', 'Call', 'Fold'], lines: ['You re-raise. A passive weak player 4-bets.', 'You’ve never seen them do it as a bluff.'], a: {
    '5-bet': ['AA', 'Against weak players he 5-bets aces and only aces. They won’t fold, and nothing else is ahead.'],
    Fold: ['QQ-88,AKs,AKo,AQs-AJs,A5s,KQs,AQo', 'A passive player’s 4-bet is mostly aces and kings. He folds everything below kings here.'] } },
  { name: 'Good player raises early, weak players behind', src: 'pEewzFHvZgM 21:25', opts: ['Re-raise', 'Call', 'Fold'], lines: ['A strong pro raises from the first seat. You’re also in an early seat.', 'Most of the players behind you are weak.'], a: {
    'Re-raise': ['KK+,AKs,A5s,KJs', 'He re-raises the very top plus a few of his weakest playable hands, so the pro can’t read him.'],
    Call: ['QQ-TT,AQs-AJs,KQs', 'Calling lets the weak players in, and they’re the ones who make the big mistakes.'],
    Fold: ['ATo-A8o,KJo-KTo,QJo-QTo,K8s-K6s,Q8s-Q7s,J8s', 'A pro’s early raise is strong and there are many players left.'] } }];

// [question, options, index of the right one, why, time in the multiway video]
const READS = [
  ['Four players see Q♥7♠6♥. You bet K♠K♣. Everyone folds to the big blind, last to act, who check-raises.', ['Fold', 'Call down', 'Re-raise all-in'], 0, 'They could have just called with a draw to close the action. A check-raise here is rarely a bluff.', '32:39'],
  ['Four players see Q♥7♠6♥. You bet K♠K♣ and only the big blind calls. The turn is the 5♣ and they bet big into you.', ['Fold', 'Call', 'Raise'], 0, 'Calling the flop and then leading big usually means two pair or better.', '33:11'],
  ['Three players see a wet flop with you, and only the button acts after you. You bet a nut flush draw. The button calls right away and the others fold. The turn misses.', ['Stop bluffing', 'Bet big again', 'Bet small again'], 0, 'A call from the very next player shows a strong range that won’t fold much.', '28:06'],
  ['Three players see a wet flop with you, and only the button acts after you. You bet a set. The button calls right away and the others fold. The turn is a blank.', ['Bet very big', 'Bet small', 'Check'], 0, 'Their range is strong and won’t fold, so charge it the most and set up a river all-in.', '27:35'],
  ['Five players see J-9-6 with two spades. The small blind, who only called preflop, bets small into you, the raiser.', ['Treat it as strong', 'Treat it as weak and raise', 'It means nothing'], 0, 'Betting into the raiser means much more multiway than heads-up, even at a small size.', '31:45'],
  ['You raise and three call. On Q-7-4 with two hearts everyone checks. What can the two players in position still have?', ['Sometimes top pair', 'Nothing better than a small pair', 'Mostly sets'], 0, 'Players check top pair more often multiway, but they usually bet their really big hands.', '29:08'],
  ['Same hand: Q-7-4, everyone checked, the turn is a blank. You hold 6-5 and want to bluff. Best way?', ['Check, then raise if they bet', 'Bet very big now', 'Bet small now'], 0, 'Top pair calls a bet easily. A turn check-raise looks far stronger and gets it to fold.', '29:08'],
  ['You hold 2-2 in the big blind. Two weak players limped and a good player raised the button. The flop is J-9-2.', ['Bet it yourself', 'Check to raise', 'Check-call'], 0, 'The weak players sit between you and the raiser. If you check, the button may check too. If the button bets, your raise pushes them out.', '24:36'],
  ['You hold 2-2 in the big blind. A good player opened UTG and two weak players called behind. The flop is J-9-2.', ['Check to raise', 'Bet it yourself', 'Check-call'], 0, 'The weak players act after the raiser, so they get a chance to bet before you raise.', '24:36'],
  ['A good player opens UTG and bets into three opponents on a queen-high flop. You called with J-J.', ['Fold', 'Call', 'Raise'], 0, 'A thinking player betting into three people has a very strong range.', '17:52'],
  ['A limps, you raise the button, and two players call. The flop is A♣5♦2♠ and it checks to you. Which hand is the best big bluff?', ['K5', 'JT', 'QJ'], 0, 'K5 blocks 55, A5 and AK. A jack or ten blocks AJ and AT, the hands you want to fold.', '12:21'],
  ['You raise the button and three players call. On Q-J-8 with two hearts they all check to you. You hold 10-9, the nut straight. What size?', ['About 1/3 pot', 'Pot', '2x pot'], 0, 'The pot is already big. A small bet gets called by weak hands and raised by strong ones.', '10:07'],
  ['Same flop: you raised the button and three players check Q-J-8 with two hearts to you. This time you hold K-K. What does he like best?', ['Bet big', 'Bet tiny', 'Check'], 0, 'You want calls from queens and draws, not raises, so charge them the most. Betting small with everything is fine too, if you want it simple.', '10:51']];

if (typeof module !== 'undefined') module.exports = { STACKS, RFI, getChart, FLOWS, HANDTYPES, ACTS, flowAnswers, READS, SPOTS, HJOPEN, BTNOPEN };
