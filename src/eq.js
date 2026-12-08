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
  // 新装备池：从设计表里随机抽，不带部位限制；已穿戴的同名装备不再出现
  const owned = new Set((st.equipped || []).filter(Boolean).map(e => e.name));
  const pool = SPECIAL_EQUIPS.filter(e => !owned.has(e.name));
  const picked = [];
  const bag = pool.slice();
  for (let i = 0; i < n && bag.length; i++) {
    const total = bag.reduce((a, e) => a + (e.w || 1), 0);
    let r = rng() * total;
    let k = bag.length - 1;
    for (let j = 0; j < bag.length; j++) { r -= (bag[j].w || 1); if (r <= 0) { k = j; break; } }
    const src = bag.splice(k, 1)[0];
    picked.push(Object.assign({}, src, { id: src.id + '_' + Math.floor(rng() * 1e6), defId: src.id, g: {} }));
  }
  return picked;
}
function oldRollEquip(st, n, rng = Math.random) {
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
  { id: 'sp_allscore', name: '一方通行', price: 3, sell: 2, allScore: true, desc: '每张打出的牌都会计分（回收倍率失效）' },
  // —— 计分明细类 ——
  { id: 'sp_fire3', name: '掘墓', price: 3, sell: 2, desc: '每计分1张火元素牌，获得倍率+3', mods: [{ card: { suit: 'fire' }, mult: 3 }] },
  { id: 'sp_fire30', name: '亡者的执念', price: 3, sell: 2, desc: '每计分1张火元素牌，获得伤害+30', mods: [{ card: { suit: 'fire' }, chips: 30 }] },
  { id: 'sp_water3', name: '龙血石', price: 3, sell: 2, desc: '每计分1张水元素牌，获得倍率+3', mods: [{ card: { suit: 'water' }, mult: 3 }] },
  { id: 'sp_waterx', name: '龙之泪', price: 3, sell: 2, desc: '每计分1张水元素牌，1/3 的概率倍率×2.0', mods: [{ card: { suit: 'water' }, prob: 1 / 3, xmult: 2 }] },
  { id: 'sp_light3', name: '祝福之羽', price: 3, sell: 2, desc: '每计分1张光元素牌，获得倍率+3', mods: [{ card: { suit: 'light' }, mult: 3 }] },
  { id: 'sp_lightgold', name: '光翼展开', price: 3, sell: 2, desc: '每计分1张光元素牌，1/2 概率金币+1', mods: [{ card: { suit: 'light' }, prob: 1 / 2, gold: 1 }] },
  { id: 'sp_dark3', name: '血琥珀', price: 3, sell: 2, desc: '每计分1张暗元素牌，获得倍率+3', mods: [{ card: { suit: 'dark' }, mult: 3 }] },
  { id: 'sp_dark6', name: '魔血玉', price: 3, sell: 2, desc: '每计分1张暗元素牌，获得倍率+6', mods: [{ card: { suit: 'dark' }, mult: 6 }] },
  { id: 'sp_atk3', name: '核磁齿轮', price: 3, sell: 2, desc: '每计分1张物攻牌，获得倍率+3', mods: [{ card: { suit: 'atk' }, mult: 3 }] },
  { id: 'sp_wood3', name: '原胚', price: 3, sell: 2, desc: '每计分1张木元素牌，获得倍率+3', mods: [{ card: { suit: 'wood' }, mult: 3 }] },
  { id: 'sp_woodx', name: '突变源', price: 3, sell: 2, desc: '每计分1张木元素牌，1/2 概率倍率×1.5', mods: [{ card: { suit: 'wood' }, prob: 1 / 2, xmult: 1.5 }] },
  { id: 'sp_rank2', scope: 'held', name: '愚者联盟', price: 3, sell: 2, desc: '每计分1张2，永久获得伤害+6（需持有）', mods: [{ rank2Grow: 6 }] },
  { id: 'sp_rank7', name: '头奖', price: 3, sell: 2, desc: '每计分1张7，获得伤害+27且倍率+7', mods: [{ card: { ranks: ['7'] }, chips: 27, mult: 7 }] },
  { id: 'sp_rank82', name: '同调', price: 3, sell: 2, desc: '每计分1张8或2，获得伤害+8且倍率+2', mods: [{ card: { ranks: ['8', '2'] }, chips: 8, mult: 2 }] },
  { id: 'sp_rankA', name: '十进制', price: 3, sell: 2, desc: '每计分1张A，获得伤害+15且倍率+3', mods: [{ card: { ranks: ['A'] }, chips: 15, mult: 3 }] },
  { id: 'sp_even', name: '双犄角', price: 3, sell: 2, desc: '每计分1张偶数牌，获得倍率+2', mods: [{ card: { parity: 'even' }, mult: 2 }] },
  { id: 'sp_odd', name: '神奇海螺', price: 3, sell: 2, desc: '每计分1张奇数牌，获得伤害+10', mods: [{ card: { parity: 'odd' }, chips: 10 }] },
  { id: 'sp_luckygold', name: '双份的快乐', price: 3, sell: 2, desc: '每计分1张幸运贴纸牌，金币+1', mods: [{ card: { sticker: 'lucky' }, gold: 1 }] },
  // —— 牌型条件 ——
  { id: 'sp_pairm', name: '双生', price: 3, sell: 2, desc: '牌型为对子，倍率+6', mods: [{ type: 'pair', mode: 'is', mult: 6 }] },
  { id: 'sp_pairc', name: '重锋', price: 3, sell: 2, desc: '牌型为对子，伤害+30', mods: [{ type: 'pair', mode: 'is', chips: 30 }] },
  { id: 'sp_twopairm', name: '二律背反', price: 3, sell: 2, desc: '牌型为两对，倍率+8', mods: [{ type: 'twoPair', mode: 'is', mult: 8 }] },
  { id: 'sp_twopairc', name: '对影成双', price: 3, sell: 2, desc: '牌型包含两对，伤害+40', mods: [{ type: 'twoPair', mode: 'contains', chips: 40 }] },
  { id: 'sp_tripsm', name: '三重奏', price: 3, sell: 2, desc: '牌型为三条，倍率+10', mods: [{ type: 'trips', mode: 'is', mult: 10 }] },
  { id: 'sp_tripsc', name: '三分球', price: 3, sell: 2, desc: '牌型包含三条，伤害+50', mods: [{ type: 'trips', mode: 'contains', chips: 50 }] },
  { id: 'sp_fhm', name: '连珠', price: 3, sell: 2, desc: '牌型为葫芦，倍率+12', mods: [{ type: 'fullHouse', mode: 'is', mult: 12 }] },
  { id: 'sp_fhc', name: '并蒂', price: 3, sell: 2, desc: '牌型包含葫芦，伤害+60', mods: [{ type: 'fullHouse', mode: 'contains', chips: 60 }] },
  { id: 'sp_straightm', name: '序列优化', price: 3, sell: 2, desc: '牌型为顺子，倍率+15', mods: [{ type: 'straight', mode: 'is', mult: 15 }] },
  { id: 'sp_straightc', name: '序列变异', price: 3, sell: 2, desc: '牌型包含顺子，伤害+80', mods: [{ type: 'straight', mode: 'contains', chips: 80 }] },
  { id: 'sp_flushc', name: '集结令', price: 3, sell: 2, desc: '牌型包含同花，伤害+100', mods: [{ type: 'flush', mode: 'contains', chips: 100 }] },
  { id: 'sp_small', name: '萃取', price: 3, sell: 2, desc: '若出牌少于等于3张，倍率+15', mods: [{ sizeMax: 3, mult: 15 }] },
  { id: 'sp_fourcards', scope: 'held', name: '四方晶', price: 3, sell: 2, desc: '每次出牌恰好 4 张，永久获得伤害+8（需持有）', mods: [{ sizeEq: 4, fourPlay: 8 }] },
  { id: 'sp_first', name: '巴鲁姆克', price: 3, sell: 2, desc: '每场战斗第一次出牌，倍率×2.0', mods: [{ firstPlay: true, xmult: 2 }] },
  { id: 'sp_last', name: '时代的终结', price: 3, sell: 2, desc: '每场战斗最后一次出牌，倍率×2.5', mods: [{ lastPlay: true, xmult: 2.5 }] },
  { id: 'sp_played', name: '智能学习', price: 3, sell: 2, desc: '若计分的牌型在本场战斗打出过，获得倍率×2.0', mods: [{ typePlayedBefore: true, xmult: 2 }] },
  { id: 'sp_darklight', name: '堕天', price: 3, sell: 2, desc: '若手牌中的牌都是暗元素或光元素，获得倍率×3.0', mods: [{ handAll: ['dark', 'light'], xmult: 3 }] },
  { id: 'sp_atkwater', name: '龙心反应炉', price: 3, sell: 2, desc: '若手牌中的牌都是物攻或水元素，获得倍率×3.0', mods: [{ handAll: ['atk', 'water'], xmult: 3 }] },
  { id: 'sp_stickers6', name: '结晶化', price: 3, sell: 2, desc: '若完整牌库中至少 6 张贴纸牌，获得倍率×3.0', mods: [{ deckStickers: 6, xmult: 3 }] },
  { id: 'sp_lastround', name: '断尾求生', price: 3, sell: 2, desc: '若剩余回合数为1，倍率+15', mods: [{ roundsEq: 1, mult: 15 }] },
  { id: 'sp_decay', name: '吃枣药丸', price: 3, sell: 2, desc: '伤害+80，每次出牌-5；重新获得会重置', mods: [{ decay: { base: 80, step: 5 } }] },
  { id: 'sp_grow', name: '生长', price: 3, sell: 2, desc: '每次出牌伤害+15，战斗结束时清空', mods: [{ perPlay: 15 }] },
  { id: 'sp_round40', name: '时间凝固', price: 3, sell: 2, desc: '每剩余1回合，伤害+40', mods: [{ perRound: 40 }] },
  { id: 'sp_random', name: '请神上身', price: 3, sell: 2, desc: '每次出牌在 0–18 中随机取数加至倍率', mods: [{ random: 18 }] },
  { id: 'sp_six', name: '666', price: 3, sell: 2, desc: '每持有1张6在手牌中，获得倍率+6', mods: [{ handRank: '6', mult: 6 }] },
  { id: 'sp_luckyx', scope: 'held', name: '好运来', price: 3, sell: 2, desc: '每触发1次幸运贴纸，永久获得倍率×0.2（需持有）', mods: [{ luckyGrow: 0.2 }] },
  { id: 'sp_four', name: '补天石', price: 3, sell: 2, desc: '出牌时若同时含火/光/暗/水元素，获得倍率×3.0', mods: [{ fourElements: true, xmult: 3 }] },
  { id: 'sp_deckcard', name: '大胃王', price: 3, sell: 2, desc: '当前牌库每有1张牌，获得伤害+1', mods: [{ perDraw: 1 }] },
  { id: 'sp_missing', name: '降本增效', price: 3, sell: 2, desc: '完整牌库每比54张少1张，获得倍率+2', mods: [{ perMissing: 2 }] },
  { id: 'sp_empty', name: '物尽其用', price: 3, sell: 2, desc: '每1个空的装备槽位，获得倍率×1.0', mods: [{ emptySlots: 1 }] },
  // —— 属性 / 售价 / 金币 / 商店计数类 ——
  { id: 'sp_flat3', name: '原石', price: 3, sell: 2, desc: '倍率+3', stat: { mult: 3 } },
  { id: 'sp_interest', name: '利滚利', price: 3, sell: 2, desc: '战斗结束后，每拥有5金币，获得1金币（上限 5 金币）', interest: 1 },
  { id: 'sp_decay15', name: '轰天炮', price: 4, sell: 2, desc: '倍率+15，每场战斗结束-3；重新获得会重置', decayMult: { start: 15, step: 3 } },
  { id: 'sp_plays1', name: '兴奋剂', price: 4, sell: 2, desc: '出牌次数+1', stat: { plays: 1 } },
  { id: 'sp_plays2', name: '岁月神偷', price: 4, sell: 2, desc: '出牌次数+2，手牌上限-1', stat: { plays: 2, hand: -1 } },
  { id: 'sp_plays3', name: '高利贷', price: 4, sell: 3, desc: '出牌次数+3，回合数-1', stat: { plays: 3, rounds: -1 } },
  { id: 'sp_endgold', name: '额外收入', price: 3, sell: 2, desc: '战斗结束时，金币+2', endGold: 2 },
  { id: 'sp_selfsell', name: '传家宝', price: 3, sell: 2, desc: '战斗结束时，本装备售价+2', endSelfSell: 2 },
  { id: 'sp_allsell', name: '加码', price: 3, sell: 2, desc: '战斗结束时，持有的每件装备售价+1', endAllSell: 1 },
  { id: 'sp_sellatk', scope: 'held', name: '纳米嵌合轮', price: 3, sell: 2, desc: '每计分1张物攻牌，1/2 概率本装备售价+1', sellOnAtk: { prob: 0.5, v: 1 } },
  { id: 'sp_gold5', name: '丰收', price: 3, sell: 2, desc: '每拥有5金币，获得倍率+3', mods: [{ goldPer: 5, mult: 3 }] },
  { id: 'sp_mincard', name: '点金', price: 3, sell: 2, desc: '将手牌中最小牌的点数翻倍，并添加至倍率', mods: [{ minCard: 2 }] },
  { id: 'sp_leftsell', name: '噶韭菜', price: 3, sell: 2, desc: '将左侧所有装备的总售价添加至倍率', mods: [{ leftSell: true }] },
  { id: 'sp_buy_charm', name: '先祖的传承', price: 4, sell: 3, desc: '每在商店购买1次护符，永久获得倍率×0.3', mods: [{ bought: 'charm', xmult: 0.3 }] },
  { id: 'sp_buy_mod', name: '改造工艺', price: 4, sell: 3, desc: '每在商店购买1次卡牌改造，永久获得伤害+15', mods: [{ bought: 'mod', chips: 15 }] },
  { id: 'sp_buy_type', name: '牌佬指南', price: 4, sell: 3, desc: '每在商店购买1次牌型升级，永久获得伤害+10', mods: [{ bought: 'type', chips: 10 }] },
  { id: 'sp_buy_card', name: '打点行装', price: 4, sell: 3, desc: '每在商店购买1次新卡牌，永久获得倍率+5', mods: [{ bought: 'card', mult: 5 }] },
  { id: 'sp_buy_equip', name: '宗师录', price: 4, sell: 3, desc: '每在商店购买1次装备，永久获得倍率×0.1', mods: [{ bought: 'equip', xmult: 0.1 }] },
  { id: 'sp_buy_deco', name: '精工', price: 4, sell: 3, desc: '每在商店购买1次装饰，永久获得倍率+5', mods: [{ bought: 'deco', mult: 5 }] },
  // —— 第三批：计数 / 随机占位 / 触发类 ——
  { id: 'sp_lvlchance', name: '机器学习', price: 4, sell: 3, desc: '计分前有 1/4 几率永久升级本次牌型 1 级', chanceLevel: 0.25 },
  { id: 'sp_firstup', name: '系统升级', price: 4, sell: 3, desc: '每场战斗首次计分时，永久升级该牌型 1 级', firstUp: 1 },
  { id: 'sp_tax', scope: 'held', name: '扣税条例', price: 3, sell: 2, desc: '每打出1张贴纸牌，移除贴纸并永久获得倍率×0.1（需持有）', taxSticker: 0.1, mods: [{ stickerGrow: 0.1 }] },
  { id: 'sp_straight8', name: '月盈缺', price: 3, sell: 2, desc: '每打出1次顺子，永久获得伤害+8', mods: [{ straightPlays: 8 }] },
  { id: 'sp_typeup', name: '牌佬之证', price: 3, sell: 2, desc: '每在商店购买1次牌型升级，永久获得倍率×0.2', mods: [{ bought: 'type', xmult: 0.2 }] },
  { id: 'sp_cardadd', name: '王之宝库', price: 3, sell: 2, desc: '当前完整牌库每比54张多1张，获得倍率×0.15', mods: [{ deckOver: 0.15 }] },
  { id: 'sp_steel', name: '法之意志', price: 3, sell: 2, desc: '每拥有1张法力贴纸牌，获得倍率×0.2', mods: [{ steelCards: 0.2 }] },
  { id: 'sp_book', name: '秘传书', price: 3, sell: 2, desc: '每拥有1张装备，获得倍率+3', mods: [{ equipCount: 3 }] },
  { id: 'sp_freefresh', name: '熟客优惠', price: 3, sell: 2, desc: '金币商店，每关可免费刷新1次', freeRefresh: true },
  { id: 'sp_destruct', name: '解构与重组', price: 4, sell: 3, desc: '每场战斗开始前摧毁右侧1件装备，售价×4加至本装备倍率', destructRebuild: 4 },
  { id: 'sp_breakeven', name: '偶数破坏者', price: 3, sell: 2, desc: '每计分1张偶数破碎贴纸牌，获得倍率×1.0', mods: [{ destroyEven: 1 }] },
  { id: 'sp_breakodd', name: '奇数毁灭者', price: 3, sell: 2, desc: '每计分1张奇数破碎贴纸牌，获得倍率×1.0', mods: [{ destroyOdd: 1 }] },
  { id: 'sp_breakbroken', scope: 'held', name: '回收利用', price: 3, sell: 2, desc: '每计分1张破碎贴纸牌，永久获得倍率×0.3（需持有）', mods: [{ brokenGrow: 0.3 }] },
  { id: 'sp_valgold', name: '绘梦颜料', price: 3, sell: 2, desc: '每打出1张指定花色的牌，1/2 概率金币+1（每场重选花色）', mods: [{ valGold: { prob: 0.5, v: 1 } }] },
  { id: 'sp_valtype', name: '水银骰子', price: 3, sell: 2, desc: '每计分1次指定牌型，金币+1（每场重选牌型）', mods: [{ valTypeGold: 1 }] },
  { id: 'sp_valrank', name: '灌铅骰子', price: 3, sell: 2, desc: '每计分1张指定点数的牌，1/3 概率金币+1（每场重选点数）', mods: [{ valRankGold: { prob: 1 / 3, v: 1 } }] },
  { id: 'sp_valsuitx', name: '天选', price: 3, sell: 2, desc: '每计分1张指定花色的牌，获得倍率×1.5（每场重选花色）', mods: [{ valSuitX: 1.5 }] },
  // —— 第四批：特殊计数 / 场地压制 ——
  { id: 'sp_diode', name: '二极管', price: 3, sell: 2, desc: '每计分1张A或9，获得倍率×2.0', mods: [{ card: { ranks: ['A', '9'] }, xmult: 2 }] },
  { id: 'sp_birth', scope: 'battle', name: '诞生', price: 4, sell: 3, desc: '每场战斗计分 20 张牌后，获得倍率×5.0', mods: [{ scoredCount: 20, xmult: 5 }] },
  { id: 'sp_noskill', name: '网线终结者', price: 4, sell: 3, desc: '所有敌人失去技能效果（场地效果失效）', noField: true },
  { id: 'sp_whale', scope: 'held', name: '氪金的力量', price: 4, sell: 3, desc: '每在商店购买1次任意商品，永久获得倍率×0.1（需持有）', mods: [{ boughtAny: 0.1 }] },
  // —— 新增装备（设计表 2026-12） ——
  { id: 'sp_lovebirds', name: '比翼连理', price: 3, sell: 3, desc: '牌型包含对子，获得倍率×1.5', mods: [{ type: 'pair', mode: 'contains', xmult: 1.5 }] },
  { id: 'sp_triangle', name: '三角战略', price: 3, sell: 3, desc: '牌型包含三条，获得倍率 ×2.0', mods: [{ type: 'trips', mode: 'contains', xmult: 2 }] },
  { id: 'sp_bloom', name: '盛放', price: 3, sell: 3, desc: '牌型包含同花，获得倍率 ×3.0', mods: [{ type: 'flush', mode: 'contains', xmult: 3 }] },
  { id: 'sp_harmony', name: '谐乐颂', price: 3, sell: 3, desc: '牌型包含四条，获得倍率 ×3.0', mods: [{ type: 'quads', mode: 'contains', xmult: 3 }] },
  { id: 'sp_dragonline', name: '一条龙', price: 3, sell: 3, desc: '牌型包含顺子，获得倍率×2.5', mods: [{ type: 'straight', mode: 'contains', xmult: 2.5 }] },
  { id: 'sp_kingorder', name: '王者号令', price: 2, sell: 2, desc: '手牌中每持有1张A，获得倍率×1.5', mods: [{ handRankX: 'A', per: 1.5 }] },
  { id: 'sp_chargering', scope: 'held', name: '蓄能环', price: 2, sell: 2, desc: '每刷新1次商店，永久获得倍率+3（需持有）', mods: [{ refreshGrow: 3 }] },
  { id: 'sp_usd', name: '美金', price: 2, sell: 2, desc: '倍率+10', mods: [{ mult: 10 }] },
  { id: 'sp_moneypower', name: '金钱的力量', price: 2, sell: 2, desc: '每拥有1金币，获得伤害+3', mods: [{ goldPts: 3 }] },
  { id: 'sp_purpleveil', name: '紫气东来', price: 2, sell: 2, desc: '每拥有1张紫色及以上装备，获得倍率×0.5', mods: [{ purpleX: 0.5 }] },
];

