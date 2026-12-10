import { fmtNum } from './num.js?v=595';
import { CFG, SUITS, RANKS } from './config.js?v=595';
import { makeDeck, shuffle, scoreHand, evaluateHand, HAND_TYPES } from './cards.js?v=595';
import { MON_NORMAL, MON_BOSS } from './monsters.js?v=595';
import { MON_RESIST } from './resist.js?v=595';
import { rollEquip, statsOf, GROW, growText, SPECIAL_EQUIPS } from './eq.js?v=595';
export { growText };

const SUIT_CN = Object.fromEntries(SUITS.map(s => [s.id, s.cn]));
const BASIC_KEYS = HAND_TYPES.filter(h => h.key !== 'flushHouse' && h.key !== 'flushFive').map(h => h.key);
const NAME_BY_KEY = Object.fromEntries(HAND_TYPES.map(h => [h.key, h.name]));

function floorCfg(floor) {
  return CFG.floors[(floor - 1) % CFG.floors.length];
}

function hash(n) {
  let h = 2166136261 >>> 0;
  const s = String(n);
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h;
}

// 随机启用的场地（其余效果保留在开发者面板里手动测试）
const FIELD_ELITE = ['ban', 'meme', 'curse', 'curse2', 'curseX', 'flip4', 'gamble', 'miser', 'fiveOnly'];
const FIELD_BOSS = ['ban', 'meme', 'curse', 'curse2', 'curseX', 'repeatBan', 'singleType', 'forceSelect', 'flip1', 'flip2', 'flip4', 'miser', 'hades', 'fiveOnly'];
export const FIELD_NAMES = {
  ban: '禁令', meme: '迷因', curse: '血源诅咒', curse2: '血源诅咒·改', curseX: '血源诅咒·超', repeatBan: '圣斗士',
  singleType: '理想乡', forceSelect: '十二试炼', flip1: '混沌迷因', flip2: '混沌迷因·改', flip4: '混沌迷因·超',
  gamble: '时间刺客', miser: '守财奴', hades: '冥王的注视', fiveOnly: '五芒星',
};
/** 按 key 生成场地（开发者手动控制用） */
export function buildField(id, suitOverride) {
  const suit = suitOverride || SUITS[0].id;
  const cn = SUIT_CN[suit];
  switch (id) {
    case 'ban': return { kind: 'ban', suit, text: `${cn}禁令：${cn}牌打出时不记分` };
    case 'meme': return { kind: 'meme', suit, text: `${cn}迷因：${cn}牌翻面，看不到点数` };
    case 'curse': return { kind: 'curse', ratio: 0.5, text: '血源诅咒：敌人血量 +50%' };
    case 'curse2': return { kind: 'curse', ratio: 1, text: '血源诅咒·改：敌人血量 +100%' };
    case 'curseX': return { kind: 'curse', ratio: 1.5, text: '血源诅咒·超：敌人血量 +150%' };
    case 'repeatBan': return { kind: 'repeatBan', text: '圣斗士：所有牌型等级提升至最高，但重复牌型无法造成伤害' };
    case 'singleType': return { kind: 'singleType', text: '理想乡：本层只能打出一种牌型' };
    case 'forceSelect': return { kind: 'forceSelect', text: '十二试炼：1 张牌会被强制选中' };
    case 'flip1': return { kind: 'flip', p: 0.25, text: '混沌迷因：抽牌时 25% 概率抽到翻面牌' };
    case 'flip2': return { kind: 'flip', p: 0.5, text: '混沌迷因·改：抽牌时 50% 概率抽到翻面牌' };
    case 'flip4': return { kind: 'flip', p: 0.75, text: '混沌迷因·超：抽牌时 75% 概率抽到翻面牌' };
    case 'gamble': return { kind: 'gamble', minPlays: 5, minRounds: 3, text: '时间刺客：玩家回合数 -1（需单回合出牌≥5、回合≥3）' };
    case 'miser': return { kind: 'miser', text: '守财奴：击杀不再获得金币' };
    case 'hades': return { kind: 'hades', text: '冥王的注视：放在第一格的装备失效' };
    case 'fiveOnly': return { kind: 'fiveOnly', text: '五芒星：出牌不足 5 张无法计分' };
  }
  return null;
}
/** 切换场地后重置本层相关状态 */
export function refreshFieldState(st) {
  st.fieldTypes = [];
  st.lockType = null;
  st.forcedUid = null;
  st.hadesIdx = null;
  st.playsFloor = 0;
  const f = st.field;
  if (f && f.kind === 'forceSelect' && st.hand && st.hand.length) st.forcedUid = st.hand[Math.floor(Math.random() * st.hand.length)].uid;
  if (f && f.kind === 'hades' && (st.equipped || [])[0]) st.hadesIdx = 0;
}
const NORMAL_ELITE_FIELDS = ['miser', 'curse', 'meme', 'ban', 'flip1', 'fiveOnly'];
const NORMAL_BOSS_FIELDS = NORMAL_ELITE_FIELDS.concat(['curse2']);
function makeField(floor, kind, mode) {
  if (kind === 'normal') return null;
  const normalMode = mode === 'normal';
  const h = hash(floor * 97 + 11);
  const suit = SUITS[h % SUITS.length].id;
  const cn = SUIT_CN[suit];
  const pool = normalMode ? (kind === 'boss' ? NORMAL_BOSS_FIELDS : NORMAL_ELITE_FIELDS) : (kind === 'elite' ? FIELD_ELITE : FIELD_BOSS);
  switch (pool[(h >>> 5) % pool.length]) {
    case 'ban': return { kind: 'ban', suit, text: `${cn}禁令：${cn}牌打出时不记分` };
    case 'meme': return { kind: 'meme', suit, text: `${cn}迷因：${cn}牌翻面，看不到点数` };
    case 'curse': return { kind: 'curse', ratio: 0.5, text: '血源诅咒：敌人血量 +50%' };
    case 'curse2': return { kind: 'curse', ratio: 1, text: '血源诅咒·改：敌人血量 +100%' };
    case 'curseX': return { kind: 'curse', ratio: 1.5, text: '血源诅咒·超：敌人血量 +150%' };
    case 'repeatBan': return { kind: 'repeatBan', text: '圣斗士：所有牌型等级提升至最高，但重复牌型无法造成伤害' };
    case 'singleType': return { kind: 'singleType', text: '理想乡：本层只能打出一种牌型' };
    case 'forceSelect': return { kind: 'forceSelect', text: '十二试炼：1 张牌会被强制选中' };
    case 'flip1': return { kind: 'flip', p: 0.25, text: '混沌迷因：抽牌时 25% 概率抽到翻面牌' };
    case 'flip2': return { kind: 'flip', p: 0.5, text: '混沌迷因·改：抽牌时 50% 概率抽到翻面牌' };
    case 'flip4': return { kind: 'flip', p: 0.75, text: '混沌迷因·超：抽牌时 75% 概率抽到翻面牌' };
    case 'gamble': return { kind: 'gamble', minPlays: 5, minRounds: 3, text: '时间刺客：玩家回合数 -1（需单回合出牌≥5、回合≥3）' };
    case 'miser': return { kind: 'miser', text: '守财奴：击杀不再获得金币' };
    case 'hades': return { kind: 'hades', text: '冥王的注视：放在第一格的装备失效' };
    case 'fiveOnly': return { kind: 'fiveOnly', text: '五芒星：出牌不足 5 张无法计分' };
  }
  return null;
}

