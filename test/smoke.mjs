import assert from 'node:assert/strict';
import { CFG } from '../src/config.js';
import { makeDeck, makeCard, evaluateHand, scoreHand } from '../src/cards.js';
import {
  newRun, playSelected, refill, nextFloor, openTier, togglePick, confirmPick, beginBattle,
  selectMod, toggleCardPick, MODS, openShop, refreshShop, selectDeco,
  CHARMS, applyCharm, priceOf, refreshPriceOf, startFloor,
} from '../src/game.js';

// 牌组 54 张
const deck = makeDeck();
assert.equal(deck.length, 54);
assert.equal(new Set(deck.map(c => c.suit + c.rank)).size, 54);

// 牌型判定
assert.equal(evaluateHand([makeCard('fire', '5'), makeCard('water', '5')]).key, 'pair');
assert.equal(evaluateHand([makeCard('fire', '5'), makeCard('water', '5'), makeCard('wood', '5')]).key, 'trips');
assert.equal(evaluateHand([makeCard('fire', 'A'), makeCard('water', '2'), makeCard('wood', '3'), makeCard('light', '4'), makeCard('dark', '5')]).key, 'straight');
assert.equal(evaluateHand([makeCard('fire', '9'), makeCard('water', 'A'), makeCard('wood', '2'), makeCard('light', '3'), makeCard('dark', '4')]).key, 'high');

// 高牌：5 张只记最高 1 张，其余 4 张回收
const hi = scoreHand([
  makeCard('fire', '9'), makeCard('water', '7'), makeCard('wood', '5'),
  makeCard('light', '3'), makeCard('dark', '2'),
]);
assert.equal(hi.key, 'high');
assert.equal(hi.chips, 3 + 9);
assert.equal(hi.discarded, 4);
assert.equal(hi.total, Math.floor((3 + 9) * 1 * (1 + 0.1 * 4)));

// 对子记分
const pr = scoreHand([makeCard('fire', '5'), makeCard('water', '5'), makeCard('wood', '9')]);
assert.equal(pr.key, 'pair');
assert.equal(pr.scored.length, 2);
assert.equal(pr.chips, 6 + 10);

// 12 层循环推进
const st = newRun();
for (let f = 1; f <= CFG.CYCLE_LEN; f++) {
  assert.equal(st.floor, f);
  beginBattle(st);
  st.enemy.hp = 1; st.selected = [st.hand[0].uid];
  const g0 = st.gold;
  playSelected(st);
  assert.equal(st.phase, 'victory');
  const expectGain = (st.field && st.field.kind === 'miser') ? 0 : 5 + st.victory.rounds;
  assert.equal(st.gold - g0, expectGain);
  st.victory = null; nextFloor(st);
}
assert.equal(st.cycle, 2);
assert.equal(st.floor, 1);

// 金币 = 5 + 剩余回合
const st2 = newRun();
beginBattle(st2);
st2.enemy.hp = 1;
st2.selected = [st2.hand[0].uid];
const g0 = st2.gold;
playSelected(st2);
assert.equal(st2.gold - g0, 5 + st2.rounds);

// 无限牌库：牌库耗尽才洗弃牌堆
const st3 = newRun();
st3.hand = [];
st3.drawPile = [];
st3.discardPile = makeDeck().slice(0, 8);
refill(st3);
assert.equal(st3.hand.length, 8);
assert.equal(st3.drawPile.length, 0);

// 初始解锁 10 个基础牌型
assert.equal(st.unlocked.length, 10);
assert.ok(!st.unlocked.includes('flushHouse'));
assert.equal(st.types.high.level, 1);

// 牌型升级：只给已解锁的，玩家指定，进入时扣 3 金
st.gold = 100;
st.shop = [{ id: 'type', name: '牌型升级', n: 3, price: 3, pick: 1 }, { id: 'mod', name: '卡牌改造', n: 3, price: 3, pick: 1 }];
const typePrice = st.shop.find(c => c.id === 'type').price;
const ot = openTier(st, 'type');
assert.ok(ot.ok);
assert.equal(st.gold, 100 - typePrice);
assert.equal(st.shopPick.options.length, 3);
assert.ok(st.shopPick.options.every(o => st.unlocked.includes(o.key)));
const pickKey = st.shopPick.options[0].key;
const before = st.types[pickKey].level;
togglePick(st, 0);
assert.ok(confirmPick(st).ok);
assert.equal(st.types[pickKey].level, before + 1);
assert.equal(st.gold, 100 - typePrice);