// 装备品质与价格：蓝 1 金、紫 2 金、金 3 金；出售价 = 价格-1（最低 1）
const EQUIP_TIER = {
  sp_lovebirds:'gold', sp_triangle:'gold', sp_bloom:'gold', sp_harmony:'gold', sp_dragonline:'gold',
  sp_kingorder:'purple', sp_chargering:'purple', sp_usd:'purple', sp_moneypower:'purple', sp_purpleveil:'purple',
  // 金
  sp_stickers6:'gold', sp_plays2:'gold', sp_firstup:'gold', sp_breakeven:'gold', sp_breakodd:'gold', sp_valsuitx:'gold', sp_diode:'gold', sp_birth:'gold', sp_noskill:'gold', sp_whale:'gold',
  // 紫
  sp_waterx:'purple', sp_dark6:'purple', sp_woodx:'purple', sp_flushc:'purple', sp_first:'purple', sp_last:'purple', sp_played:'purple', sp_darklight:'purple', sp_atkwater:'purple', sp_decay:'purple', sp_round40:'purple', sp_luckyx:'purple', sp_four:'purple', sp_empty:'purple', sp_plays3:'purple', sp_gold5:'purple', sp_buy_charm:'purple', sp_buy_equip:'purple', sp_lvlchance:'purple', sp_tax:'purple', sp_typeup:'purple', sp_cardadd:'purple', sp_steel:'purple', sp_book:'purple', sp_destruct:'purple', sp_breakbroken:'purple', sp_valgold:'purple', sp_valtype:'purple', sp_valrank:'purple',
  // 蓝
  sp_allscore:'blue', sp_fire3:'blue', sp_fire30:'blue', sp_water3:'blue', sp_light3:'blue', sp_lightgold:'blue', sp_dark3:'blue', sp_atk3:'blue', sp_wood3:'blue', sp_rank2:'blue', sp_rank7:'blue', sp_rank82:'blue', sp_rankA:'blue', sp_even:'blue', sp_odd:'blue', sp_luckygold:'blue', sp_pairm:'blue', sp_pairc:'blue', sp_twopairm:'blue', sp_twopairc:'blue', sp_tripsm:'blue', sp_tripsc:'blue', sp_fhm:'blue', sp_fhc:'blue', sp_straightm:'blue', sp_straightc:'blue', sp_small:'blue', sp_fourcards:'blue', sp_lastround:'blue', sp_grow:'blue', sp_random:'blue', sp_six:'blue', sp_deckcard:'blue', sp_missing:'blue', sp_interest:'blue', sp_flat3:'blue', sp_decay15:'blue', sp_plays1:'blue', sp_endgold:'blue', sp_selfsell:'blue', sp_allsell:'blue', sp_sellatk:'blue', sp_mincard:'blue', sp_leftsell:'blue', sp_buy_mod:'blue', sp_buy_type:'blue', sp_buy_card:'blue', sp_buy_deco:'blue', sp_straight8:'blue', sp_freefresh:'blue',
};
const TIER_PRICE = { blue: 1, purple: 2, gold: 3 };
// 售价覆盖（按设计表；未列出的跟随品质价）
const SELL_OVERRIDE = { sp_allscore:3, sp_rank7:2, sp_rankA:2, sp_twopairm:2, sp_twopairc:2, sp_tripsm:2, sp_tripsc:2, sp_fhm:2, sp_fhc:2, sp_straightm:2, sp_straightc:2, sp_flushc:3, sp_small:2, sp_last:3, sp_played:3, sp_darklight:3, sp_atkwater:3, sp_grow:2, sp_random:2, sp_six:2, sp_four:3, sp_deckcard:2, sp_missing:2, sp_empty:3, sp_decay15:2, sp_plays1:3, sp_plays3:3, sp_mincard:2, sp_valgold:1, sp_valtype:1, sp_valrank:1 };
// 装备出现权重（默认 1，可单独调）
const EQUIP_W = {};
export const TIER_BOX = { blue: 2, purple: 6, gold: 3 }; // assets/ui/box_quality_N.png
for (const e of SPECIAL_EQUIPS) {
  e.tier = EQUIP_TIER[e.id] || 'purple';
  e.price = TIER_PRICE[e.tier];
  e.sell = e.price;
  e.w = EQUIP_W[e.id] != null ? EQUIP_W[e.id] : (e.tier === 'blue' ? 3 : e.tier === 'purple' ? 2 : 1);
}

export function statsOf(items) {
  const r = { pts: 0, mult: 0, typeMult: {}, xmult: 1, gold: 0, recycle: 0, weakPts: 0, weakMult: 1, shopOff: 0, hand: 0, plays: 0, rounds: 0, free: 0, freePlay: 0, extraPlay: 0, allScore: 0 };
  const seen = {};
  const setCount = {};
  for (const it of items || []) {
    if (!it) continue;
    const pkey = it.part || it.id || 'x';
    const decay = seen[pkey] ? 0.7 : 1;
    seen[pkey] = (seen[pkey] || 0) + 1;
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
    if (it.g && it.g.bonusMult) r.mult += it.g.bonusMult;
    if (it.extra) {
      if (it.extra.pts) add('pts', it.extra.pts);
      if (it.extra.mult) add('mult', it.extra.mult);
      if (it.extra.xmult) r.xmult *= (1 + (it.extra.xmult - 1) * decay);
    }
    if (it.stat) { for (const k in it.stat) r[k] = (r[k] || 0) + it.stat[k] * decay; }
    if (it.decayMult) {
      const n = (it.g && it.g.battles) || 0;
      r.mult += Math.max(0, it.decayMult.start - it.decayMult.step * n);
    }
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