/** 装备在计分阶段的加成：物品 mods + 上下文 */
export function eqScoreSetup(st, cards, evKey) {
  const heldNow = (it) => (it.scope === 'held' && it.g && it.g.snap ? heldNowOf(st, it) : null);
  const mods = [];
  for (const it of (st.equipped || []).filter(Boolean)) {
    const h = heldNow(it);
    const g = (it.g && it.g.held) || {};
    const extra = { fourN: g.fourPlay || 0, luckyN: g.luckyGrow || 0, stickerN: g.stickerGrow || 0, rank2N: g.rank2 || 0, evenN: g.evenGrow || 0, oddN: g.oddGrow || 0, brokenN: g.brokenGrow || 0, refreshN: g.refreshGrow || 0 };
    // 装备自带的基础点数/倍率也按槽位顺序参与结算
    if (it.pts) mods.push(Object.assign({ src: it.name, chips: it.pts }, extra, h ? { held: h } : {}));
    if (it.mult) mods.push(Object.assign({ src: it.name, mult: it.mult }, extra, h ? { held: h } : {}));
    if (it.gold) mods.push(Object.assign({ src: it.name, gold: it.gold }, extra, h ? { held: h } : {}));
    for (const k in (it.stat || {})) {
      if (k === 'pts') mods.push(Object.assign({ src: it.name, chips: it.stat[k] }, extra, h ? { held: h } : {}));
      else if (k === 'mult') mods.push(Object.assign({ src: it.name, mult: it.stat[k] }, extra, h ? { held: h } : {}));
      else if (k === 'gold') mods.push(Object.assign({ src: it.name, gold: it.stat[k] }, extra, h ? { held: h } : {}));
    }
    if (it.extra) {
      if (it.extra.pts) mods.push(Object.assign({ src: it.name, chips: it.extra.pts }, extra, h ? { held: h } : {}));
      if (it.extra.mult) mods.push(Object.assign({ src: it.name, mult: it.extra.mult }, extra, h ? { held: h } : {}));
    }
    for (const m of (it.mods || [])) {
      const o = Object.assign({ src: it.name }, m, extra, h ? { held: h } : {});
      if (m.decay) o.usedN = (it.g && it.g.usedPlays) || 0;
      mods.push(o);
    }
  }
  const key = evKey || (cards.length ? evaluateHand(cards).key : 'high');
  const eqCount = (st.equipped || []).filter(Boolean).length;
  return {
    itemMods: mods,
    ctx: {
      hand: st.hand || [],
      rounds: st.rounds || 0,
      playsFloor: st.playsFloor || 0,
      drawCount: (st.drawPile || []).length,
      deckSize: (st.deck || []).length,
      deckBase: 54,
      deckStickers: (st.deck || []).filter(c => (c.stickers || []).length > 0).length,
      typePlayedBefore: (st.fieldTypes || []).indexOf(key) >= 0,
      firstPlay: (st.playsFloor || 0) === 0,
      lastPlay: st.playsLeft === 1 && st.rounds === 1,
      emptySlots: Math.max(0, maxSlots(st) - eqCount),
      gold: st.gold || 0,
      val: st.val || {},
      destroy: st.destroy || {},
      typeUps: st.typeUps || 0,
      cardsAdded: st.cardsAdded || 0,
      steelCards: (st.deck || []).filter(c => (c.stickers || []).indexOf('steel') >= 0).length,
      equipCount: eqCount,
      straightPlays: st.straightPlays || 0,
      scoredCount: st.battleScored || 0,
      refresh: st.shopRefresh || 0,
      purpleCount: (st.equipped || []).filter(it => it && (it.tier === 'purple' || it.tier === 'gold')).length,
      bought: st.bought || {},
      leftSell: (() => {
        let sum = 0;
        (st.equipped || []).forEach((it, i) => {
          if (!it) return;
          if ((it.mods || []).some(m => m.leftSell)) {
            for (let j = 0; j < i; j++) { const x = st.equipped[j]; if (x) sum += (x.sell || 0); }
          }
        });
        return sum;
      })(),
    },
  };
}
function heldZero() { return { bought: {}, destroy: { even: 0, odd: 0, broken: 0 }, typeUps: 0, cardsAdded: 0, straightPlays: 0, scoredCards: 0, fourPlay: 0, luckyGrow: 0, stickerGrow: 0, rank2: 0, evenGrow: 0, oddGrow: 0, brokenGrow: 0, refreshGrow: 0 }; }
function heldKey(it) {
  if (it.defId) return it.defId;
  const d = SPECIAL_EQUIPS.find(e => e.name === it.name);
  return d ? d.id : it.id;
}
/** 当前累计（基础 + 持有期间增量） */
export function heldNowOf(st, it) {
  const base = (it.g && it.g.held) || heldZero();
  const sn = it.g && it.g.snap;
  if (!sn) return base;
  const b0 = JSON.parse(sn.bought || '{}'), d0 = JSON.parse(sn.destroy || '{}');
  const dd = st.destroy || {};
  const bought = Object.assign({}, base.bought || {});
  let any = 0;
  for (const k of Object.keys(st.bought || {})) {
    const v = (st.bought[k] || 0) - (b0[k] || 0);
    if (v) bought[k] = (bought[k] || 0) + v;
  }
  for (const k of Object.keys(bought)) any += bought[k];
  return {
    bought, boughtAny: any,
    destroyEven: (base.destroyEven || base.destroy?.even || 0) + ((dd.even || 0) - (d0.even || 0)),
    destroyOdd: (base.destroyOdd || base.destroy?.odd || 0) + ((dd.odd || 0) - (d0.odd || 0)),
    destroyBroken: (base.destroyBroken || base.destroy?.broken || 0) + ((dd.broken || 0) - (d0.broken || 0)),
    typeUps: (base.typeUps || 0) + ((st.typeUps || 0) - (sn.typeUps || 0)),
    cardsAdded: (base.cardsAdded || 0) + ((st.cardsAdded || 0) - (sn.cardsAdded || 0)),
    straightPlays: (base.straightPlays || 0) + ((st.straightPlays || 0) - (sn.straightPlays || 0)),
    scoredCount: (base.scoredCount || 0) + ((st.scoredCards || 0) - (sn.scoredCards || 0)),
  };
}
export function snapshotHeld(st, it) {
  if (!it) return;
  it.g = it.g || {};
  if (it.scope !== 'held') return;
  const k = heldKey(it);
  st.heldGrow = st.heldGrow || {};
  if (!it.g.held) it.g.held = st.heldGrow[k] || heldZero();
  it.g.snap = {
    bought: JSON.stringify(st.bought || {}),
    destroy: JSON.stringify(st.destroy || {}),
    typeUps: st.typeUps || 0,
    cardsAdded: st.cardsAdded || 0,
    straightPlays: st.straightPlays || 0,
    scoredCards: st.scoredCards || 0,
  };
}
/** 出售/移除时把持有期间进度存起来 */
export function flushHeld(st, it) {
  if (!it || it.scope !== 'held') return;
  const cur = heldNowOf(st, it);
  it.g = it.g || {};
  it.g.held = cur;
  delete it.g.snap;
  st.heldGrow = st.heldGrow || {};
  st.heldGrow[heldKey(it)] = cur;
}
export function maxSlots(st) {
  const extra = (st.equipped || []).filter(Boolean).reduce((a, e) => a + (e.slotBonus || 0), 0);
  return Math.min(8, 5 + extra);
}
/** 装备饰品：只作用于已装备的道具 */
export function applyEquipDeco(deco, it) {
  if (!deco || !it) return { ok: false, msg: '没有目标装备' };
  if (it.slotBonus) return { ok: false, msg: '负重附魔不可叠加，也不可被替换' };
  if (['d_e_atk', 'd_e_mult', 'd_e_prism', 'd_e_slot'].indexOf(deco.id) < 0) return { ok: false, msg: '这件饰品不能装在装备上' };
  // 锻造会提高装备售价：攻击/魔力 +1，棱彩/负重 +3
  const FORGE_SELL = { d_e_atk: 1, d_e_mult: 1, d_e_prism: 3, d_e_slot: 3 };
  const sellAdd = FORGE_SELL[deco.id] || 0;
  if (sellAdd) {
    it.sell = (it.sell || 0) - (it.forgeSell || 0) + sellAdd;
    it.forgeSell = sellAdd;
  }
  // 每件装备只保留一种附魔：新附魔直接覆盖旧的
  delete it.extra;
  delete it.slotBonus;
  delete it.bound;
  it.deco = deco.id;
  if (deco.id === 'd_e_atk') it.extra = { pts: 50 };
  else if (deco.id === 'd_e_mult') it.extra = { mult: 8 };
  else if (deco.id === 'd_e_prism') it.extra = { xmult: 1.5 };
  else if (deco.id === 'd_e_slot') { it.slotBonus = 1; it.bound = true; }
  return { ok: true };
}
export function equipStats(st) {
  const eq = st.equipped || [];
  if (st.field && st.field.kind === 'hades' && st.hadesIdx != null) {
    return statsOf(eq.map((it, i) => (i === st.hadesIdx ? null : it)));
  }
  return statsOf(eq);
}
export function addGold(st, n) {
  if (!n) return;
  st.gold += n;
  if (n > 0) {
    st.goldEarned = (st.goldEarned || 0) + n;
    const k = Math.floor(st.goldEarned / 100) - Math.floor((st.goldEarned - n) / 100);
    if (k > 0) growPlus(st, 'g_watch', k);
  }
}
export function spendGold(st, n) {
  if (!n) return;
  st.gold -= n;
  st.goldSpent = (st.goldSpent || 0) + n;
  const k = Math.floor(st.goldSpent / 100) - Math.floor((st.goldSpent - n) / 100);
  if (k > 0) growPlus(st, 'g_bag', k);
}
export function growPlus(st, growId, n) {
  if (!n) return;
  for (const it of st.equipped || []) {
    if (!it || it.grow !== growId) continue;
    it.g = it.g || {};
    it.g[growId] = (it.g[growId] || 0) + n;
  }
}
export function swapEquip(st, a, b) {
  if (a === b) return;
  const eq = st.equipped;
  while (eq.length < 5) eq.push(null);
  const t = eq[a]; eq[a] = eq[b]; eq[b] = t;
}

export function newRun(rnd = Math.random) {
  const deck = shuffle(makeDeck(), rnd);
  const st = {
    startedAt: Date.now(),
    runStats: { maxHit: 0, kills: 0 },
    cycle: 1,
    mode: 'endless',
    floor: 1,
    gold: CFG.START_GOLD,
    rounds: CFG.ROUNDS,
    playsLeft: CFG.PLAYS,
    deck,
    drawPile: deck.slice(),
    hand: [],
    discardPile: [],
    selected: [],
    enemy: null,
    field: null,
    phase: 'battle',
    log: [],
    types: Object.fromEntries(BASIC_KEYS.map(k => [k, { level: 1 }])),
    unlocked: BASIC_KEYS.slice(),
    shop: null,
    shopPick: null,
    charms: ['regen'],
    floorRecycle: 0,
    bHand: 0,
    bPlays: 0,
    bRounds: 0,
    typePlays: {},
    horseUsed: false,
    equipped: [],
    eqSel: null,
  };
  startFloor(st, 1);
  return st;
}

