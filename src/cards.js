import { CFG, SUITS, RANKS, RANK_VALUE } from './config.js?v=595';
import { SAFE_INT } from './num.js?v=595';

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
// 牌型包含关系（用于装备的「牌型包含X」）
const CONTAINS = {
  pair: ['pair', 'twoPair', 'trips', 'fullHouse', 'quads', 'five', 'flushHouse', 'flushFive'],
  twoPair: ['twoPair', 'fullHouse', 'flushHouse'],
  trips: ['trips', 'fullHouse', 'quads', 'five', 'flushHouse', 'flushFive'],
  straight: ['straight', 'straightFlush'],
  flush: ['flush', 'flushHouse', 'flushFive', 'straightFlush'],
};
function cardMatch(c, m) {
  if (m.suit && c.suit !== m.suit) return false;
  if (m.ranks && m.ranks.indexOf(c.rank) < 0) return false;
  if (m.parity === 'even' && (c.value % 2) !== 0) return false;
  if (m.parity === 'odd' && (c.value % 2) === 0) return false;
  if (m.sticker && (c.stickers || []).indexOf(m.sticker) < 0) return false;
  return true;
}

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
  if (Array.isArray(cards)) cards = cards.filter(c => c && c.suit && c.rank);
  if (!cards || !cards.length) {
    return { key: 'none', chips: 0, mult: 0, xmult: 1, total: 0, exact: 0n, discarded: 0, luckyHits: 0,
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

  // 蓄力：只在真正出牌时累加（预览不结算，避免反复看公式刷伤害）


  let chips = chipsBase;
  let mult = multBase + (opts.multAdd || 0) + ((opts.typeMult || {})[ev.key] || 0);
  let gold = 0;
  let luckyHits = 0;
  const trace = opts.trace || null;
  if (trace) trace.push({ t: 'base', key: ev.key, name: base.name, level: lv, chips, mult });
  const scoredCards = allScore ? cards.filter(c => !c.dead) : cards.filter(c => ev.scored.has(c.uid));
  for (const c of scoredCards) {
    if (!allScore && banSuit && c.suit === banSuit) continue; // 禁令：不记分（一方通行时照常计分）
    const chips0 = chips, mult0 = mult;
    const v = (c.rank === 'A' ? 10 : c.value) + (c.bonus || 0) + (c.enchBonus || 0) + (c.chargeUsed || 0);
    // 连击边框：整张牌的“计分效果”再触发一次（持有类贴纸不重复）
    const times = c.stickers.includes('combo') ? 2 : 1;
    for (let t = 0; t < times; t++) {
      chips += v;
      mult += (c.mult || 0) + (c.enchMult || 0);
      if (c.stickers.includes('gold')) gold += 3; // 黄金边框
      if (c.stickers.includes('lucky')) { // 幸运贴纸：计分时触发，成功才计数
        if (rnd() < 1 / 5) { mult += 15; luckyHits++; }
        if (rnd() < 1 / 10) { gold += 5; luckyHits++; }
      }
    }
    if (trace) trace.push({ t: 'card', uid: c.uid, suit: c.suit, rank: c.rank, dChips: chips - chips0, dMult: mult - mult0, chips, mult });
  }

  const ctx = opts.ctx || {};
  // 破损贴纸：先确定本次摧毁，供摧毁计数类装备使用
  const destroy = [];
  const playD = { even: 0, odd: 0, broken: 0 };
  // 偶数/奇数毁灭者：按“计分的破碎贴纸牌”计数（不论是否被摧毁）
  for (const c of scoredCards) if (c.stickers.includes('broken')) {
    if ((c.value || 0) % 2 === 0) playD.even++; else playD.odd++;
  }
  for (const c of scoredCards) if (c.stickers.includes('broken')) {
    const times = c.stickers.includes('combo') ? 2 : 1;
    let dead = false;
    for (let t = 0; t < times; t++) { if (!dead && rnd() < 0.5) { destroy.push(c.uid); dead = true; } }
  }
  if (destroy.length) {
    for (const u of destroy) {
      const c = scoredCards.find(x => x.uid === u);
      if (!c) continue;
      playD.broken++;
      if (ctx.destroy) {
        if ((c.value || 0) % 2 === 0) ctx.destroy.even = (ctx.destroy.even || 0) + 1;
        else ctx.destroy.odd = (ctx.destroy.odd || 0) + 1;
        ctx.destroy.broken = (ctx.destroy.broken || 0) + 1;
      }
    }
  }
  ctx.destroyPlay = playD;

  // —— 手牌阶段的乘倍率（贴纸/边框），立即作用在当前倍率上 ——
  for (const c of scoredCards) if (c.stickers.includes('prism')) { mult *= 1.5; if (c.stickers.includes('combo')) mult *= 1.5; }
  for (const c of hand) {
    if (c.stickers.includes('steel')) mult *= 1.5;
  }
  for (const c of scoredCards) if (c.stickers.includes('broken')) { mult *= 2; if (c.stickers.includes('combo')) mult *= 2; }

  // —— 装备特效（计分阶段）：按装备顺序，依次作用在当前结果上 ——
  const mods = opts.itemMods || [];
  const rnd2 = opts.rnd || Math.random;
  if (mods.length) {
    const luckyN = () => scoredCards.filter(c => (c.stickers || []).includes('lucky')).length;
    for (const m of mods) {
      const eqChips0 = chips, eqMult0 = mult;
      if (m.card) {
        let n = 0;
        for (const c of scoredCards) if (cardMatch(c, m.card)) n += c.stickers.includes('combo') ? 2 : 1;
        if (!n) continue;
        let mulFlag = false;
        if (m.chips) chips += m.chips * n;
        if (m.mult) mult += m.mult * n;
        if (m.gold) {
          if (m.prob) { for (let i = 0; i < n; i++) if (rnd2() < m.prob) gold += m.gold; }
          else gold += m.gold * n;
        }
        if (m.xmult) { for (let i = 0; i < n; i++) if (!m.prob || rnd2() < m.prob) { mult *= m.xmult; mulFlag = true; } }
        if (trace) trace.push({ t: 'equip', src: m.src || '装备', kind: mulFlag ? 'mul' : 'add', dChips: chips - eqChips0, dMult: mult - eqMult0, xBefore: eqMult0, xAfter: mult, chips, mult });
        continue;
      }
      let ok = true;
      if (m.type) ok = (m.mode === 'contains') ? (CONTAINS[m.type] || []).indexOf(ev.key) >= 0 : ev.key === m.type;
      if (ok && m.sizeMax != null) ok = cards.length <= m.sizeMax;
      if (ok && m.sizeEq != null) ok = cards.length === m.sizeEq;
      if (ok && m.firstPlay) ok = !!ctx.firstPlay;
      if (ok && m.lastPlay) ok = !!ctx.lastPlay;
      if (ok && m.typePlayedBefore) ok = !!ctx.typePlayedBefore;
      if (ok && m.handAll) ok = (ctx.hand || []).every(c => m.handAll.indexOf(c.suit) >= 0);
      if (ok && m.deckStickers != null) ok = (ctx.deckStickers || 0) >= m.deckStickers;
      if (ok && m.roundsEq != null) ok = ctx.rounds === m.roundsEq;
      if (ok && m.fourElements) {
        const suits = cards.map(c => c.suit);
        ok = ['fire', 'light', 'dark', 'water'].every(x => suits.indexOf(x) >= 0);
      }
      if (!ok) continue;
      const special = m.scoredCount || m.boughtAny || m.decay || m.perPlay || m.perRound || m.random || m.handRank || m.luckyX || m.perDraw || m.perMissing || m.emptySlots || m.goldPer || m.minCard || m.leftSell || m.bought || m.destroyEven || m.destroyOdd || m.destroyBroken || m.typeUps || m.cardsAdded || m.steelCards || m.equipCount || m.straightPlays || m.refreshGrow || m.goldPts || m.purpleX || m.handRankX || m.valGold || m.valTypeGold || m.valRankGold || m.valSuitX;
      let mulFlag = false;
      if (!special) {
        if (m.chips) chips += m.chips;
        if (m.mult) mult += m.mult;
        if (m.xmult) { mult *= m.xmult; mulFlag = true; }
        if (m.gold) gold += m.gold;
      }
      if (m.decay) chips += Math.max(0, m.decay.base - m.decay.step * (m.usedN || 0));
      if (m.perPlay) chips += m.perPlay * (ctx.playsFloor || 0);
      if (m.perRound) chips += m.perRound * (ctx.rounds || 0);
      if (m.random) mult += Math.floor(rnd2() * (m.random + 1));
      if (m.handRank) mult += (ctx.hand || []).filter(c => c.rank === m.handRank).length * m.mult;
      if (m.luckyX) mult += m.luckyX * luckyN();
      if (m.perDraw) chips += m.perDraw * (ctx.drawCount || 0);
      if (m.perMissing) mult += m.perMissing * Math.max(0, (ctx.deckBase || 54) - (ctx.deckSize || 0));
      if (m.emptySlots) mult += m.emptySlots * (ctx.emptySlots || 0);
      if (m.goldPer) mult += Math.floor((ctx.gold || 0) / m.goldPer) * (m.mult || 0);
      if (m.minCard) { const vals = (ctx.hand || []).map(c => c.rank === 'A' ? 10 : c.value); if (vals.length) mult += m.minCard * Math.min.apply(null, vals); }
      if (m.leftSell) mult += (ctx.leftSell || 0);
      if (m.destroyEven) mult += m.destroyEven * (m.held ? m.held.destroyEven : ((ctx.destroyPlay && ctx.destroyPlay.even) || 0));
      if (m.destroyOdd) mult += m.destroyOdd * (m.held ? m.held.destroyOdd : ((ctx.destroyPlay && ctx.destroyPlay.odd) || 0));
      if (m.destroyBroken) mult += m.destroyBroken * (m.held ? m.held.destroyBroken : ((ctx.destroyPlay && ctx.destroyPlay.broken) || 0));
      if (m.typeUps) mult += m.typeUps * (m.held ? m.held.typeUps : (ctx.typeUps || 0));
      if (m.cardsAdded) mult += m.cardsAdded * (m.held ? m.held.cardsAdded : (ctx.cardsAdded || 0));
      if (m.steelCards) mult += m.steelCards * (ctx.steelCards || 0);
      if (m.equipCount) mult += m.equipCount * (ctx.equipCount || 0);
      if (m.straightPlays) chips += m.straightPlays * (m.held ? m.held.straightPlays : (ctx.straightPlays || 0));
      if (m.valGold) {
        const vs = (ctx.val && ctx.val.suit) || null;
        if (vs) { const n2 = cards.filter(c => c.suit === vs).length; for (let i = 0; i < n2; i++) if (rnd2() < m.valGold.prob) gold += m.valGold.v; }
      }
      if (m.valTypeGold) { if (ctx.val && ctx.val.type === ev.key) gold += m.valTypeGold; }
      if (m.valRankGold) {
        const vr = (ctx.val && ctx.val.rank) || null;
        if (vr) { const n3 = scoredCards.filter(c => c.rank === vr).length; for (let i = 0; i < n3; i++) if (rnd2() < m.valRankGold.prob) gold += m.valRankGold.v; }
      }
      if (m.valSuitX) {
        const vs2 = (ctx.val && ctx.val.suit) || null;
        if (vs2) { const n4 = scoredCards.filter(c => c.suit === vs2).length; for (let i = 0; i < n4; i++) mult *= m.valSuitX; }
      }
      if (m.scoredCount) { if ((m.held ? m.held.scoredCount : (ctx.scoredCount || 0)) >= m.scoredCount) mult *= m.xmult; }
      if (m.refreshGrow) mult += m.refreshGrow * (m.refreshN || 0);
      if (m.goldPts) chips += m.goldPts * (ctx.gold || 0);
      if (m.purpleX && ctx.purpleCount) { mult *= (1 + m.purpleX * (ctx.purpleCount || 0)); mulFlag = true; }
      if (m.handRankX) { const n2 = (ctx.hand || []).filter(c => c.rank === m.handRankX).length; for (let i = 0; i < n2; i++) mult *= m.per; }
      if (m.boughtAny) {
        const total = m.held ? m.held.boughtAny : Object.keys(ctx.bought || {}).reduce((a2, k) => a2 + ctx.bought[k], 0);
        if (total) { mult *= (1 + m.boughtAny * total); mulFlag = true; }
      }
      if (m.bought) {
        const n = m.held ? (m.held.bought[m.bought] || 0) : ((ctx.bought || {})[m.bought] || 0);
        if (m.chips) chips += m.chips * n;
        if (m.mult) mult += m.mult * n;
        if (m.xmult) { mult *= (1 + m.xmult * n); mulFlag = true; }
      }
      if (trace && (chips !== eqChips0 || mult !== eqMult0)) {
        trace.push({ t: 'equip', src: m.src || '装备', kind: mulFlag ? 'mul' : 'add', dChips: chips - eqChips0, dMult: mult - eqMult0, xBefore: eqMult0, xAfter: mult, chips, mult });
      }
    }
  }

  const recycled = (opts.excludeNow || allScore) ? [] : cards.filter(c => !ev.scored.has(c.uid) && !c.dead && !c.invalid);
  if (trace) trace.push({ t: 'recycle', uids: recycled.map(c => c.uid) });

  let weakCount = 0, resistCount = 0;
  if (opts.resist) {
    for (const c of cards) if (opts.resist.indexOf(c.suit) >= 0 && !c.dead && !c.invalid) resistCount += c.stickers.includes('combo') ? 2 : 1;
  }
  if (opts.weakSuit) {
    for (const c of scoredCards) {
      if (c.suit === opts.weakSuit && !c.dead && !c.invalid) weakCount += c.stickers.includes('combo') ? 2 : 1;
    }
  }
  for (const m of mods) {
    const c0 = chips, m0 = mult;
    let mul = false;
    if (m.rank2Grow) chips += m.rank2Grow * (m.rank2N || 0);
    if (m.fourPlay && (m.sizeEq == null || cards.length === m.sizeEq)) chips += m.fourPlay * (m.fourN || 0);
    if (m.brokenGrow && m.brokenN) { mult *= (1 + m.brokenGrow * m.brokenN); mul = true; }
    if (m.luckyGrow && m.luckyN) { mult *= (1 + m.luckyGrow * m.luckyN); mul = true; }
    if (m.stickerGrow && m.stickerN) { mult *= (1 + m.stickerGrow * m.stickerN); mul = true; }
    if (m.deckOver) { const over = Math.max(0, (ctx.deckSize || 0) - 54); if (over) { mult *= (1 + m.deckOver * over); mul = true; } }
    if (trace && (chips !== c0 || mult !== m0)) trace.push({ t: 'equip', src: m.src || '装备', kind: mul ? 'mul' : 'add', dChips: chips - c0, dMult: mult - m0, xBefore: m0, xAfter: mult, chips, mult });
  }
  const extraC0 = chips, extraM0 = mult;
  chips += (opts.pts || 0) + (opts.weakPts || 0) * weakCount;
  if (trace && (chips !== extraC0 || mult !== extraM0)) trace.push({ t: 'extra', dChips: chips - extraC0, dMult: mult - extraM0, chips, mult });
  const weakFac = weakCount - resistCount;
  const weakMult = Math.max(0, 1 + 0.1 * weakFac);
  const recycleMult = allScore ? 1 : 1 + 0.1 * ((opts.recycle || 0) + recycled.length);
  const eqWeak = opts.weakMult || 1, eqX = opts.eqXmult || 1;
  let xmult = weakMult * recycleMult * eqWeak * eqX;
  if (trace) trace.push({ t: 'xmult', xmult, chips, mult, weakMult, recycleMult, eqWeak, eqX });
  if (trace && destroy.length) trace.push({ t: 'destroy', uids: destroy.slice() });


  // 精确结算：把倍率拆成整数分子/分母，超出安全整数时走 BigInt
  const recycleFac = allScore ? 0 : ((opts.recycle || 0) + recycled.length); // 一方通行：回收倍率失效
  const fac = [{ n: Math.round(weakMult * 1000), d: 1000 }, { n: 10 + recycleFac, d: 10 }];
  if (eqWeak !== 1) fac.push({ n: Math.round(eqWeak * 100), d: 100 });
  if (eqX !== 1) fac.push({ n: Math.round(eqX * 100), d: 100 });
  let approx = chips * mult;
  for (const f of fac) approx = approx * f.n / f.d;
  let exact = null;
  let total;
  if (approx <= SAFE_INT) {
    total = Math.floor(approx);
  } else {
    // 倍率可能是小数，统一放大 1000 倍做整数运算
    let bn = BigInt(Math.round(chips * 1000)) * BigInt(Math.round(mult * 1000));
    let bd = 1000000n;
    for (const f of fac) { bn *= BigInt(f.n); bd *= BigInt(f.d); }
    exact = bn / bd;
    total = Number(exact);
    if (!Number.isFinite(total)) total = Number.MAX_VALUE;
  }
  if (trace) trace.push({ t: 'total', total, chips, mult, xmult });
  return {
    key: ev.key,
    destroyEven: playD.even,
    destroyOdd: playD.odd,
    destroyBroken: playD.broken,
    trace: trace || undefined,
    name: base.name,
    level: lv,
    chips,
    mult,
    xmult,
    weakMult,
    recycleMult,
    weakCount,
    gold,
    luckyHits,
    destroy,
    discarded: recycled.length,
    scored: scoredCards.map(c => c.uid),
    total,
    exact,
  };
}