// 卡牌改造：力量贴纸 +20，最多 2 张
st.gold = 100;
const modPrice = st.shop.find(c => c.id === 'mod').price;
const om = openTier(st, 'mod');
assert.ok(om.ok);
assert.equal(st.gold, 100 - modPrice);
const iStr = st.shopPick.options.findIndex(m => m.id === 'm_str');
if (iStr >= 0) selectMod(st, iStr);
else { st.shopPick.options[0] = MODS.find(m => m.id === 'm_str'); selectMod(st, 0); }
const uids = st.hand.slice(0, 2).map(c => c.uid);
uids.forEach(u => toggleCardPick(st, u));
assert.ok(confirmPick(st).ok);
assert.equal(st.hand[0].bonus, 20);
assert.equal(st.hand[1].bonus, 20);
assert.equal(st.gold, 100 - modPrice);

// 商店：随机 3 大类不重复；刷新 5 金起
openShop(st);
assert.ok(st.shop.length === 2 || st.shop.length === 3);
assert.equal(new Set(st.shop.map(c => c.id)).size, st.shop.length);
const gShop = st.gold;
refreshShop(st);
assert.equal(st.gold, gShop - 5);

// 装饰：黄金边框 +3 金，连击边框重新触发 1 次
const cGold = makeCard('fire', '9');
cGold.stickers.push('gold');
const dres = scoreHand([cGold], { hand: [cGold] });
assert.equal(dres.gold, 3);

const cCombo = makeCard('fire', '9');
cCombo.stickers.push('combo');
const cres = scoreHand([cCombo], { hand: [cCombo] });
assert.equal(cres.chips, 3 + 18);

// 装饰入口：扣 5 金，选 1 张牌加边框
st.gold = 100;
st.shop = [{ id: 'deco', name: '装饰', n: 2, price: 5, pick: 1 }];
assert.ok(openTier(st, 'deco').ok);
assert.equal(st.gold, 95);
const goldIdx = st.shopPick.options.findIndex(o => o.id === 'd_gold');
selectDeco(st, goldIdx >= 0 ? goldIdx : 0);
if (st.shopPick.stage === 'cards') {
  toggleCardPick(st, st.hand[0].uid);
  assert.ok(confirmPick(st).ok);
  assert.equal(st.gold, 95);
}

// 新一关的商店刷新价回到 5（startFloor 重置）
startFloor(st, (st.floor || 1) + 1);
assert.equal(st.shopRefresh, 0);

// 护身符：钱袋 +15
const stC = newRun();
const gC = stC.gold;
applyCharm(stC, CHARMS.find(c => c.id === 'wallet'));
assert.equal(stC.gold, gC + 15);

// 次元口袋：手牌 +1
applyCharm(stC, CHARMS.find(c => c.id === 'pocket'));
stC.hand = []; stC.drawPile = makeDeck(); stC.discardPile = [];
refill(stC);
assert.equal(stC.hand.length, CFG.HAND_SIZE + 1);

// 时间沙漏：回合 +1
applyCharm(stC, CHARMS.find(c => c.id === 'hourglass'));
startFloor(stC, 1);
assert.equal(stC.rounds, CFG.ROUNDS + 1);

// 锈蚀棺钉：敌人 -20%
applyCharm(stC, CHARMS.find(c => c.id === 'nail'));
startFloor(stC, 1);
assert.equal(stC.enemy.maxHp, Math.round(Math.round(120) * 0.8));

// 旧铜币：商品 -1；幸运马蹄：首次刷新免费
applyCharm(stC, CHARMS.find(c => c.id === 'oldcoin'));
assert.equal(priceOf(stC, 3), 2);
applyCharm(stC, CHARMS.find(c => c.id === 'horse'));
openShop(stC);
assert.equal(refreshPriceOf(stC), 0);
const gH = stC.gold;
refreshShop(stC);
assert.equal(stC.gold, gH);
assert.equal(refreshPriceOf(stC), 5);

console.log('smoke ok', {
  floors: CFG.CYCLE_LEN, boss: CFG.BOSS_FLOOR, rounds: CFG.ROUNDS, plays: CFG.PLAYS, hand: CFG.HAND_SIZE,
});