export function startFloor(st, floor) {
  st.floor = floor;
  // 解构与重组：开战前吞噬右侧 1 件装备
  const eq0 = st.equipped || [];
  for (let i = 0; i < eq0.length; i++) {
    const it = eq0[i];
    if (!it || !it.destructRebuild) continue;
    let j = i + 1;
    while (j < eq0.length && (!eq0[j] || eq0[j].bound)) j++;
    if (j < eq0.length && eq0[j]) {
      const victim = eq0[j];
      it.g = it.g || {};
      it.g.bonusMult = (it.g.bonusMult || 0) + (victim.sell || 0) * it.destructRebuild;
      pushLog(st, `解构与重组：吞噬 ${victim.name}（售价 ${victim.sell} ×${it.destructRebuild}）`);
      eq0[j] = null;
    }
  }
  st.val = { suit: SUITS[Math.floor(Math.random() * SUITS.length)].id, rank: RANKS[Math.floor(Math.random() * RANKS.length)], type: HAND_TYPES[Math.floor(Math.random() * HAND_TYPES.length)].key };
  st.freeRefreshUsedCount = 0;
  st.rounds = Math.max(1, CFG.ROUNDS + (st.bRounds || 0) + (equipStats(st).rounds || 0));
  st.playsBase = CFG.PLAYS + (st.bPlays || 0) + equipStats(st).plays;
  st.playsLeft = st.playsBase;
  st.playsMax = st.playsBase;
  st.maxRounds = st.rounds;
  st.swapsLeft = CFG.SWAPS;
  st.phase = 'battle';
  st.selected = [];
  st.discardPile = [];
  st.drawPile = shuffle(st.deck.slice());
  st.hand = [];
  st.shop = [];
  st.shopRefresh = 0;
  st.horseUsed = false;
  st.equipFreeUsed = false;
  st.shopPick = null;
  st.shopUsed = [];
  st.shopSel = 0;
  st.floorRecycle = 0;
  st.startRecycle = equipStats(st).recycle || 0;
  st.playsFloor = 0;
  st.fieldTypes = [];
  st.lockType = null;
  st.forcedUid = null;
  st.hadesIdx = null;
  growPlus(st, 'g_helm', 1);

  const normalMode = st.mode === 'normal';
  const globalFloor = (st.cycle - 1) * CFG.CYCLE_LEN + floor;
  const cfg = floorCfg(globalFloor);
  let cfgKind = cfg.kind;
  if (normalMode) {
    const w = ((globalFloor - 1) % 12) + 1;
    cfgKind = w === 12 ? 'boss' : (w === 4 || w === 8 ? 'elite' : 'normal');
  }
  const base = normalMode ? Math.round(70 * Math.pow(1.12, globalFloor - 1)) : Math.round(120 * Math.pow(1.22, globalFloor - 1));
  let field = makeField(globalFloor, cfgKind, st.mode);
  if (field && (st.equipped || []).some(it => it && it.noField)) field = null;
  st.field = field;
  st.fieldLive = false;
  const FIXED_CYCLES = 10;
  let m;
  if (normalMode) {
    const g2 = Math.floor((globalFloor - 1) / 12);
    const w2 = ((globalFloor - 1) % 12) + 1;
    if (cfgKind === 'boss') {
      const order = [5001, 5002, 5003, 5004, 5005, 5101, 5102, 5103, 5104, 5105];
      m = MON_BOSS.find(x => Number(x.id) === order[g2 % 10]) || MON_BOSS[0];
    } else {
      const sortedNormal = MON_NORMAL.slice().sort((a, b) => Number(a.id) - Number(b.id));
      m = sortedNormal[(g2 * 11 + (w2 - 1)) % sortedNormal.length];
    }
  } else if (st.cycle <= FIXED_CYCLES) {
    if (cfg.kind === 'boss') m = MON_BOSS[Math.min(MON_BOSS.length - 1, st.cycle - 1)];
    else m = MON_NORMAL[((st.cycle - 1) * 11 + (floor - 1)) % MON_NORMAL.length];
  } else {
    const pool = cfg.kind === 'boss' ? MON_BOSS : MON_NORMAL;
    m = pool[hash(globalFloor * 7 + 131) % pool.length];
  }
  m = { ...m, resist: MON_RESIST[m.id] || [] };
  const kind = cfgKind;
  const mult = normalMode ? (kind === 'boss' ? 2 : kind === 'elite' ? 1.2 : 1) : (kind === 'boss' ? 2 : kind === 'elite' ? 1.35 : 1);
  const h = Math.round(base * mult * (hasCharm(st, 'nail') ? 0.8 : 1) * (field && field.ratio ? (1 + field.ratio) : 1));
  st.mons = [{ ...m, kind, hp: h, maxHp: h, dead: false }];
  st.battleScored = 0; st._battleStarted = false;
  st.freePlayUsed = false;
  st.floorRevives = 0;
  for (const c of st.deck || []) if (c.charge) c.charge = 0;
  st.shopBonus = 0;
  st.targetIdx = 0;
  st.enemy = { ...st.mons[0] };
  st.phase = 'idle'; st.monSel = false;
  refill(st);
  sortHand(st, 'rank');
  pushLog(st, `循环 ${st.cycle} · 第 ${floor} 层：${st.enemy.name}（${h} HP）${field ? ' · ' + field.text : ''}`);
}

export function sortHand(st, mode) {
  const order = Object.fromEntries(SUITS.map((s, i) => [s.id, i]));
  const val = c => (c.rank === 'A' ? 10 : Number(c.rank)) + (c.bonus ? 10 : 0);
  st.sortMode = mode;
  st.hand.sort((a, b) => mode === 'suit'
    ? (order[a.suit] - order[b.suit]) || (val(b) - val(a))
    : (val(b) - val(a)) || (order[a.suit] - order[b.suit]));
  st.selected = [];
}

export function resetTable(st) {
  st.selected = [];
  st.discardPile = [];
  st.drawPile = shuffle(st.deck.slice());
  st.hand = [];
  refill(st);
  sortHand(st, st.sortMode || 'rank');
}

export function refill(st) {
  const size = (st.devHand || CFG.HAND_SIZE) + (st.bHand || 0) + (equipStats(st).hand || 0);
  while (st.hand.length < size) {
    if (!st.drawPile.length) {
      if (!st.discardPile.length) break;
      st.drawPile = shuffle(st.discardPile.slice());
      st.discardPile = [];
    }
    const drawn = st.drawPile.pop();
    if (st.fieldLive && st.field && st.field.kind === 'flip' && drawn) drawn.flipped = Math.random() < (st.field.p || 0);
    st.hand.push(drawn);
  }
}

export function toggleSelect(st, uid) {
  if (st.forcedUid === uid && st.selected.includes(uid)) return; // 十二试炼：强制选中的牌不能取消
  const i = st.selected.indexOf(uid);
  if (i >= 0) st.selected.splice(i, 1);
  else if (st.selected.length < 5) st.selected.push(uid);
}

function pushLog(st, msg) {
  st.log.unshift(msg);
  if (st.log.length > 30) st.log.length = 30;
}

export function swapCards(st) {
  if (st.phase !== 'battle') return { ok: false, msg: '现在不能换牌' };
  if (!st.swapsLeft) return { ok: false, msg: '换牌次数不足！' };
  const cards = st.hand.filter(c => st.selected.includes(c.uid));
  if (!cards.length) return { ok: false, msg: '需至少选择一张牌！' };
  if (cards.length > 3) return { ok: false, msg: '一次最多换 3 张' };
  const used = new Set(cards.map(c => c.uid));
  st.hand = st.hand.filter(c => !used.has(c.uid));
  st.discardPile.push(...cards);
  st.selected = [];
  st.swapsLeft--;
  st.swapCount = (st.swapCount || 0) + 1;
  refill(st);
  sortHand(st, st.sortMode || 'rank');
  pushLog(st, `换牌 ${cards.length} 张（剩余 ${st.swapsLeft} 次）`);
  return { ok: true, n: cards.length };
}

export function beginBattle(st, idx) {
  // 战斗前快照：复活时回档到开战前，避免反复刷金币/进度
  try {
    const clone = JSON.parse(JSON.stringify(st));
    delete clone.battleSnap; delete clone.floorSnap;
    st.battleSnap = JSON.stringify(clone);
  } catch (e) {}
  if (typeof idx === 'number' && st.mons && st.mons[idx] && !st.mons[idx].dead) {
    st.targetIdx = idx;
    st.enemy = { ...st.mons[idx], hp: st.mons[idx].maxHp };
  }
  const firstStart = st.phase === 'intel' || st.phase === 'idle';
  if (st.phase === 'intel' || st.phase === 'idle') st.phase = 'battle';
  if (firstStart) {
    st.fieldLive = true;
    if (st.field && st.field.kind === 'gamble') {
      if (st.playsLeft >= (st.field.minPlays || 5) && st.rounds >= (st.field.minRounds || 3)) st.rounds = Math.max(1, st.rounds - 1);
      else st.field = null;
    }
    // 进战重新发牌，让场地效果作用于新的一手
    if (st.hand && st.hand.length) { st.discardPile.push(...st.hand); st.hand = []; }
    st.drawPile = shuffle(st.drawPile || st.deck.slice());
    refill(st);
    sortHand(st, 'rank');
    if (st.field && st.field.kind === 'forceSelect' && st.hand.length) st.forcedUid = st.hand[Math.floor(Math.random() * st.hand.length)].uid;
    if (st.field && st.field.kind === 'hades' && (st.equipped || [])[0]) st.hadesIdx = 0;
  }
  if (st.phase === 'battle' && !st._battleStarted) { st.battleScored = 0; st._battleStarted = true; }
  return st.phase === 'battle';
}

