import { CFG, SUITS, RANKS, RANK_VALUE } from './config.js?v=407';
import { SAFE_INT } from './num.js?v=407';

// 牌型：基础点数/倍率 + 每级成长（用户 2026-11-28 表）
export const HAND_TYPES = [
  { key: 'flushFive', name: '同花五条', chips: 140, mult: 12, up: [40, 3] },
  { key: 'flushHouse', name: '同花葫芦', chips: 120, mult: 10, up: [40, 3] },
  { key: 'five', name: '五条', chips: 60, mult: 7, up: [35, 3] },
  { key: 'straightFlush', name: '同花顺', chips: 100, mult: 8, up: [35, 3] },
  { key: 'quads', name: '四条', chips: 30, mult: 4, up: [20, 2] },
  { key: 'fullHouse', name: '葫芦', chips: 20, mult: 3, up: [15, 2] },
  { key: 'flush', name: '同花', chips: 40, mult: 5, up: [25, 2] },
  { key: 'straight', name: '顺子', chips: 30, mult: 3, up: [15, 2] },
  { key: 'trips', name: '三条', chips: 20, mult: 3, up: [10, 2] },
  { key: 'twoPair', name: '两对', chips: 10, mult: 2, up: [6, 1] },
  { key: 'pair', name: '对子', chips: 6, mult: 2, up: [6, 1] },
  { key: 'high', name: '高牌', chips: 3, mult: 1, up: [3, 1] },
];
export const HT_BY_KEY = Object.fromEntries(HAND_TYPES.map(h => [h.key, h]));

let uidSeq = 1;
export function makeCard(suit, rank) {
  return { uid: 'c' + (uidSeq++), suit, rank, value: RANK_VALUE[rank], bonus: 0, mult: 0, xmult: 1, stickers: [] };
}
export function makeDeck() {
  const out = [];
  for (const s of SUITS) for (const r of RANKS) out.push(makeCard(s.id, r));
  return out;
}
export function shuffle(arr, rnd = Math.random) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function counts(cards) {
  const m = new Map();
  for (const c of cards) m.set(c.rank, (m.get(c.rank) || 0) + 1);
  return m;
}
function isFlush(cards) {
  return cards.length === 5 && cards.every(c => c.suit === cards[0].suit);
}
function straightHigh(cards) {
  if (cards.length !== 5) return null;
  const vals = [...new Set(cards.map(c => c.value))].sort((a, b) => a - b);
  if (vals.length !== 5) return null;
  if (vals[4] - vals[0] === 4) return vals[4];
  // A2345：A 当 1
  const low = [...new Set(cards.map(c => (c.rank === 'A' ? 1 : c.value)))].sort((a, b) => a - b);
  if (low.length === 5 && low[4] - low[0] === 4) return low[4];
  return null;
}

/** 返回 {key, scored:Set(uid)} */
export function evaluateHand(cards) {
  const cs = cards.slice().sort((a, b) => b.value - a.value);
  const cnt = counts(cs);
  const entries = [...cnt.entries()].sort((a, b) => b[1] - a[1] || RANK_VALUE[b[0]] - RANK_VALUE[a[0]]);
  const top = entries[0];
  const flush = isFlush(cs);
  const sh = straightHigh(cs);
  const all = new Set(cs.map(c => c.uid));
  const pick = pred => new Set(cs.filter(pred).map(c => c.uid));

  if (flush && top[1] === 5) return { key: 'flushFive', scored: all };
  if (flush && top[1] === 3 && entries[1] && entries[1][1] === 2) return { key: 'flushHouse', scored: all };
  if (top[1] === 5) return { key: 'five', scored: all };
  if (flush && sh) return { key: 'straightFlush', scored: all };
  if (top[1] === 4) return { key: 'quads', scored: pick(c => c.rank === top[0]) };
  if (top[1] === 3 && entries[1] && entries[1][1] === 2) return { key: 'fullHouse', scored: all };
  if (flush) return { key: 'flush', scored: all };
  if (sh) return { key: 'straight', scored: all };
  if (top[1] === 3) return { key: 'trips', scored: pick(c => c.rank === top[0]) };
  if (top[1] === 2) {
    const second = entries.find(e => e[1] === 2 && e[0] !== top[0]);
    if (second) return { key: 'twoPair', scored: pick(c => c.rank === top[0] || c.rank === second[0]) };
    return { key: 'pair', scored: pick(c => c.rank === top[0]) };
  }
  return { key: 'high', scored: pick(c => c.uid === cs[0].uid) };
}

