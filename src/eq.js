// 装备系统 v2：8 部位 × 4 品阶 + 8 副词条 + 12 套装 + 成长装备
export const PARTS = [
  { id: 'weapon', name: '武器', base: 30, mult: 1.00 },
  { id: 'glove',  name: '护手', base: 4,  mult: 1.00 },
  { id: 'helm',   name: '头盔', base: 6,  mult: 1.00 },
  { id: 'cloth',  name: '衣服', base: 0.10, mult: 1.00 },
  { id: 'pants',  name: '裤子', base: 2,  mult: 1.00 },
  { id: 'shoes',  name: '鞋子', base: 1,  mult: 1.00 },
  { id: 'ring',   name: '戒指', base: 25, mult: 1.00 },
  { id: 'neck',   name: '项链', base: 0.40, mult: 1.00 },
];
export const TIERS = [
  { id: 'fine',  name: '精良', k: 1.00, subs: 0, price: 1, sell: 1, color: '#9aa0a6' },
  { id: 'rare',  name: '稀有', k: 1.20, subs: 1, price: 2, sell: 2, color: '#4a90d9' },
  { id: 'dark',  name: '暗金', k: 1.50, subs: 1, price: 4, sell: 4, color: '#c9a227' },
  { id: 'set',   name: '套装', k: 1.70, subs: 1, price: 5, sell: 3, color: '#8e44ad' },
];
export const SUBS = [
  { k: 'gold',      v: 0.08, label: '金币获取', fmt: v => `+${Math.round(v * 100)}%` },
  { k: 'recycle',   v: 1,    label: '每关回收', fmt: v => `+${v} 层` },
  { k: 'weakPts',   v: 6,    label: '弱点点数', fmt: v => `+${v}` },
  { k: 'weakMult',  v: 0.05, label: '弱点倍率', fmt: v => `+${v.toFixed(2)}` },
  { k: 'cond',      v: 2,    label: '牌型条件倍率', fmt: v => `+${v}` },
  { k: 'shopOff',   v: 1,    label: '商店折扣', fmt: v => `-${v} 金` },
  { k: 'pts',       v: 10,   label: '牌型点数', fmt: v => `+${v}` },
  { k: 'xmult',     v: 0.03, label: '最终乘倍率', fmt: v => `×${(1 + v).toFixed(2)}` },
];
export const SETS = [
  { id: 'endless', name: '无尽意志', pieces: 5, parts: ['weapon','helm','cloth','pants','shoes'],
    bonuses: [{ n: 2, k: 'pts', v: 15, text: '牌型点数 +15' }, { n: 4, k: 'mult', v: 4, text: '牌型倍率 +4' }, { n: 5, k: 'freePlay', v: 1, text: '每场第一次出牌不消耗次数' }] },
  { id: 'styx', name: '冥河的低语', pieces: 5, parts: ['weapon','glove','helm','cloth','ring'],
    bonuses: [{ n: 2, k: 'weakPts', v: 8, text: '弱点点数 +8' }, { n: 4, k: 'weakMult', v: 0.3, text: '弱点倍率 +0.30' }, { n: 5, k: 'weakExtra', v: 0.2, text: '每张弱点牌额外 +0.2 倍率（上限 +1.0）' }] },
  { id: 'oath', name: '夺城之誓', pieces: 5, parts: ['weapon','glove','helm','cloth','neck'],
    bonuses: [{ n: 2, k: 'gold', v: 0.25, text: '金币获取 +25%' }, { n: 4, k: 'shopOff', v: 1, text: '商品售价 -1 金' }, { n: 5, k: 'freeRefresh', v: 1, text: '每层首次刷新免费' }] },
  { id: 'iron', name: '钢铁之心', pieces: 5, parts: ['helm','cloth','pants','shoes','ring'],
    bonuses: [{ n: 2, k: 'recycle', v: 1, text: '起始回收 +1 层' }, { n: 4, k: 'recycleMult', v: 0.3, text: '固定回收倍率 +0.30' }, { n: 5, k: 'keepRecycle', v: 0.5, text: '关末回收倍率保留 50%' }] },
  { id: 'thorn', name: '背叛者尖刺', pieces: 5, parts: ['weapon','glove','ring','helm','neck'],
    bonuses: [{ n: 2, k: 'comboAdd', v: 0.15, text: '连击追加 +0.15' }, { n: 4, k: 'comboAdd', v: 0.3, text: '连击追加 +0.30' }, { n: 5, k: 'comboExtra', v: 1, text: '连击牌额外记分 1 次' }] },
  { id: 'last', name: '绝境逢生', pieces: 5, parts: ['cloth','pants','shoes','helm','neck'],
    bonuses: [{ n: 2, k: 'hand', v: 1, text: '起始手牌 +1' }, { n: 4, k: 'plays', v: 1, text: '每层出牌 +1' }, { n: 5, k: 'extraPlay', v: 1, text: '次数用尽可额外出一手' }] },
  { id: 'sky', name: '天行者', pieces: 3, parts: ['weapon','glove','ring'],
    bonuses: [{ n: 3, k: 'hand', v: 2, text: '起始手牌 +2，首次洗牌后抽 3' }] },
  { id: 'red', name: '红色装束', pieces: 3, parts: ['helm','cloth','pants'],
    bonuses: [{ n: 3, k: 'gold', v: 0.30, text: '金币获取 +30%' }] },
  { id: 'flawless', name: '无暇王者', pieces: 3, parts: ['weapon','cloth','neck'],
    bonuses: [{ n: 3, k: 'typeMult', v: 6, type: 'flush', text: '同花牌型倍率 +6' }] },
  { id: 'jade', name: '白玉', pieces: 2, parts: ['neck','ring'],
    bonuses: [{ n: 2, k: 'weakMult', v: 0.2, text: '弱点倍率 +0.20' }] },
  { id: 'twin', name: '双生子', pieces: 2, parts: ['neck','ring'],
    bonuses: [{ n: 2, k: 'pts', v: 10, text: '牌型点数 +10' }] },
  { id: 'rage', name: '狂暴之力', pieces: 2, parts: ['glove','neck'],
    bonuses: [{ n: 2, k: 'comboAdd', v: 0.1, text: '连击追加 +0.10' }] },
];
const G_NAMES = { weapon: '破损的短剑', glove: '缺口的护手', helm: '开裂的头盔', ring: '空洞的戒指', neck: '旧怀表', cloth: '空的钱袋', shoes: '磨破的鞋' };
export const GROW = [
  { id: 'g_sword', part: 'weapon', name: '破损的短剑', text: '每打出 10 张同花色牌 → 点数 +1', k: 'pts', per: 10, v: 1 },
  { id: 'g_glove', part: 'glove', name: '缺口的护手', text: '每触发 5 次连击 → 倍率 +0.5', k: 'mult', per: 5, v: 0.5 },
  { id: 'g_boots', part: 'shoes', name: '磨破的鞋', text: '每回收 50 张 → 乘倍率 +0.01', k: 'xmult', per: 50, v: 0.01 },
  { id: 'g_helm', part: 'helm', name: '开裂的头盔', text: '每通过 1 层 → 点数 +1', k: 'pts', per: 1, v: 1 },
  { id: 'g_ring', part: 'ring', name: '空洞的戒指', text: '每命中 20 次弱点 → 弱点倍率 +0.05', k: 'weakMult', per: 20, v: 0.05 },
  { id: 'g_watch', part: 'neck', name: '旧怀表', text: '每获得 100 金 → 金币 +1%', k: 'gold', per: 100, v: 0.01 },
  { id: 'g_bag', part: 'cloth', name: '空的钱袋', text: '每花 100 金 → 点数 +2', k: 'pts', per: 100, v: 2 },
  { id: 'g_charm', part: 'neck', name: '血染护符', text: '每击杀 1 只 BOSS → 乘倍率 ×1.01', k: 'xmultMul', per: 1, v: 0.01 },
];
const KEY_CN = { pair: '对子', twoPair: '两对', trips: '三条', straight: '顺子', flush: '同花' };
const PART_CN = { weapon: '剑', glove: '护手', helm: '头冠', cloth: '长袍', pants: '护腿', shoes: '战靴', ring: '指环', neck: '项链' };
const TIER_NAME = { fine: '旧', rare: '精制', dark: '暗金', set: '套装' };
let seq = 0;
function rndPick(a, rng) { return a[Math.floor(rng() * a.length)]; }
export function makeEquip(partId, tierId, setId, rng = Math.random, growId = null) {
  const part = PARTS.find(p => p.id === partId);
  const tier = TIERS.find(t => t.id === tierId);
  const item = { id: 'q' + (++seq) + '_' + partId + '_' + tierId, part: partId, tier: tierId, price: tier.price, sell: tier.sell, g: {} };
  const k = tier.k;
  if (partId === 'weapon') { item.pts = Math.round(part.base * k); item.name = `${TIER_NAME[tierId]}${PART_CN[partId]}`; item.desc = `牌型点数 +${item.pts}`; }
  if (partId === 'glove') { item.mult = Math.round(part.base * k); item.name = `${TIER_NAME[tierId]}${PART_CN[partId]}`; item.desc = `牌型倍率 +${item.mult}`; }
  if (partId === 'helm') { item.typeMult = { [rndPick(['pair','twoPair','trips','straight','flush'], rng)]: Math.round(part.base * k) }; const kk = Object.keys(item.typeMult)[0]; item.name = `${TIER_NAME[tierId]}${PART_CN[partId]}`; item.desc = `${KEY_CN[kk] || kk} 倍率 +${item.typeMult[kk]}`; }
  if (partId === 'cloth') { item.xmult = 1 + part.base * k; item.name = `${TIER_NAME[tierId]}${PART_CN[partId]}`; item.desc = `最终乘倍率 ×${item.xmult.toFixed(2)}`; }
  if (partId === 'pants') { item.recycle = Math.round(part.base * k); item.name = `${TIER_NAME[tierId]}${PART_CN[partId]}`; item.desc = `每关起始回收 +${item.recycle} 层`; }
  if (partId === 'shoes') { item.hand = Math.round(part.base * k); item.name = `${TIER_NAME[tierId]}${PART_CN[partId]}`; item.desc = `起始手牌 +${item.hand}`; }
  if (partId === 'ring') { item.weakPts = Math.round(part.base * k); item.name = `${TIER_NAME[tierId]}${PART_CN[partId]}`; item.desc = `弱点牌点数 +${item.weakPts}`; }
  if (partId === 'neck') { item.gold = part.base * k; item.name = `${TIER_NAME[tierId]}${PART_CN[partId]}`; item.desc = `金币 +${Math.round(item.gold * 100)}%`; }
  if (tier.subs) {
    const sub = rndPick(SUBS, rng);
    item.sub = { k: sub.k, v: sub.k === 'shopOff' ? 1 : (sub.k === 'cond' || sub.k === 'recycle' || sub.k === 'weakPts' || sub.k === 'pts' ? Math.max(1, Math.round(sub.v * k)) : sub.v * k), label: sub.label };
    item.desc += ` · ${sub.label} ${sub.fmt(item.sub.v)}`;
  }
  if (setId) {
    const set = SETS.find(s => s.id === setId);
    item.set = setId;
    item.name = `${set.name}·${item.name}`;
    item.desc += ` · 套装(${set.name})`;
  }
  if (growId) {
    const gt = GROW.find(g => g.id === growId);
    item.grow = growId; item.name = gt.name;
    item.pts = 0; item.mult = 0; item.xmult = 1; item.gold = 0; item.recycle = 0; item.hand = 0; item.weakPts = 0; item.typeMult = {};
    item.desc = gt.text;
    item.price = 2; item.sell = 1;
  }
  return item;
}
export function rollEquip(st, n, rng = Math.random) {
  const out = [];
  const cyc = st.cycle || 1;
  const parts = PARTS.map(p => p.id);
  for (let i = parts.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); const t = parts[i]; parts[i] = parts[j]; parts[j] = t; }
  let pi = 0;
  for (let i = 0; i < n; i++) {
    if (rng() < 0.12) { const gt = rndPick(GROW, rng); out.push(makeEquip(gt.part, 'dark', null, rng, gt.id)); continue; }
    const r = rng();
    const tierId = cyc <= 2 ? (r < 0.60 ? 'fine' : r < 0.90 ? 'rare' : r < 0.99 ? 'dark' : 'set') : (r < 0.35 ? 'fine' : r < 0.70 ? 'rare' : r < 0.92 ? 'dark' : 'set');
    const part = parts[pi++ % parts.length];
    let setId = null;
    if (tierId === 'set') {
      const cands = SETS.filter(s => s.parts.includes(part));
      if (cands.length) setId = rndPick(cands, rng).id;
    }
    out.push(makeEquip(part, setId ? 'set' : tierId, setId, rng));
  }
  return out;
}
// 特殊装备（目前只在开发者「装备列表」里发放，供测试）
export const SPECIAL_EQUIPS = [
  { id: 'sp_allscore', name: '一方通行', part: 'neck', price: 3, sell: 2, allScore: true, desc: '每张打出的牌都会计分（回收倍率失效）' },
];