function pickEquipSlot(st) {
  const idx = [];
  (st.equipped || []).forEach((it, i) => { if (it) idx.push(i); });
  return idx.length ? idx[Math.floor(Math.random() * idx.length)] : null;
}
function addDestroy(st, c) {
  st.destroy = st.destroy || { even: 0, odd: 0, broken: 0 };
  if ((c.value || 0) % 2 === 0) st.destroy.even++;
  else st.destroy.odd++;
  if ((c.stickers || []) === undefined) return;
  if ((c.stickers || []).indexOf('broken') >= 0) st.destroy.broken++;
}
export function playSelected(st) {
  if (st.phase !== 'battle' || st.playsLeft <= 0) return { ok: false, msg: '现在不能出牌' };
  const cards = st.hand.filter(c => st.selected.includes(c.uid));
  if (!cards.length) return { ok: false, msg: '至少选 1 张' };
  const evKey = cards.length ? evaluateHand(cards).key : 'high';
  if (!st.unlocked) st.unlocked = [];
  if (!st.unlocked.includes(evKey)) {
    st.unlocked.push(evKey);
    pushLog(st, `解锁牌型：${NAME_BY_KEY[evKey] || evKey}`);
  }
  st.playSeq = (st.playSeq || 0) + 1;
  st.typePlays = st.typePlays || {}; st.typePlays[evKey] = (st.typePlays[evKey] || 0) + 1;
  st.typeLast = st.typeLast || {}; st.typeLast[evKey] = st.playSeq;
  // 机器学习：计分前有 1/4 几率永久升级该牌型
  const upType = () => {
    st.types = st.types || {};
    st.types[evKey] = st.types[evKey] || { level: 1 };
    st.types[evKey].level += 1;
    st.typeUps = (st.typeUps || 0) + 1;
    st.upNotice = { name: NAME_BY_KEY[evKey], level: st.types[evKey].level };
    pushLog(st, `牌型升级：${NAME_BY_KEY[evKey]} → Lv.${st.types[evKey].level}`);
  };
  for (const it of st.equipped || []) if (it && it.chanceLevel && Math.random() < it.chanceLevel) upType();
  // 系统升级：每场战斗首次计分时升级该牌型
  if ((st.playsFloor || 0) === 0) for (const it of st.equipped || []) if (it && it.firstUp) { upType(); break; }
  let level = (st.types[evKey] || { level: 1 }).level;
  if (st.field && st.field.kind === 'repeatBan') {
    // 圣斗士：所有牌型等级提升至当前最高
    let mx = 1;
    for (const k of Object.keys(st.types || {})) mx = Math.max(mx, (st.types[k] && st.types[k].level) || 1);
    level = mx;
  }
  const eqs = equipStats(st);
  const banSuit = st.field && st.field.kind === 'ban' ? st.field.suit : null;
  // 扣税条例：打出的贴纸牌移除贴纸，每张换 0.1 倍率
  const taxItems = (st.equipped || []).filter(it => it && it.taxSticker);
  let taxX = 1;
  if (taxItems.length) {
    let removed = 0;
    for (const c of cards) {
      const tags = (c.stickers || []).filter(t => ['broken', 'steel', 'charge', 'lucky'].indexOf(t) >= 0);
      const hasPoint = (c.bonus || 0) !== 0 || (c.mult || 0) !== 0;
      const hasCharge = (c.charge || 0) !== 0 || (c.chargeUsed || 0) !== 0;
      if (!tags.length && !hasPoint && !hasCharge) continue;
      if (tags.length) c.stickers = c.stickers.filter(t => tags.indexOf(t) < 0);
      delete c.bonus; delete c.mult; delete c.charge; delete c.chargeUsed;
      removed++;
    }
    if (removed) for (const it of taxItems) {
      it.g = it.g || {}; it.g.held = it.g.held || heldZero();
      it.g.held.stickerGrow = (it.g.held.stickerGrow || 0) + removed;
    }
  }

  const recycleTotal = (st.floorRecycle || 0) + (eqs.recycle || 0);
  // 四方晶：本次 4 张出牌先计数，本手即生效
  for (const it of st.equipped || []) {
    if (!it || it.scope !== 'held') continue;
    if (!(it.mods || []).some(m => m.fourPlay != null)) continue;
    if (cards.length !== 4) continue;
    it.g = it.g || {}; it.g.held = it.g.held || heldZero();
    it.g.held.fourPlay = (it.g.held.fourPlay || 0) + 1;
  }
  {
    const evS2 = evaluateHand(cards);
    const scoredSet2 = new Set(evS2.scored);
    for (const it of st.equipped || []) {
      if (!it || it.scope !== 'held') continue;
      if (!(it.mods || []).some(m => m.rank2Grow != null)) continue;
      it.g = it.g || {}; it.g.held = it.g.held || heldZero();
      it.g.held.rank2 = (it.g.held.rank2 || 0) + cards.filter(c => scoredSet2.has(c.uid) && c.rank === '2').length;
    }
  }
  for (const c of st.hand) {
    if (!(c.stickers || []).includes('charge')) continue;
    if (cards.indexOf(c) >= 0) { c.chargeUsed = c.charge || 0; c.charge = 0; }
    else c.charge = (c.charge || 0) + 10;
  }
  const setup = eqScoreSetup(st, cards, evKey);
  const scoreTrace = [];
  const res = scoreHand(cards, { level, banSuit, hand: st.hand, recycle: recycleTotal, multAdd: eqs.mult || 0, typeMult: eqs.typeMult, weakSuit: st.enemy && st.enemy.weak, resist: (st.enemy && st.enemy.resist) || [], pts: eqs.pts || 0, weakPts: eqs.weakPts, weakMult: eqs.weakMult, eqXmult: eqs.xmult * taxX, allScore: eqs.allScore, itemMods: setup.itemMods, ctx: setup.ctx, trace: scoreTrace, commit: true });

  // —— 场地：牌型限制 ——
  const f = st.field;
  let blocked = null;
  if (f && f.kind === 'repeatBan' && (st.fieldTypes || []).includes(evKey)) blocked = '圣斗士：重复牌型无法造成伤害';
  if (f && f.kind === 'singleType' && st.lockType && st.lockType !== evKey) blocked = '理想乡：本层只能打出一种牌型';
  if (f && f.kind === 'fiveOnly' && cards.length < 5) blocked = '打出的牌数量不足5张，无法计分！';
  if (blocked) { res.total = 0; res.exact = 0n; res.blocked = blocked; }
  st.playsFloor = (st.playsFloor || 0) + 1;
  if (evKey === 'straight' || evKey === 'straightFlush') st.straightPlays = (st.straightPlays || 0) + 1;
  st.fieldTypes = st.fieldTypes || [];
  if (!st.fieldTypes.includes(evKey)) st.fieldTypes.push(evKey);
  if (f && f.kind === 'singleType' && !st.lockType) st.lockType = evKey;

  st.lastPlay = { cards: cards.slice(), total: res.total, name: res.name, level: res.level, trace: scoreTrace };
  st.floatDmg = res.total;
  st.runStats.maxHit = Math.max(st.runStats.maxHit || 0, res.total);
  st.scoredCards = (st.scoredCards || 0) + (res.scored ? res.scored.length : 0);
  st.battleScored = (st.battleScored || 0) + (res.scored ? res.scored.length : 0);
  {
    const scoredSet = new Set(res.scored || []);
    for (const it of st.equipped || []) {
      if (!it || it.scope !== 'held') continue;
      it.g = it.g || {};
      it.g.held = it.g.held || heldZero();
      const h = it.g.held, mods = it.mods || [];
      if (mods.some(m => m.luckyGrow != null)) h.luckyGrow = (h.luckyGrow || 0) + (res.luckyHits || 0);
      if (mods.some(m => m.stickerGrow != null) && !it.taxSticker) h.stickerGrow = (h.stickerGrow || 0) + cards.filter(c => (c.stickers || []).length > 0).length;
      if (mods.some(m => m.brokenGrow != null)) h.brokenGrow = (h.brokenGrow || 0) + cards.filter(c => scoredSet.has(c.uid) && (c.stickers || []).includes('broken')).length;
    }
  }
  st.enemy.hp -= res.total;
  if (!Number.isFinite(st.enemy.hp)) st.enemy.hp = 0;
  addGold(st, res.gold || 0);
  if (res.destroy && res.destroy.length) {
    const dead = new Set(res.destroy);
    const remain = st.deck.filter(c => !dead.has(c.uid)).length;
    if (remain === 0 && st.deck.length > 0) {
      // 完整牌库至少保留 1 张：优先保护破碎牌
      const keep = st.deck.find(c => dead.has(c.uid) && (c.stickers || []).includes('broken')) || st.deck[0];
      dead.delete(keep.uid);
    }
    for (const u of dead) { const c = cards.find(x => x.uid === u); if (c) addDestroy(st, c); }
    st.deck = st.deck.filter(c => !dead.has(c.uid));
    st.hand = st.hand.filter(c => !dead.has(c.uid));
  }
  const used = new Set(cards.map(c => c.uid));
  st.hand = st.hand.filter(c => !used.has(c.uid));
  st.discardPile.push(...cards);
  st.floorRecycle = (st.floorRecycle || 0) + (res.discarded || 0);
  growPlus(st, 'g_sword', cards.length);
  growPlus(st, 'g_glove', cards.filter(c => c.stickers && c.stickers.includes('combo')).length);
  growPlus(st, 'g_boots', res.discarded || 0);
  growPlus(st, 'g_ring', res.weakCount || 0);
  st.selected = [];
  if ((st.playsFloor || 0) === 0 && (equipStats(st).freePlay || 0) > 0 && !st.freePlayUsed) {
    st.freePlayUsed = true; // 每场第一次出牌不消耗次数
  } else {
    st.playsLeft--;
  for (const it of st.equipped || []) {
    if (it && (it.mods || []).some(m => m.decay)) { it.g = it.g || {}; it.g.usedPlays = (it.g.usedPlays || 0) + 1; }
  }
  }
  pushLog(st, res.blocked
    ? `${res.name}：${res.blocked}`
    : `${res.name} Lv.${res.level}：${fmtNum(res.chips)} × ${fmtNum(res.mult)} × ${res.xmult.toFixed(1)} = ${fmtNum(res.exact ?? res.total)}` +
      (res.discarded ? ` · 回收 ${res.discarded} 张` : ''));
  const sellItems = (st.equipped || []).filter(it => it && it.sellOnAtk);
  if (sellItems.length) {
    const evS = evaluateHand(cards);
    const atkN = eqs.allScore ? cards.filter(c => c.suit === 'atk').length : cards.filter(c => evS.scored.has(c.uid) && c.suit === 'atk').length;
    for (const it of sellItems) for (let i = 0; i < atkN; i++) if (Math.random() < it.sellOnAtk.prob) it.sell = (it.sell || 0) + it.sellOnAtk.v;
  }
  refill(st);
  if (f && f.kind === 'hades' && (st.equipped || [])[0]) st.hadesIdx = 0;
  if (f && f.kind === 'forceSelect' && (!st.forcedUid || !st.hand.some(c => c.uid === st.forcedUid)) && st.hand.length) {
    st.forcedUid = st.hand[Math.floor(Math.random() * st.hand.length)].uid;
  }

  if (st.enemy.hp <= 0) {
    st.runStats.kills = (st.runStats.kills || 0) + 1;
    st.enemy.hp = 0;
    const ti = st.targetIdx ?? 0;
    if (st.mons && st.mons[ti]) { st.mons[ti].dead = true; st.mons[ti].hp = 0; }
    const base = 5;
    const roundGold = st.rounds;
    const bounty = (st.enemy.kind === 'elite' && hasCharm(st, 'bounty') ? 3 : 0)
      + (st.enemy.kind === 'boss' && hasCharm(st, 'bounty') ? 5 : 0);
    const goldPct = (equipStats(st).gold || 0);
    const gain = (st.field && st.field.kind === 'miser') ? 0 : Math.round((base + roundGold + bounty) * (1 + goldPct));
    for (const it of st.equipped || []) {
      if (!it) continue;
      if (it.endGold) addGold(st, it.endGold);
      if (it.endSelfSell) it.sell = (it.sell || 0) + it.endSelfSell;
      if (it.endAllSell) for (const x of st.equipped) if (x) x.sell = (x.sell || 0) + it.endAllSell;
      if (it.decayMult) { it.g = it.g || {}; it.g.battles = (it.g.battles || 0) + 1; }
    }
    if (st.enemy.kind === 'boss') growPlus(st, 'g_charm', 1);
    addGold(st, gain);
    let interestGain = 0;
    for (const it of st.equipped || []) {
      if (!it || !it.interest) continue;
      const ig = Math.min(5, Math.floor((st.gold || 0) / 5) * it.interest);
      if (ig > 0) { addGold(st, ig); interestGain += ig; }
    }
    const gfWin = (st.cycle - 1) * CFG.CYCLE_LEN + st.floor;
    if (st.mode === 'normal' && gfWin >= 60) {
      if (gfWin >= 120) st.finished = true;
      try { localStorage.setItem('ktp2_endless', '1'); } catch (e) {}
    }
    st.victory = { base, roundGold, bounty, gain, interest: interestGain, rounds: st.rounds };
    st.shopBonus = (st.enemy.kind === 'elite' || st.enemy.kind === 'boss') ? 1 : 0;
    const upN = st.hand.filter(c => (c.stickers || []).includes('upgrade')).length;
    if (upN > 0) {
      let best = null;
      for (const k of Object.keys(st.typePlays || {})) {
        const v = st.typePlays[k], l = (st.typeLast && st.typeLast[k]) || 0;
        if (!best || v > best.v || (v === best.v && l > best.l)) best = { k, v, l };
      }
      if (best) {
        st.types[best.k] = st.types[best.k] || { level: 1 };
        st.types[best.k].level += upN;
        st.victory.up = { name: NAME_BY_KEY[best.k], level: st.types[best.k].level, n: upN };
      }
    }
    resetTable(st);
  st.phase = 'victory';
    pushLog(st, `第 ${st.floor} 层通过 · 金币 +${gain}（剩余回合 ${st.rounds}）`);
    return { ok: true, res };
  }
  if (st.playsLeft <= 0) {
    st.rounds--;
    if (st.rounds <= 0) {
      st.phase = 'dead';
      pushLog(st, '回合耗尽 · 挑战失败');
    } else {
      st.playsLeft = st.playsBase || CFG.PLAYS;
      pushLog(st, `本回合结束，剩余 ${st.rounds} 回合`);
    }
  }
  return { ok: true, res };
}