/** 伤害 = (牌型点数 + 记分牌点数和) × 倍率 × 回收倍率；贴纸在这里结算 */
export function scoreHand(cards, opts = {}) {
  if (!cards || !cards.length) {
    return { key: 'none', chips: 0, mult: 0, xmult: 1, total: 0, exact: 0n, discarded: 0,
      scoredCards: [], weakCount: 0, weakMult: 1, recycleMult: 1, level: 1 };
  }
  const ev = evaluateHand(cards);
  const base = HT_BY_KEY[ev.key];
  const lv = opts.level || 1;
  const chipsBase = base.chips + base.up[0] * (lv - 1);
  const multBase = base.mult + base.up[1] * (lv - 1);
  const banSuit = opts.banSuit || null;
  const allScore = !!opts.allScore; // 一方通行：打出的每张牌都计分
  const hand = opts.hand || cards;
  const rnd = opts.rnd || Math.random;

  // 蓄力：手牌中持有，每次出牌 +10
  for (const c of hand) if (c.stickers.includes('charge')) c.bonus += 10;

  let chips = chipsBase;
  let mult = multBase + (opts.multAdd || 0) + ((opts.typeMult || {})[ev.key] || 0);
  let gold = 0;
  const scoredCards = allScore ? cards.filter(c => !c.dead) : cards.filter(c => ev.scored.has(c.uid));
  for (const c of scoredCards) {
    if (!allScore && banSuit && c.suit === banSuit) continue; // 禁令：不记分（一方通行时照常计分）
    const v = (c.rank === 'A' ? 10 : c.value) + (c.bonus || 0) + (c.enchBonus || 0);
    chips += v;
    if (c.stickers.includes('combo')) chips += v; // 连击边框：重新触发 1 次
    mult += (c.mult || 0) + (c.enchMult || 0);
    if (c.stickers.includes('gold')) gold += 3; // 黄金边框
  }

  const recycled = (opts.excludeNow || allScore) ? [] : cards.filter(c => !ev.scored.has(c.uid) && !c.dead && !c.invalid);
  let weakCount = 0;
  if (opts.weakSuit) {
    for (const c of scoredCards) {
      if (c.suit === opts.weakSuit && !c.dead && !c.invalid) weakCount += c.stickers.includes('combo') ? 2 : 1;
    }
  }
  chips += (opts.pts || 0) + (opts.weakPts || 0) * weakCount;
  const weakMult = 1 + 0.1 * weakCount;
  const recycleMult = allScore ? 1 : 1 + 0.1 * ((opts.recycle || 0) + recycled.length);
  const eqWeak = opts.weakMult || 1, eqX = opts.eqXmult || 1;
  let xmult = weakMult * recycleMult * eqWeak * eqX;
  for (const c of scoredCards) if (c.stickers.includes('prism')) xmult *= 1.5;
  for (const c of hand) {
    if (c.stickers.includes('steel')) xmult *= 1.5;
    if (c.stickers.includes('lucky')) {
      if (rnd() < 1 / 5) mult += 15;
      if (rnd() < 1 / 10) gold += 5;
    }
  }
  for (const c of scoredCards) if (c.stickers.includes('broken')) xmult *= 2;

  const destroy = [];
  for (const c of scoredCards) if (c.stickers.includes('broken') && rnd() < 0.5) destroy.push(c.uid);

  // 精确结算：把倍率拆成整数分子/分母，超出安全整数时走 BigInt
  const recycleFac = allScore ? 0 : ((opts.recycle || 0) + recycled.length); // 一方通行：回收倍率失效
  const fac = [{ n: 10 + weakCount, d: 10 }, { n: 10 + recycleFac, d: 10 }];
  for (const c of scoredCards) if (c.stickers.includes('prism')) fac.push({ n: 15, d: 10 });
  for (const c of hand) if (c.stickers.includes('steel')) fac.push({ n: 15, d: 10 });
  for (const c of scoredCards) if (c.stickers.includes('broken')) fac.push({ n: 2, d: 1 });
  if (eqWeak !== 1) fac.push({ n: Math.round(eqWeak * 100), d: 100 });
  if (eqX !== 1) fac.push({ n: Math.round(eqX * 100), d: 100 });
  let approx = chips * mult;
  for (const f of fac) approx = approx * f.n / f.d;
  let exact = null;
  let total;
  if (approx <= SAFE_INT) {
    total = Math.floor(approx);
  } else {
    let bn = BigInt(chips) * BigInt(mult);
    let bd = 1n;
    for (const f of fac) { bn *= BigInt(f.n); bd *= BigInt(f.d); }
    exact = bn / bd;
    total = Number(exact);
    if (!Number.isFinite(total)) total = Number.MAX_VALUE;
  }
  return {
    key: ev.key,
    name: base.name,
    level: lv,
    chips,
    mult,
    xmult,
    weakMult,
    recycleMult,
    weakCount,
    gold,
    destroy,
    discarded: recycled.length,
    scored: scoredCards.map(c => c.uid),
    total,
    exact,
  };
}