export function statsOf(items) {
  const r = { pts: 0, mult: 0, typeMult: {}, xmult: 1, gold: 0, recycle: 0, weakPts: 0, weakMult: 1, shopOff: 0, hand: 0, plays: 0, free: 0, freePlay: 0, extraPlay: 0, allScore: 0 };
  const seen = {};
  const setCount = {};
  for (const it of items || []) {
    if (!it || !it.part) continue;
    const decay = seen[it.part] ? 0.7 : 1;
    seen[it.part] = (seen[it.part] || 0) + 1;
    if (it.set) setCount[it.set] = (setCount[it.set] || 0) + 1;
    const add = (k, v) => { r[k] = (r[k] || 0) + v * decay; };
    if (it.pts) add('pts', it.pts);
    if (it.mult) add('mult', it.mult);
    if (it.xmult) r.xmult *= (1 + (it.xmult - 1) * decay);
    if (it.gold) add('gold', it.gold);
    if (it.recycle) add('recycle', it.recycle);
    if (it.weakPts) add('weakPts', it.weakPts);
    if (it.hand) add('hand', it.hand);
    for (const k in it.typeMult || {}) r.typeMult[k] = (r.typeMult[k] || 0) + it.typeMult[k] * decay;
    if (it.allScore) r.allScore = 1;
    if (it.sub) {
      const k = it.sub.k, v = it.sub.v;
      if (k === 'xmult') r.xmult *= (1 + v * decay);
      else if (k === 'shopOff') r.shopOff += v * decay;
      else if (k === 'cond') r.mult += v * decay;
      else if (k === 'weakMult') r.weakMult += v * decay;
      else if (k === 'gold') r.gold += v * decay;
      else if (k === 'recycle') r.recycle += v * decay;
      else if (k === 'weakPts') r.weakPts += v * decay;
      else if (k === 'pts') r.pts += v * decay;
    }
    if (it.grow) {
      const gt = GROW.find(g => g.id === it.grow);
      const n = (it.g && it.g[it.grow]) || 0;
      if (gt) {
        if (gt.k === 'pts') add('pts', n * gt.v);
        else if (gt.k === 'mult') add('mult', n * gt.v);
        else if (gt.k === 'xmult') r.xmult += n * gt.v * decay;
        else if (gt.k === 'weakMult') r.weakMult += n * gt.v * decay;
        else if (gt.k === 'gold') add('gold', n * gt.v);
        else if (gt.k === 'xmultMul') r.xmult *= Math.pow(1 + gt.v, n * decay);
      }
    }
  }
  for (const s of SETS) {
    const c = setCount[s.id] || 0;
    for (const b of s.bonuses) {
      if (c < b.n) continue;
      if (b.k === 'pts') r.pts += b.v;
      else if (b.k === 'mult') r.mult += b.v;
      else if (b.k === 'gold') r.gold += b.v;
      else if (b.k === 'weakPts') r.weakPts += b.v;
      else if (b.k === 'weakMult') r.weakMult += b.v;
      else if (b.k === 'recycle') r.recycle += b.v;
      else if (b.k === 'hand') r.hand += b.v;
      else if (b.k === 'plays') r.plays += b.v;
      else if (b.k === 'shopOff') r.shopOff += b.v;
      else if (b.k === 'freePlay') r.freePlay += b.v;
      else if (b.k === 'extraPlay') r.extraPlay += b.v;
      else if (b.k === 'typeMult') r.typeMult[b.type] = (r.typeMult[b.type] || 0) + b.v;
    }
  }
  r.weakMult = Math.max(1, r.weakMult);
  return r;
}
export function growText(it) {
  if (!it || !it.grow) return '';
  const gt = GROW.find(g => g.id === it.grow);
  if (!gt) return '';
  const n = (it.g && it.g[it.grow]) || 0;
  const cur = gt.k === 'pts' ? `+${+(n * gt.v).toFixed(2)} 点数`
    : gt.k === 'mult' ? `+${(n * gt.v).toFixed(1)} 倍率`
    : gt.k === 'xmult' ? `+${(n * gt.v).toFixed(2)} 乘倍率`
    : gt.k === 'weakMult' ? `+${(n * gt.v).toFixed(2)} 弱点倍率`
    : gt.k === 'gold' ? `+${Math.round(n * gt.v * 100)}% 金币`
    : `×${Math.pow(1 + gt.v, n).toFixed(2)} 乘倍率`;
  return `· 已累计 ${n} · 当前 ${cur}`;
}
export function itemDesc(it) { return it ? it.desc : ''; }