export const DECOS = [
  { id: 'd_gold', w: 10, name: '黄金边框', target: 'card', desc: '计分时金币+3' },
  { id: 'd_combo', w: 10, name: '连击边框', target: 'card', desc: '计分时该牌再触发一次' },
  { id: 'd_upgrade', w: 10, name: '升级边框', target: 'card', desc: '战斗胜利时若此牌在手牌，升级本场最常用牌型 1 级（多张可叠加）' },
  { id: 'd_atk', w: 20, name: '力量附魔', target: 'card', desc: '伤害+50' },
  { id: 'd_mult', w: 20, name: '魔力附魔', target: 'card', desc: '倍率+8' },
  { id: 'd_prism', w: 5, name: '法力附魔', target: 'card', desc: '倍率×1.5' },
  { id: 'd_e_atk', w: 20, name: '攻击锻造', target: 'equip', desc: '伤害 +50' },
  { id: 'd_e_mult', w: 20, name: '魔力锻造', target: 'equip', desc: '倍率 +8' },
  { id: 'd_e_prism', w: 5, name: '棱彩锻造', target: 'equip', desc: '倍率 ×1.5' },
  { id: 'd_e_slot', w: 1, name: '负重锻造', target: 'equip', desc: '装备槽 +1，并绑定该装备（不可出售）', max: 3 },
];

function clearStick(c) { c.stickers = []; delete c.bonus; delete c.mult; delete c.ench; }
function setStick(c, s) { clearStick(c); c.stickers = [s]; }
// 贴纸 / 附魔 / 边框 三层各自独立，只覆盖同类
export const STICKER_TAGS = ['broken', 'steel', 'charge', 'lucky'];
export const BORDER_TAGS = ['gold', 'combo', 'upgrade'];
export const LAYER_MODS = ['m_str', 'm_mult', 'm_broken', 'm_steel', 'm_charge', 'm_lucky'];
function dropTags(c, tags) { c.stickers = (c.stickers || []).filter(t => tags.indexOf(t) < 0); }
/** 旧数据兼容：以前附魔数值写在 bonus/mult 上，迁到独立字段，避免被贴纸覆盖 */
function normalizeCard(c) {
  if (c.ench && c.enchBonus == null && c.enchMult == null) {
    if (c.ench === 'atk' && c.bonus) { c.enchBonus = c.bonus; delete c.bonus; }
    if (c.ench === 'int' && c.mult) { c.enchMult = c.mult; delete c.mult; }
  }
  if (!c.stickers) c.stickers = [];
}
export function applyDeco(st, deco, cards) {
  for (const c of cards) {
    normalizeCard(c);
    if (deco.id === 'd_gold' || deco.id === 'd_combo' || deco.id === 'd_upgrade') {
      dropTags(c, BORDER_TAGS);
      c.stickers.push(deco.id === 'd_gold' ? 'gold' : deco.id === 'd_combo' ? 'combo' : 'upgrade');
      continue;
    }
    if (deco.target !== 'card') continue;
    dropTags(c, ['prism']);
    delete c.ench; delete c.enchBonus; delete c.enchMult;
    if (deco.id === 'd_atk') { c.ench = 'atk'; c.enchBonus = 50; }
    if (deco.id === 'd_mult') { c.ench = 'int'; c.enchMult = 8; }
    if (deco.id === 'd_prism') { c.ench = 'mp'; c.stickers.push('prism'); }
  }
}


function pickWeighted(list, n, rng = Math.random) {
  const pool = list.slice();
  const out = [];
  while (out.length < n && pool.length) {
    const total = pool.reduce((a, x) => a + (x.w || 1), 0);
    let r = rng() * total;
    let idx = pool.length - 1;
    for (let i = 0; i < pool.length; i++) { r -= (pool[i].w || 1); if (r <= 0) { idx = i; break; } }
    out.push(pool.splice(idx, 1)[0]);
  }
  return out;
}

export const MODS = [
  { id: 'm_str', name: '力量贴纸', w: 10, max: 2, desc: '伤害 +20' },
  { id: 'm_mult', name: '魔力贴纸', w: 10, max: 2, desc: '倍率 +3' },
  { id: 'm_broken', name: '破碎贴纸', w: 5, max: 1, desc: '倍率×2，1/2 概率摧毁该牌' },
  { id: 'm_steel', name: '法力贴纸', w: 1, max: 1, desc: '结算时手牌中持有此牌，计分牌型倍率×1.5' },
  { id: 'm_charge', name: '蓄力贴纸', w: 10, max: 2, desc: '手牌中持有此牌，每次计分此牌伤害+10' },
  { id: 'm_lucky', name: '幸运贴纸', w: 10, max: 2, desc: '计分时 1/5 概率倍率+15；1/10 概率金币+5（连击可再触发）' },
  { id: 'm_plus', name: '点数增幅', w: 10, max: 2, desc: '点数 +1' },
  { id: 'm_del', name: '手牌删除', w: 10, max: 2, desc: '从牌库删除' },
  { id: 'm_copy', name: '手牌复制', w: 10, max: 2, desc: '左牌变成右牌' },
  { id: 'm_fire', name: '火元素转换', w: 10, max: 3, desc: '转为火' },
  { id: 'm_water', name: '水元素转换', w: 10, max: 3, desc: '转为水' },
  { id: 'm_wood', name: '木元素转换', w: 10, max: 3, desc: '转为木' },
  { id: 'm_light', name: '光元素转换', w: 10, max: 3, desc: '转为光' },
  { id: 'm_dark', name: '暗元素转换', w: 10, max: 3, desc: '转为暗' },
  { id: 'm_atk', name: '物攻转换', w: 10, max: 3, desc: '转为物攻' },
];

export function applyMod(st, mod, cards) {
  const cs = cards;
  if (LAYER_MODS.indexOf(mod.id) >= 0) {
    for (const c of cs) {
      normalizeCard(c);
      dropTags(c, STICKER_TAGS);
      delete c.bonus; delete c.mult; delete c.charge; delete c.chargeUsed;
      if (mod.id === 'm_str') c.bonus = 20;
      if (mod.id === 'm_mult') c.mult = 3;
      if (mod.id === 'm_broken') c.stickers.push('broken');
      if (mod.id === 'm_steel') c.stickers.push('steel');
      if (mod.id === 'm_charge') c.stickers.push('charge');
      if (mod.id === 'm_lucky') c.stickers.push('lucky');
    }
  }
  if (mod.id === 'm_plus') cs.forEach(c => {
    c.value = (c.rank === 'A' ? 10 : c.value) + 1;
    c.rank = Object.keys({ '2': 2, '3': 3, '4': 4, '5': 5, '6': 6, '7': 7, '8': 8, '9': 9, A: 10 }).find(k => (k === 'A' ? 10 : +k) === c.value) || c.rank;
  });
  if (mod.id === 'm_del') {
    if (st.deck.length - cs.length < 1) return { ok: false, msg: '牌库至少保留 1 张' };
    for (const c of cs) addDestroy(st, c);
    const ids = new Set(cs.map(c => c.uid));
    st.deck = st.deck.filter(c => !ids.has(c.uid));
    st.hand = st.hand.filter(c => !ids.has(c.uid));
  }
  if (mod.id === 'm_copy' && cs.length === 2) {
    const [left, right] = cs;
    for (const k of ['suit', 'rank', 'value', 'stickers', 'bonus', 'mult', 'xmult', 'ench', 'enchBonus', 'enchMult', 'charge', 'chargeUsed']) {
      if (right[k] === undefined) delete left[k];
      else left[k] = Array.isArray(right[k]) ? right[k].slice() : right[k];
    }
  }
  const suit = { m_fire: 'fire', m_water: 'water', m_wood: 'wood', m_light: 'light', m_dark: 'dark', m_atk: 'atk' }[mod.id];
  if (suit) cs.forEach(c => { c.suit = suit; });
}

export const CHARMS = [
  { id: 'regen', name: '重生护符', desc: '不是被丢弃，而是新生。每打出 1 张未计分牌（不含无效牌），获得回收倍率 ×0.1，战斗结束后重置', unique: true },
  { id: 'oldcoin', name: '旧铜币', desc: '商店所有商品售价 -1', unique: true },
  { id: 'trader', name: '行商筹码', desc: '商店所有商品售价 -1', unique: true },
  { id: 'horse', name: '幸运马蹄', desc: '每个商店可免费刷新 1 次', unique: true },
  { id: 'compass', name: '寻货罗盘', desc: '商店刷新费用 -1', unique: true },
  { id: 'hammer', name: '淬火小锤', desc: '牌型升级效果翻倍（+2 级）', unique: true },
  { id: 'dice', name: '占卜骨骰', desc: '牌型升级必定出现你最常用的牌型', unique: true },
  { id: 'dust', name: '妖精之尘', desc: '新卡牌强化时，35% 概率额外获得一条强化效果', unique: true },
  { id: 'glitter', name: '吉普赛亮片', desc: '装饰出现概率 ×2', unique: true },
  { id: 'wallet', w: 5, name: '窃贼钱袋', desc: '立即获得 15 金币（可重复刷出）', unique: false },
  { id: 'contract', w: 5, name: '贪婪契约', desc: '立即获得装备栏所有装备售价 ×2 的金币（上限 20，可重复）', unique: false },
  { id: 'bounty', name: '悬赏令', desc: '击败精英 +3 金、BOSS +5 金', unique: true },
  { id: 'pocket', name: '次元口袋', desc: '手牌上限 +1', unique: true },
  { id: 'magichand', name: '魔术手', desc: '每回合出牌上限 +1', unique: true },
  { id: 'gambler', name: '赌徒指骨', desc: '每回合出牌上限 +1', unique: true },
  { id: 'hourglass', name: '时间沙漏', desc: '每层回合数 +1', unique: true },
  { id: 'nail', name: '锈蚀棺钉', desc: '敌人生命值 -20%', unique: true },
];

export function hasCharm(st, id) { return st.charms.includes(id); }
export function discountOf(st) { return ['oldcoin', 'trader'].filter(id => st.charms.includes(id)).length; }
export function priceOf(st, base) { return Math.max(0, base - discountOf(st)); }
export function freeRefreshTotal(st) {
  let total = 0;
  const eq = equipStats(st);
  total += Math.max(0, eq.free || 0);
  for (const it of st.equipped || []) if (it && it.freeRefresh) total += 1;
  if (hasCharm(st, 'horse')) total += 1;
  return total;
}
export function freeRefreshLeft(st) {
  return Math.max(0, freeRefreshTotal(st) - (st.freeRefreshUsedCount || 0));
}
export function refreshPriceOf(st) {
  if (freeRefreshLeft(st) > 0) return 0;
  return Math.max(0, 5 + (st.shopRefresh || 0) - (hasCharm(st, 'compass') ? 1 : 0));
}

export function applyCharm(st, ch) {
  if (ch.id === 'wallet') addGold(st, 15);
  if (ch.id === 'contract') {
    const eq = (st.equipped || []).filter(Boolean);
    addGold(st, Math.min(20, 2 * eq.reduce((a, e) => a + (e.sell || 0), 0)));
  }
  if (ch.id === 'pocket') st.bHand = (st.bHand || 0) + 1;
  if (ch.id === 'magichand' || ch.id === 'gambler') st.bPlays = (st.bPlays || 0) + 1;
  if (ch.id === 'hourglass') st.bRounds = (st.bRounds || 0) + 1;
  if (ch.unique) st.charms.push(ch.id);
  pushLog(st, `护符：${ch.name} · ${ch.desc}`);
}

export const CATS = {
  charm: { name: '护符', w: 10, tiers: [{ n: 2, price: 6 }] },
  deco: { name: '装饰', w: 10, tiers: [{ n: 2, price: 5 }] },
  type: { name: '牌型升级', w: 20, tiers: [{ n: 3, price: 3 }, { n: 5, price: 4 }, { n: 5, price: 6, pick: 2 }] },
  mod: { name: '卡牌改造', w: 20, tiers: [{ n: 3, price: 3 }, { n: 5, price: 4 }] },
  card: { name: '新卡牌', w: 20, tiers: [{ n: 3, price: 3 }, { n: 5, price: 4 }, { n: 5, price: 6, pick: 2 }] },
  equip: { name: '装备', w: 20, tiers: [{ n: 2, price: 3 }, { n: 4, price: 4 }, { n: 4, price: 6, pick: 2 }] },
};

function rollShop(st, initial) {
  const pool = Object.keys(CATS);
  const out = [];
  const k = (st.enemy && st.enemy.kind) || 'normal';
  const lo = 2, hi = 3; // 基础 2~3 个商品
  const bonus = st.shopBonus || 0;
  const early = initial && st.floor <= 3;
  const want = early ? 2 : lo + bonus + Math.floor(Math.random() * (hi - lo + 1));
  while (out.length < want) {
    const cand = pool;
    const total = cand.reduce((a, id) => a + CATS[id].w * (id === 'deco' && hasCharm(st, 'glitter') ? 2 : 1), 0);
    let r = Math.random() * total;
    let pick = cand[0];
    for (const id of cand) {
      r -= CATS[id].w * (id === 'deco' && hasCharm(st, 'glitter') ? 2 : 1);
      if (r <= 0) { pick = id; break; }
    }
    const meta = CATS[pick];
    const early = st.cycle === 1 && st.floor <= 3;
    const tiers = early ? meta.tiers.filter(t => (t.pick || 1) === 1 && t.n <= 3) : meta.tiers;
    const t = tiers[Math.floor(Math.random() * (tiers.length || 1))] || meta.tiers[0];
    out.push({ id: pick, name: meta.name, tierIdx: meta.tiers.indexOf(t), n: t.n, price: t.price, pick: t.pick || 1 });
  }
  if (st.cycle === 1 && st.floor <= 3 && !out.some(o => o.id === 'equip')) {
    const meta = CATS.equip, t = meta.tiers[0];
    out[out.length - 1] = { id: 'equip', name: meta.name, tierIdx: 0, n: t.n, price: t.price, pick: 1 };
  }
  return out;
}

export function shopRefreshCost(st) {
  return refreshPriceOf(st);
}

export function blankRelic(it) {
  const base = SPECIAL_EQUIPS.find(e => e.name === it.name) || it;
  const out = Object.assign({}, base, { id: 'relic_' + Date.now() + '_' + Math.floor(Math.random() * 1e4), defId: base.id, g: {} });
  delete out.deco; delete out.extra; delete out.slotBonus; delete out.bound; delete out.charge;
  return out;
}
export function openShop(st) {
  st.phase = 'shop';
  st.selected = [];
  if (!st.hand || !st.hand.length) refill(st);
  if (!st.shop || !st.shop.length) {
    st.shopBonus = st.shopBonus || 0;
    st.shop = rollShop(st, true);
    st.shopBonus = 0;
    // 打完第一层后的首轮商店：固定 2 格，装备 + 遗物（无遗物则装备 + 随机）
    if (!st.firstShopDone && st.cycle === 1) {
      st.firstShopDone = true;
      const rest = st.shop.filter(o => o.id !== 'equip' && o.id !== 'relic');
      const equipTile = { id: 'equip', name: '装备', tierIdx: 1, n: 4, price: 4, pick: 1 };
      if (st.relicPending && st.relicItem) {
        st.shop = [equipTile, { id: 'relic', name: '遗物：' + st.relicItem.name, tierIdx: 0, n: 1, price: 5, pick: 1 }];
      } else {
        st.shop = [equipTile, rest[0] || { id: 'card', name: '新卡牌', tierIdx: 0, n: 3, price: 3, pick: 1 }];
      }
    }
    st.shopUsed = [];
    st.shopSel = 0;
  st.floorRecycle = 0;
  st.startRecycle = equipStats(st).recycle || 0;
  growPlus(st, 'g_helm', 1);
  }
  st.shopPick = null;
}

export function swapHand(st, a, b) {
  const i = st.hand.findIndex(c => c.uid === a);
  const j = st.hand.findIndex(c => c.uid === b);
  if (i < 0 || j < 0 || i === j) return { ok: false };
  [st.hand[i], st.hand[j]] = [st.hand[j], st.hand[i]];
  return { ok: true };
}

function isGrowthItem(it) {
  if (!it) return false;
  if ((it.mods || []).some(m => m.decay) || it.decayMult) return false;
  const h = it.g && it.g.held;
  if (!h) return false;
  return Object.keys(h).some(k => {
    const v = h[k];
    if (typeof v === 'number') return v > 0;
    if (v && typeof v === 'object') return Object.values(v).some(x => x > 0);
    return false;
  });
}
function stashEquipG(st, it) {
  if (!it || !isGrowthItem(it)) return;
  const k = it.defId || it.id;
  if (!k) return;
  st.gStash = st.gStash || {};
  st.gStash[k] = JSON.parse(JSON.stringify(it.g || {}));
}
function restoreEquipG(st, it) {
  if (!it) return;
  const k = it.defId || it.id;
  if (!k || !st.gStash || !st.gStash[k]) return;
  it.g = JSON.parse(JSON.stringify(st.gStash[k]));
  delete st.gStash[k];
}
export function sellEquip(st, i) {
  const it = (st.equipped || [])[i];
  if (!it) return { ok: false, msg: '没有这件装备' };
  if (it.bound) return { ok: false, msg: '负重附魔绑定了这件装备，无法出售' };
  flushHeld(st, it);
  stashEquipG(st, it);
  const price = it.sell != null ? it.sell : 2;
  st.equipped.splice(i, 1);
  if (st.eqSel === i) st.eqSel = null;
  addGold(st, price);
  pushLog(st, `出售 ${it.name} · 金币 +${price}`);
  return { ok: true, price, name: it.name };
}

export function refreshShop(st) {
  const price = refreshPriceOf(st);
  if (st.gold < price) return { ok: false, msg: '金币不够' };
  spendGold(st, price);
  if (price === 0) st.freeRefreshUsedCount = (st.freeRefreshUsedCount || 0) + 1;
  if (price > 0) st.shopRefresh++;
  for (const it of st.equipped || []) {
    if (!it || it.scope !== 'held') continue;
    if (!(it.mods || []).some(m => m.refreshGrow != null)) continue;
    it.g = it.g || {}; it.g.held = it.g.held || heldZero();
    it.g.held.refreshGrow = (it.g.held.refreshGrow || 0) + 1;
  }
  st.shopBonus = 0;
  st.shop = rollShop(st, false);
  st.shopUsed = [];
  st.shopSel = 0;
  st.shopPick = null;
  pushLog(st, `刷新商店 · 金币 -${price}`);
  return { ok: true };
}

const CARD_ENH_POOLS = {
  sticker: ['m_str', 'm_mult', 'm_broken', 'm_steel', 'm_charge', 'm_lucky'],
  ench: ['d_atk', 'd_mult', 'd_prism'],
  border: ['d_gold', 'd_combo', 'd_upgrade'],
};
function rollCardEnhs(st) {
  const kinds = ['sticker', 'ench', 'border'];
  const pickOne = (kind) => {
    const ids = CARD_ENH_POOLS[kind];
    const id = ids[Math.floor(Math.random() * ids.length)];
    const def = MODS.find(m => m.id === id) || DECOS.find(d => d.id === id) || { id, name: id };
    return { kind, id, name: def.name };
  };
  const out = [];
  if (Math.random() < 0.25) out.push(pickOne(kinds[Math.floor(Math.random() * 3)]));
  if (out.length && hasCharm(st, 'dust') && Math.random() < 0.35) {
    const other = kinds.filter(k => k !== out[0].kind);
    out.push(pickOne(other[Math.floor(Math.random() * other.length)]));
  }
  return out;
}
export function openTier(st, id, idx) {
  if (id === 'relic') {
    if (!st.relicPending || !st.relicItem) return { ok: false, msg: '没有遗物可买' };
    const cost = priceOf(st, 5);
    if (st.gold < cost) return { ok: false, msg: '金币不够' };
    if ((st.equipped || []).filter(Boolean).length >= maxSlots(st)) return { ok: false, msg: '装备栏已满' };
    spendGold(st, cost);
    const item = st.relicItem;
    st.equipped = st.equipped || [];
    const hole = st.equipped.indexOf(null);
    if (hole >= 0) st.equipped[hole] = item; else st.equipped.push(item);
    st.relicPending = false;
    delete st.relicItem;
    try { localStorage.removeItem('ktp2_relic'); } catch (e) {}
    pushLog(st, `遗物回归：${item.name}`);
    st.shop = (st.shop || []).filter(o => o.id !== 'relic');
    st.shopSel = 0;
    return { ok: true };
  }
  const o = st.shop.find(x => x.id === id);
  if (!o) return { ok: false, msg: '没有这一项' };
  if (idx != null && (st.shopUsed || []).includes(idx)) return { ok: false, msg: '本店这一项已买过' };
  const cost = priceOf(st, o.price);
  if (st.gold < cost) return { ok: false, msg: '金币不够' };
  spendGold(st, cost);
  if (['charm', 'deco', 'type', 'mod', 'card', 'equip'].indexOf(id) >= 0) bumpBought(st, id);
  if (idx != null) { st.shopUsed = st.shopUsed || []; if (!st.shopUsed.includes(idx)) st.shopUsed.push(idx); }
  pushLog(st, `进入 ${o.name} · 金币 -${cost}`);
  let t = { n: o.n, price: o.price, pick: o.pick };
  {
    const meta0 = CATS[id];
    const tt = meta0 && ((o.tierIdx != null && meta0.tiers[o.tierIdx]) || meta0.tiers.find(x => x.n === o.n && x.price === o.price));
    if (tt) t = { n: tt.n, price: tt.price, pick: tt.pick || 1 };
  }
  const need = t.pick || 1;
  let options;
  if (id === 'type') {
    let pool = shuffle(st.unlocked.slice());
    if (hasCharm(st, 'dice')) {
      const top = Object.entries(st.typePlays).sort((a, b) => b[1] - a[1])[0];
      if (top && st.unlocked.includes(top[0])) pool = [top[0], ...pool.filter(k => k !== top[0])];
    }
    options = pool.slice(0, t.n).map(k => ({ key: k, name: NAME_BY_KEY[k], level: (st.types[k] || { level: 1 }).level }));
    st.shopPick = { id, need: t.pick || 1, price: 0, options, chosen: [], stage: 'choice' };
    return { ok: true };
  } else if (id === 'card') {
    options = Array.from({ length: t.n }, () => {
      const s = SUITS[Math.floor(Math.random() * SUITS.length)].id;
      const r = RANKS[Math.floor(Math.random() * RANKS.length)];
      const enhs = rollCardEnhs(st);
      return { suit: s, rank: r, value: r === 'A' ? 10 : parseInt(r), enhs };
    });
    st.shopPick = { id, need: t.pick || 1, price: 0, options, chosen: [], stage: 'choice' };
    return { ok: true };
  } else if (id === 'mod') {
    {
      const bag = MODS.slice(); options = [];
      while (options.length < t.n && bag.length) {
        const total = bag.reduce((a2, m) => a2 + (m.w || 1), 0);
        let r = Math.random() * total, k = bag.length - 1;
        for (let j = 0; j < bag.length; j++) { r -= (bag[j].w || 1); if (r <= 0) { k = j; break; } }
        options.push(bag.splice(k, 1)[0]);
      }
    }
    st.shopPick = { id, need: 1, price: 0, options, chosen: [], stage: 'mod' };
    return { ok: true };
  } else if (id === 'deco') {
    const bound = (st.equipped || []).filter(it => it && it.slotBonus).length;
    const pool = bound >= 3 ? DECOS.filter(d => d.id !== 'd_e_slot') : DECOS;
    options = pickWeighted(pool, t.n);
    st.shopPick = { id, need: 1, price: 0, options, chosen: [], stage: 'deco' };
    return { ok: true };
  } else if (id === 'charm') {
    const owned = new Set(st.charms);
    const pool = CHARMS.filter(c => !c.unique || !owned.has(c.id));
    options = pickWeighted(pool, t.n);
    st.shopPick = { id, need: 1, price: 0, options, chosen: [], stage: 'charm' };
    return { ok: true };
  } else if (id === 'equip') {
    options = rollEquip(st, t.n);
    st.shopPick = { id, need: t.pick || 1, price: 0, options, chosen: [], stage: 'equipItem' };
    return { ok: true };
  } else {
    return { ok: false, msg: '这一类还没做' };
  }
  st.shopPick = { id, need, price: 0, options, chosen: [] };
  return { ok: true };
}

export function selectDeco(st, idx) {
  const p = st.shopPick;
  if (!p || p.id !== 'deco') return;
  p.deco = p.options[idx];
  if (p.deco.target === 'equip') {
    p.chosen = [];
    p.stage = 'equip';
    return;
  }
  p.stage = 'cards';
  p.chosen = [];
  p.need = 1;
}

export function selectMod(st, idx) {
  const p = st.shopPick;
  if (!p || p.id !== 'mod') return;
  p.mod = p.options[idx];
  p.stage = 'cards';
  p.chosen = [];
  p.need = p.mod.max;
}

export function toggleCardPick(st, uid) {
  const p = st.shopPick;
  if (!p || !['cards','mod','deco'].includes(p.stage)) return;
  const i = p.chosen.indexOf(uid);
  const max = (p.mod || p.deco || (p.options && p.options[p.sel||0]) || {}).max || 1;
  if (i >= 0) p.chosen.splice(i, 1);
  else if (p.chosen.length < max) p.chosen.push(uid);
}

export function togglePick(st, idx) {
  const p = st.shopPick;
  if (!p) return null;
  const need = p.need || 1;
  const i = p.chosen.indexOf(idx);
  if (i >= 0) { p.chosen.splice(i, 1); return 'off'; }
  if (need <= 1) { p.chosen = [idx]; return 'on'; } // 单选：直接切换
  if (p.chosen.length < need) { p.chosen.push(idx); return 'on'; }
  // 已选满：取消最早选择的，再选中新的
  p.chosen.shift();
  p.chosen.push(idx);
  return 'swap';
}

function bumpBought(st, k) { st.bought = st.bought || {}; st.bought[k] = (st.bought[k] || 0) + 1; }
export function confirmPick(st) {
  if (st.shopPick && st.shopPick.stage === 'equipItem') {
    if (!st.shopPick.chosen.length) { st.shopPick = null; return { ok: true }; }
    const have = (st.equipped || []).filter(Boolean).length;
    if (have + st.shopPick.chosen.length > maxSlots(st)) return { ok: false, msg: `装备栏空间不足（最多 ${maxSlots(st)} 件）` };

    st.equipped = st.equipped || [];
    for (const i of st.shopPick.chosen) {
      const e = st.shopPick.options[i];
      if (!e) continue;
      const hole = st.equipped.indexOf(null);
      if (hole >= 0) st.equipped[hole] = e;
      else if (st.equipped.length < maxSlots(st)) st.equipped.push(e);
      else st.equipped.push(e);
      restoreEquipG(st, e);
      snapshotHeld(st, e);
      pushLog(st, `获得装备：${e.name}`);
    }
    st.shopPick = null;
    return { ok: true };
  }
  const p = st.shopPick;
  if (!p) return { ok: false, msg: '没有可确认的' };
  if (p.stage === 'equip') {
    if (!p.chosen.length) return { ok: false, msg: '先选一件装备' };
    const it = (st.equipped || [])[p.chosen[0]];
    const r2 = applyEquipDeco(p.deco, it);
    if (!r2.ok) return r2;
    pushLog(st, `装备饰品：${it.name} · ${p.deco.name}`);
    st.shopPick = null;
    return { ok: true };
  }
  if (p.stage === 'cards') {
    if (!p.chosen.length) return { ok: false, msg: '至少选 1 张手牌' };
    const cards = p.chosen.map(uid => st.deck.find(c => c.uid === uid) || st.hand.find(c => c.uid === uid)).filter(Boolean);
    if (p.deco) {
      applyDeco(st, p.deco, cards);
      pushLog(st, `装饰：${p.deco.name} × ${cards.length} 张`);
    } else {
      if (p.mod && p.mod.id === 'm_del' && st.deck.length - cards.length < 1) return { ok: false, msg: '牌库至少保留 1 张' };
      applyMod(st, p.mod, cards);
      pushLog(st, `改造：${p.mod.name} × ${cards.length} 张`);
    }
    st.shopPick = null;
    return { ok: true };
  }
  if (!p.chosen.length) return { ok: false, msg: '至少选 1 个' };
  const picks = p.chosen.map(i => p.options[i]);
  if (p.id === 'charm') {
    for (const o of picks) applyCharm(st, o);
  } else if (p.id === 'type') {
    const step = hasCharm(st, 'hammer') ? 2 : 1;
    for (const o of picks) {
      st.types[o.key] = st.types[o.key] || { level: 1 };
      st.types[o.key].level += step;
    st.typeUps = (st.typeUps || 0) + step;
    }
    pushLog(st, `牌型升级：${picks.map(o => `${o.name} → Lv.${st.types[o.key].level}`).join('、')}`);
  } else if (p.id === 'card') {
    for (const o of picks) {
      const card = { uid: 'c' + Math.random().toString(36).slice(2, 8), suit: o.suit, rank: o.rank, value: o.value, bonus: 0, mult: 0, xmult: 1, stickers: [] };
      for (const enh of (o.enhs || [])) {
        if (enh.kind === 'sticker') { const m = MODS.find(x => x.id === enh.id); if (m) applyMod(st, m, [card]); }
        else { const d = DECOS.find(x => x.id === enh.id); if (d) applyDeco(st, d, [card]); }
      }
      st.deck.push(card);
      st.cardsAdded = (st.cardsAdded || 0) + 1;
    }
    pushLog(st, `新卡牌 +${picks.length}${picks.some(o => (o.enhs || []).length) ? '（含强化：' + picks.filter(o => (o.enhs || []).length).map(o => o.enhs.map(e => e.name).join('+')).join('、') + '）' : ''}`);
  } else {
    return { ok: false, msg: '这个选项不能这样确认' };
  }
  st.shopPick = null;
  return { ok: true };
}

export function reviveFloor(st) {
  if ((st.floorRevives || 0) >= 3) return { ok: false, msg: '本层复活次数已用完（上限 3 次）' };
  const usedRevives = (st.floorRevives || 0) + 1;
  if (st.battleSnap) {
    try {
      const snap = JSON.parse(st.battleSnap);
      Object.assign(st, snap);
    } catch (e) {}
  }
  delete st.battleSnap;
  st.revives = (st.revives || 0) + 1;
  startFloor(st, st.floor);
  st.floorRevives = usedRevives;
  return { ok: true };
}
export function nextFloor(st) {
  const gf = (st.cycle - 1) * CFG.CYCLE_LEN + st.floor;
  if (st.mode === 'normal' && gf >= 120) { st.finished = true; return { ok: true, done: true }; }
  resetTable(st);
  if (st.mode === 'normal') {
    st.cycle = 1;
    startFloor(st, gf + 1);
  } else if (st.floor >= CFG.BOSS_FLOOR) {
    st.cycle++;
    startFloor(st, 1);
  } else {
    startFloor(st, st.floor + 1);
  }
}
