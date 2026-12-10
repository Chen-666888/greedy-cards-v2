import { fmtNum } from './num.js?v=596';
import { CFG, SUITS } from './config.js?v=596';
import { MODS, DECOS, CHARMS, equipStats, swapEquip, newRun, startFloor, reviveFloor, heldNowOf, toggleSelect, playSelected, beginBattle, openShop, openTier, sellEquip, togglePick, toggleCardPick, selectMod, selectDeco, confirmPick, nextFloor, refreshShop, sortHand, resetTable, refill, swapCards, eqScoreSetup, buildField, refreshFieldState, FIELD_NAMES, maxSlots, applyEquipDeco, snapshotHeld, blankRelic, priceOf, refreshPriceOf, shopRefreshCost, CATS, growText, applyMod, applyDeco } from './game.js?v=596';
import { HAND_TYPES, evaluateHand, scoreHand, makeCard } from './cards.js?v=596';
import { PARTS, TIERS, SETS, GROW, makeEquip, SPECIAL_EQUIPS, TIER_BOX } from './eq.js?v=596';
const HT_NAME = Object.fromEntries(HAND_TYPES.map(h => [h.key, h.name]));

const SUIT = Object.fromEntries(SUITS.map(s => [s.id, s]));
const $ = sel => document.querySelector(sel);
const SAVE_KEY = 'ktp2_save', VISIT_KEY = 'ktp2_visited';
const TOOLBAR_HTML = document.querySelector('.toolbar').innerHTML;
let saveBroken = false;
function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const o = JSON.parse(raw);
    if (!o || !o.deck || !o.hand) throw new Error('bad save');
    if (o.phase === 'battle' && o.field) o.fieldLive = true;
    return o;
  } catch (e) { saveBroken = true; clearSave(); return null; }
}
let gameStarted = false;
function saveNow() { try { if (gameStarted && st && st.phase !== 'start' && st.phase !== 'dead') localStorage.setItem(SAVE_KEY, JSON.stringify(st)); } catch (e) {} }
function clearSave() { try { localStorage.removeItem(SAVE_KEY); } catch (e) {} }
function fmtTime(ms) { const s = Math.max(0, Math.floor((Date.now() - ms) / 1000)); return `${Math.floor(s / 60)}分${s % 60}秒`; }
function showCardDetail(c) {
  const name = (SUIT[c.suit] && SUIT[c.suit].cn) || c.suit;
  const rows = [];

  if (c.bonus) rows.push(['贴纸 · 力量', `攻击点数 +${c.bonus}`]);
  if (c.mult) rows.push(['贴纸 · 倍率', `倍率 +${c.mult}`]);
  if (c.ench) rows.push(['附魔', { atk: '攻击 +50', int: '倍率 +8', mp: '倍率 ×1.5' }[c.ench]]);
  if (c.enchBonus) rows.push(['附魔 · 攻击', `攻击点数 +${c.enchBonus}`]);
  if (c.enchMult) rows.push(['附魔 · 倍率', `倍率 +${c.enchMult}`]);
  const md = Object.fromEntries(MODS.map(m => [m.id, m]));
  const dd = Object.fromEntries(DECOS.map(d => [d.id, d]));
  const map = { broken: 'm_broken', steel: 'm_steel', charge: 'm_charge', lucky: 'm_lucky', gold: 'd_gold', combo: 'd_combo', prism: 'd_prism', upgrade: 'd_upgrade' };
  for (const s0 of c.stickers || []) {
    const src = md[map[s0]] || dd[map[s0]];
    rows.push([`贴纸 · ${src ? src.name : s0}`, src ? src.desc : '']);
  }
  if (!(c.stickers || []).length && !c.bonus && !c.mult) rows.push(['贴纸', '无']);
  const html = `<div class="cdetail"><div class="box"><h3>${c.rank} · ${name}</h3>${rows.map(r => `<div class="row"><span>${r[0]}</span><span>${r[1]}</span></div>`).join('')}<div class="row"><span>关闭</span><span>点任意处</span></div></div></div>`;
  const el = document.createElement('div'); el.innerHTML = html; document.body.appendChild(el.firstChild);
  document.querySelector('.cdetail').addEventListener('click', () => { const n = document.querySelector('.cdetail'); if (n) n.remove(); });
}
function showStart(save) {
  const box = document.getElementById('startBox');
  const rs = save && save.runStats ? save.runStats : { maxHit: 0, kills: 0 };
  box.innerHTML = `<img class="slogo" src="assets/ui/logo.webp" alt="Greedy Cave"><h2>贪婪洞窟 · 坑特牌</h2>
    ${saveBroken ? '<div class="sintro warn">回忆意外中断，挑战进度将重置…</div>' : ''}
    <div class="squote">“…坑特牌之中，铭刻着历代冒险者前辈们的力量，蕴含着无限的可能性，一击葬送敌人亦不在话下！”</div>
    <div class="sattr">—《坑特集设定集》</div>
    <div class="sbest" id="sBest"></div>
    <div class="sranks">
      <div class="srankbox"><div class="srankt">普通榜</div><div class="srank" id="sRankNormal">加载中…</div></div>
      <div class="srankbox"><div class="srankt">无尽榜</div><div class="srank" id="sRankEndless">加载中…</div></div>
    </div>
    <div class="sbtns">${save
      ? '<button id="startRestart">重新开始</button><button id="startCont">继续游戏</button>'
      : `<button id="startNormal">普通模式</button><button id="startEndless" class="${localStorage.getItem('ktp2_endless') === '1' ? '' : 'locked'}">无尽模式</button><button id="metaBtn" class="big">成就 / 场外养成</button>`}</div>`;
  document.getElementById('start').classList.add('on');
  loadStartRank();
}
function playerBest() {
  try { return JSON.parse(localStorage.getItem('ktp2_best') || 'null') || { hit: 0, floor: 0 }; } catch (e) { return { hit: 0, floor: 0 }; }
}
function saveBest(hit, floor) {
  const b = playerBest();
  const nb = { hit: Math.max(b.hit || 0, hit || 0), floor: Math.max(b.floor || 0, floor || 0) };
  try { localStorage.setItem('ktp2_best', JSON.stringify(nb)); } catch (e) {}
}
function loadStartRank() {
  const best = playerBest();
  const be = document.getElementById('sBest');
  if (be) be.innerHTML = best.hit || best.floor ? `我的最高记录：${fmtNum(best.hit)} 伤害 · 第 ${best.floor} 层` : '';
  const fill = (el, d) => {
    if (!el) return;
    if (!d || !d.ok) { el.textContent = '暂不可用'; return; }
    if (!d.items.length) { el.textContent = '还没有人上榜'; return; }
    el.innerHTML = d.items.slice(0, 10).map((it, i) => `<div class="srrow"><span>${i + 1}</span><b>${escapeHtml(it.name)}</b><em>${fmtNum(it.hit)}</em></div>`).join('');
  };
  fetch('/api/score?board=hit&mode=normal').then(r => r.json()).then(d => fill(document.getElementById('sRankNormal'), d)).catch(() => fill(document.getElementById('sRankNormal'), null));
  fetch('/api/score?board=hit&mode=endless').then(r => r.json()).then(d => fill(document.getElementById('sRankEndless'), d)).catch(() => fill(document.getElementById('sRankEndless'), null));
}

let st = newRun();
{ const q0 = new URLSearchParams(location.search);
  if (q0.get('fresh')) { localStorage.clear(); st = newRun(); saveNow(); localStorage.setItem(VISIT_KEY, '1'); }
  if (st.enemy && st.enemy.maxHp > 0 && st.enemy.hp > st.enemy.maxHp) st.enemy.hp = st.enemy.maxHp;
  for (const it of st.equipped || []) if (it && it.scope === 'held' && (!it.g || !it.g.snap)) snapshotHeld(st, it);
  if (q0.get('sel')) st.selected = st.hand.slice(0, Number(q0.get('sel'))).map(c => c.uid);
  if (q0.get('gear')) st.equipped = ['e_sword','e_short','e_pig'];
  if (q0.get('modcard')) { const c = st.deck.find(x => x.suit === 'fire' && x.rank === '8'); if (c) { c.bonus = 20; c.stickers.push('str'); } }
  if (q0.get('bag')) setTimeout(() => openBag(), 0);
  if (q0.get('shop')) { st.gold = Math.max(st.gold, 99); openShop(st);
    if (q0.get('deco')) { if (!st.shop.some(x => x.id === 'deco')) st.shop[0] = { id: 'deco', name: '装饰', n: 2, pick: 1, price: 5 }; openTier(st, 'deco'); if (st.shopPick) { const k = st.shopPick.options.findIndex(o => o.target === 'card'); st.shopPick.chosen = [k < 0 ? 0 : k]; } }
  }
  if (q0.get('hint')) { const b = bestSelection(); if (b) st.selected = b; }
}
const HS = new URLSearchParams(location.search).get('hs') || 'tile';

const STICK_MARK = { str: '力', mult: '倍', broken: '破', steel: '钢', charge: '蓄', lucky: '幸', prism: '棱' };
function cardMarks(c) {
  const m = [];
  if (c.bonus) m.push('+' + c.bonus);
  if (c.mult) m.push('+' + c.mult + '倍');
  for (const st0 of c.stickers || []) if (['broken','steel','charge','lucky'].includes(st0)) m.push(STICK_MARK[st0]);
  if (c.deco) m.push('装');
  return m.join(' ');
}
function markIcons(c) {
  const out = [];
  if (c.bonus) out.push('atk_n');
  if (c.mult) out.push('int_n');
  const ICONM = { broken: 'mp_n', steel: 'def_n', charge: 'life_n', lucky: 'luck' };
  for (const s0 of c.stickers || []) if (ICONM[s0]) out.push(ICONM[s0]);
  return out;
}
function cardHtml(c, sel, attr, force, off) {
  const s = SUIT[c.suit];
  const hidden = !force && isHiddenCard(c);
  const a = attr === 'card' ? `data-card="${c.uid}"` : attr === 'decard' ? `data-decard="${c.uid}"` : attr === 'bagcard' ? `data-bagcard="${c.uid}"` : `data-uid="${c.uid}"`;
  const fk=(c.stickers||[]).includes('upgrade')?'up':((c.stickers||[]).includes('gold')?'04':((c.stickers||[]).includes('combo')?'05':'01'));
  const plate=`assets/cards/plate_${fk}_${c.ench||'none'}_${c.suit}.png`;
  const st0=(c.stickers||[]).includes('gold')?'f4':((c.stickers||[]).includes('combo')?'f5':'');
  const banned = !hidden && isBannedCard(c);
  if (hidden) return `<button class="card s-${c.suit} ${st0} plate meme ${sel ? 'on' : ''} ${off ? 'off' : ''}" ${a} style="background-image:url(assets/ui/cardback_02.png)"></button>`;
  return `<button class="card s-${c.suit} ${st0} plate ${banned ? 'void' : ''} ${sel ? 'on' : ''} ${off ? 'off' : ''}" ${a} style="background-image:url(${plate})">
    <b>${c.rank}</b>
    ${(() => { const ic = markIcons(c), tx = ''; if (!ic.length) return ''; const show = ic.slice(0, 2), more = ic.length - show.length; return `<u class="mk">${show.map(k => `<img src="assets/ui/stick_${k}.png">`).join('')}${more > 0 ? `<i>+${more}</i>` : ''}</u>`; })()}
  </button>`;
}

function shopHtml() {
  const p = st.shopPick;
  let title = '', tiles = '', desc = '';
  if (!p) {
    const sel = Math.min(st.shopSel || 0, st.shop.length - 1);
    const o = st.shop[sel];
    const used = st.shopUsed || [];
    title = '商店';
    const ICON = { charm: '✦', deco: '❖', type: '♦', mod: '✎', card: '▣', equip: '⚔' };
    const SHOP_BOOKMARK = {};
    const SHOP_SINGLE = { card: 'card_new', equip: 'equip_new', type: 'type_new', deco: 'deco_new', charm: 'charm_new', mod: 'mod_new' };
    tiles = `<div class="shelf">${st.shop.map((c, i) => `
      <button class="good ${i === sel ? 'sel' : ''} ${used.includes(i) ? 'used' : ''}" data-cat="${i}" ${used.includes(i) ? 'disabled' : ''}>
        ${c.id === 'relic' ? `<img class="gbookmark" src="assets/ui/relic_bubble.png" alt="遗物">` : SHOP_SINGLE[c.id] ? `<span class="tileiconwrap"><img class="gbookmark" src="assets/ui/shop/${SHOP_SINGLE[c.id]}.png" alt="${c.name}">${c.id === 'card' ? '<img class="newbadge" src="assets/ui/newbadge.png" alt="新">' : ''}</span>` : SHOP_BOOKMARK[c.id] ? `<img class="gbookmark" src="assets/ui/shop/${SHOP_BOOKMARK[c.id]}_${i === sel ? '2' : '0'}.png" alt="${c.name}">` : `<i class="gicon">${ICON[c.id] || '★'}</i><b class="gname">${c.name}</b>`}
        <em class="gtier">${c.n} 选 ${(() => {
          const meta = CATS[c.id];
          const t = meta && ((c.tierIdx != null && meta.tiers[c.tierIdx]) || meta.tiers.find(tt => tt.n === c.n && tt.price === c.price));
          return (t && (t.pick || 1)) || c.pick || 1;
        })()}</em>
        <u class="gprice">${used.includes(i) ? '已购买' : priceOf(st, c.price) + ' 金'}</u>
      </button>`).join('')}</div>`;
    desc = `<div class="own">你拥有金币 <b>${st.gold}</b></div>
      <h4>${o.name}</h4><p>从 ${o.n} 个里选 ${o.pick} 个</p>
      <div class="hint">进入即扣 ${priceOf(st, o.price)} 金，选不选都不退</div>`;
  } else if (p.stage === 'charm') {
    const idx = p.chosen.length ? p.chosen[0] : 0;
    const sel = p.options[idx];
    title = `护符（${p.options.length} 选 1）`;
    tiles = p.options.map((m, i) => `<button class="tile ${i === idx ? 'sel' : ''}" data-charm="${i}">
        <i class="tname">${m.name}</i><em>${m.unique ? '唯一' : '可重复'}</em></button>`).join('');
    desc = `<h4>${sel.name}</h4><p>${sel.desc}</p><div class="hint">已付入场费，选中后确认</div>`;
  } else if (p.stage === 'mod' || p.stage === 'deco') {
    title = `${p.stage === 'mod' ? '改造' : '装饰'}（${p.options.length} 选 1）`;
    const idx = p.sel || 0;
    const sel = p.options[idx];
    const need = sel.max || 1;
    const attr = p.stage === 'mod' ? 'data-mod' : 'data-deco';
    const MOD_ICON = {
      m_plus: 'assets/ui/mod_plus.png', m_del: 'assets/ui/mod_del.png', m_copy: 'assets/ui/mod_copy.png',
      m_fire: 'assets/cards/plate_01_none_fire.png', m_water: 'assets/cards/plate_01_none_water.png',
      m_wood: 'assets/cards/plate_01_none_wood.png', m_light: 'assets/cards/plate_01_none_light.png',
      m_dark: 'assets/cards/plate_01_none_dark.png', m_atk: 'assets/cards/plate_01_none_atk.png',
      m_str: 'assets/ui/stick_atk_n.png', m_mult: 'assets/ui/stick_int_n.png', m_broken: 'assets/ui/stick_mp_n.png',
      m_steel: 'assets/ui/stick_def_n.png', m_charge: 'assets/ui/stick_life_n.png', m_lucky: 'assets/ui/stick_luck.png',
    };
    tiles = p.options.map((m, i) => {
      const fr = DECO_IMG[m.id] ? `<img class="decoframe" src="${DECO_IMG[m.id]}" alt="">` : '';
      const mi = p.stage === 'mod' && MOD_ICON[m.id] ? `<img class="modicon" src="${MOD_ICON[m.id]}" alt="">` : '';
      const hint = m.target === 'equip' ? '装备附魔' : (m.max ? '最多 ' + m.max + ' 张' : '选定 1 张');
      return `<button class="tile ${i === idx ? 'sel' : ''}" ${attr}="${i}">
        ${mi}${fr}<i class="tname">${m.name}</i><em>${hint}</em></button>`;
    }).join('');
    desc = `<h4>${sel.name}</h4><p>${sel.desc}</p><div class="hint">${sel.target === 'equip' ? '点上方装备栏选 1 件装备，再点确认' : `点下方手牌选 1–${need} 张，再点确认`} · 已选 ${p.chosen.length}${sel.target === 'equip' ? ' 件' : ' 张'}</div>`;
  } else if (p.stage === 'equipItem') {
    const idx = p.chosen.length ? p.chosen[0] : 0;
    const sel = p.options[idx];
    title = `装备（${p.options.length} 选 ${p.need || 1}）`;
    tiles = p.options.map((m, i) => `<button class="tile ${p.chosen.includes(i) ? 'sel' : ''}" data-eqopt="${i}">
        <i class="tname">${m.name}</i></button>`).join('');
    desc = `<h4>${sel.name}</h4><p>${sel.desc}</p><div class="hint">已选 ${p.chosen.length}/${p.need || 1} · 装备栏 ${(st.equipped || []).filter(Boolean).length}/5 · 再点一次取消</div>`;
  } else if (p.stage === 'choice') {
    const need = p.need || 1;
    const sel = p.chosen.length ? p.options[p.chosen[0]] : p.options[0];
    title = `${p.id === 'type' ? '牌型升级' : '新卡牌'}（${p.options.length} 选 ${need}）`;
    tiles = p.options.map((o, i) => {
      if (p.id === 'type') {
        return `<button class="tile ${p.chosen.includes(i) ? 'sel' : ''}" data-opt="${i}">
          <i class="tname">${o.name} Lv.${o.level}</i><em>升级到 Lv.${o.level + 1}</em></button>`;
      }
      const cn = SUIT[o.suit].cn;
      const enhText = (o.enhs || []).length ? (o.enhs || []).map(e => e.name).join(' + ') : '普通卡';
      const enhs = o.enhs || [];
      const frame = enhs.some(e => e.id === 'd_gold') ? '04' : enhs.some(e => e.id === 'd_combo') ? '05' : enhs.some(e => e.id === 'd_upgrade') ? 'up' : '01';
      const ench = enhs.some(e => e.id === 'd_atk') ? 'atk' : enhs.some(e => e.id === 'd_mult') ? 'int' : enhs.some(e => e.id === 'd_prism') ? 'mp' : 'none';
      const plate = `assets/cards/plate_${frame}_${ench}_${o.suit}.png`;
      return `<button class="tile ${p.chosen.includes(i) ? 'sel' : ''}" data-opt="${i}">
        <span class="cardthumb" style="background-image:url(${plate})"><b>${o.rank}</b></span><em>${enhText}</em></button>`;
    }).join('');
    desc = (p.id === 'type'
      ? `<h4>${sel.name}</h4><p>Lv.${sel.level} → Lv.${sel.level + 1}</p>`
      : `<h4>${sel.rank} · ${SUIT[sel.suit].cn}</h4><p>${(sel.enhs || []).length ? '强化：' + sel.enhs.map(e => e.name).join(' + ') : '普通卡，加入牌库'}</p>`)
      + `<div class="hint">已选 ${p.chosen.length}/${need} · 点其他项可继续选，再点一次取消</div>`;
  } else if (p.stage === 'cards') {
    const m = p.mod || p.deco;
    const max = m.max || 1;
    title = `${m.name}（选 ${p.chosen.length}/${max}）`;
    tiles = `<div class="pickhand" style="display:none">${st.hand.map(c => {
      const on = p.chosen.includes(c.uid);
      return `<div class="pkcell">${cardHtml(c, on, 'card')}<em class="pk ${on ? 'on' : ''}">${on ? '已选' : '待选'}</em></div>`;
    }).join('')}</div>`;
    const tip = (p.mod && p.mod.id === 'm_copy') ? '先点左牌，再点右牌；可用交换调整方向' : '点击卡牌选择；再点一次取消';
    desc = `<h4>${m.name}</h4><p>${m.desc}</p><div class="hint">${tip}</div>`;
    if (p.mod && p.mod.id === 'm_copy') {
      const nm = uid => { const c = st.hand.find(x => x.uid === uid); return c ? `${c.rank}·${SUIT[c.suit].cn}` : '—'; };
      desc += `<div class="copyln">左 ${nm(p.chosen[0])} → 右 ${nm(p.chosen[1])}</div><button id="swapPick" class="mini" ${p.chosen.length === 2 ? '' : 'disabled'}>交换左右</button>`;
    }
  } else {
    title = `${p.deco.name}（选择装备）`;
    const fr2 = DECO_IMG[p.deco.id] ? `<img class="decoframe" src="${DECO_IMG[p.deco.id]}" alt="">` : '';
    tiles = `<div class="tile on deco-single">${fr2}<i class="tname">${p.deco.name}</i><em>点上方装备栏选目标</em></div>`;
    const has = (st.equipped || []).some(Boolean);
    desc = `<h4>${p.deco.name}</h4><p>${p.deco.desc}</p><div class="hint">${has ? '点上方装备栏选择一件装备，再点确认' : '没有可改造的装备'}</div>`;
  }
  const shopSlots = maxSlots(st);
  const eq = Array.from({ length: shopSlots }, (_, i) => {
    const it = (st.equipped || [])[i];
    if (!it) return `<button class="eslot5 emptybox" style="background-image:url(assets/ui/box_quality_1.png)">空</button>`;
    const p2 = st.shopPick;
    const optCur = p2 && p2.options && p2.options[p2.sel || 0];
    const picking = p2 && (p2.stage === 'equip' || (p2.stage === 'deco' && optCur && optCur.target === 'equip'));
    const sel = picking && p2.chosen.includes(i) ? 'sel' : '';
    const attr = picking ? `data-eqtarget="${i}"` : `data-shopeq="${i}"`;
    const glv2 = equipGrowthLevel(it);
    return `<button class="eslot5 filled ${sel}" ${attr} style="background-image:url(assets/ui/box_quality_${equipBox(it)}.png)">${it.name}${glv2 ? `<i class="glv">Lv.${glv2}</i>` : ''}</button>`;
  }).join('');
  return `
    <div class="goldbar"><span class="coin">✹</span>金币 <b>${st.gold}</b><button class="mini" id="shopBag">背包</button><button class="gear" id="gear">⚙</button></div>
    <!--P-->
    <div class="panel">
      <div class="ptitle">${title}</div>
      <div class="tiles">${tiles}</div>
      <div class="desc">${desc}</div>
    </div>
    <div class="shopmid">
      <div class="equipbar5">${eq}</div>
      <div class="stools"><span>排序</span><button id="shopSortRank" class="mini">点数</button><button id="shopSortSuit" class="mini">花色</button></div>
      <div class="hand shopHand" style="--n:${Math.max(1, Math.min(8, st.hand.length))}">${st.hand.map(c => {
      const pp = st.shopPick;
      const oc = pp && pp.options && pp.options[pp.sel || 0];
      const cardMode = pp && (pp.stage === 'cards' || ((pp.stage === 'mod' || pp.stage === 'deco') && (!oc || !oc.target || oc.target === 'card')));
      return cardHtml(c, cardMode ? pp.chosen.includes(c.uid) : st.selected.includes(c.uid), 'card');
    }).join('')}</div>
      <div class="foot"><span>本层出牌 ${st.playsMax || CFG.PLAYS}</span><span>本层回合 ${st.maxRounds || CFG.ROUNDS}</span><span>牌库总数 ${st.deck.length}</span></div>
    </div>
    <!--B-->
    <div class="bottom">
      <button id="refresh" class="arrow" ${p ? 'disabled' : ''}>${btnStyle === 'icon' ? '<img class="btnicon" src="assets/ui/btn_refresh.png" alt=""> ' : ''}刷新 ${shopRefreshCost(st) === 0 ? '免费' : shopRefreshCost(st)}</button>
      <button id="pickok" class="big ok">确认</button>
      <button id="pickcancel" class="big no">返回</button>
    </div>`;
}

let hintList = null, hintIdx = 0, hintKey = '', hintLastSel = '';
let autoRec = localStorage.getItem('ktp2_auto') !== '0';
let hintOn = localStorage.getItem('ktp2_hint') !== '0';
let confirm2 = localStorage.getItem('ktp2_confirm') !== '0';
let autoShopOn = localStorage.getItem('ktp2_autoshop') === '1';
let btnStyle = localStorage.getItem('ktp2_btnstyle') || 'icon';
function btnInner(text, icon) {
  return btnStyle === 'icon' ? `<img class="btnicon" src="${icon}" alt="${text}">` : text;
}
let masterVol = Math.max(0, Math.min(100, Number(localStorage.getItem('ktp2_vol') ?? 45)));
function applyMasterVol() {
  const el = bgmEl();
  if (!el) return;
  el.volume = masterVol / 100;
  if (masterVol <= 0) { try { el.pause(); } catch (e) {} return; }
  if (bgmMode !== 'off') bgmPlay();
}
function syncVolUI() {
  const sl = document.getElementById('sfxVol'); if (sl) sl.value = String(masterVol);
  const vv = document.getElementById('sfxVolVal'); if (vv) vv.textContent = masterVol + '%';
}
let handCompact = localStorage.getItem('ktp2_hand') !== '0';
const DECO_IMG = {
  d_gold: 'assets/cards/plate_04_none_fire.png',
  d_combo: 'assets/cards/plate_05_none_fire.png',
  d_upgrade: 'assets/cards/plate_up_none_fire.png',
  d_atk: 'assets/cards/plate_01_atk_fire.png',
  d_mult: 'assets/cards/plate_01_int_fire.png',
  d_prism: 'assets/cards/plate_01_mp_fire.png',
  d_e_atk: 'assets/ui/box_quality_4.png',
  d_e_mult: 'assets/ui/box_quality_5.png',
  d_e_prism: 'assets/ui/box_quality_transmogrify.png',
  d_e_slot: 'assets/ui/box_quality_7.png',
};
let animMode = localStorage.getItem('ktp2_anim') || 'normal';
const BGM_TRACKS = Array.from({ length: 20 }, (_, i) => String(1001 + i));
const BGM_NAMES = {
  1001: '神秘小镇', 1002: '贪婪洞窟', 1003: '战魂', 1004: '我好像有点困了', 1005: '你买单，我就来！',
  1006: '圣歌-巴萨坦', 1007: '漫长的旅程', 1008: '咆哮吧，角斗士', 1009: '峡谷深处的回响', 1010: '安妮的哭泣',
  1011: '沉默守护者', 1012: '密闭空间', 1013: '幽灵', 1014: '金钱与消失', 1015: '卡萨布洛集市',
  1016: '没有魂魄的人', 1017: '捣蛋鬼和精灵的故事', 1018: '赫莎', 1019: '生存之战', 1020: '寂静',
};
let bgmMode = localStorage.getItem('ktp2_bgm') || '1001';
let bgmOrder = localStorage.getItem('ktp2_bgorder') || 'next';
let bgmStarted = false;
function bgmEl() { return document.getElementById('bgm'); }
function bgmPlay() {
  const el = bgmEl();
  if (!el) return;
  if (bgmMode === 'off') { el.pause(); return; }
  const src = 'assets/bgm/' + bgmMode + '.mp3';
  if (!el.src.endsWith(src)) { el.src = src; el.currentTime = 0; }
  el.volume = masterVol / 100;
  try { const p = el.play(); if (p && p.catch) p.catch(() => {}); } catch (e) {}
  bgmStarted = true;
}
function initBgm() {
  const sel = document.getElementById('bgmSel');
  if (!sel) return;
  sel.innerHTML = '<option value="off">关闭</option>' + BGM_TRACKS.map((id, i) => `<option value="${id}">${String(i + 1).padStart(2, '0')} · ${BGM_NAMES[id] || ('唱片 ' + id)}</option>`).join('');
  sel.value = BGM_TRACKS.includes(bgmMode) ? bgmMode : (bgmMode === 'off' ? 'off' : '1001');
  sel.onchange = () => { bgmMode = sel.value; try { localStorage.setItem('ktp2_bgm', bgmMode); } catch (e) {} bgmPlay(); };
  const mb = document.getElementById('bgmModeBtn');
  if (mb) {
    mb.textContent = bgmOrder === 'loop' ? '单曲循环' : '自动连播';
    mb.onclick = () => {
      bgmOrder = bgmOrder === 'loop' ? 'next' : 'loop';
      try { localStorage.setItem('ktp2_bgorder', bgmOrder); } catch (e) {}
      mb.textContent = bgmOrder === 'loop' ? '单曲循环' : '自动连播';
    };
  }
  const au = bgmEl();
  if (au) au.onended = () => {
    if (bgmOrder === 'loop') { try { au.currentTime = 0; au.play().catch(() => {}); } catch (e) {} return; }
    const idx0 = BGM_TRACKS.indexOf(bgmMode);
    const next = BGM_TRACKS[(idx0 + 1) % BGM_TRACKS.length] || BGM_TRACKS[0];
    bgmMode = next;
    try { localStorage.setItem('ktp2_bgm', bgmMode); } catch (e) {}
    const s2 = document.getElementById('bgmSel'); if (s2) s2.value = bgmMode;
    bgmPlay();
  };
  document.addEventListener('pointerdown', function once() { bgmPlay(); document.removeEventListener('pointerdown', once); }, { once: true });
}
let animating = false;
function animLabel() { return animMode === 'off' ? '关' : animMode === 'ultra' ? '极快' : animMode === 'fast' ? '快' : '正常'; }
// 音效接口（目前没有音频，接入后在这里播放）
function playSfx(name) { if (window.KTP_SFX && typeof window.KTP_SFX.play === 'function') { try { window.KTP_SFX.play(name); } catch (e) {} } }
function burnCard(el) {
  const r = el.getBoundingClientRect();
  const c = el.cloneNode(true);
  c.classList.add('anim-clone', 'burning');
  c.classList.remove('counting', 'on');
  c.style.left = r.left + 'px'; c.style.top = r.top + 'px';
  c.style.width = r.width + 'px'; c.style.height = r.height + 'px';
  c.style.opacity = '1';
  document.body.appendChild(c);
  playSfx('burn');
  setTimeout(() => c.remove(), 800);
}
function sliceCard(el) {
  const r = el.getBoundingClientRect();
  if (el.animate) el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 120, fill: 'forwards' });
  else el.style.opacity = '0';
  playSfx('slice');
  [['inset(0 0 50% 0)', -14, -14], ['inset(50% 0 0 0)', 14, 14]].forEach(([clip, dx, rot], i) => {
    const c = el.cloneNode(true);
    c.classList.add('anim-clone');
    c.classList.remove('counting', 'on');
    c.style.left = r.left + 'px'; c.style.top = r.top + 'px';
    c.style.width = r.width + 'px'; c.style.height = r.height + 'px';
    c.style.opacity = '1';
    c.style.clipPath = clip;
    document.body.appendChild(c);
    if (c.animate) c.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${dx}px, ${46 + i * 10}px) rotate(${rot}deg)`, opacity: 0 }], { duration: 430, easing: 'ease-in', fill: 'forwards' });
    setTimeout(() => c.remove(), 520);
  });
}
function playAnim(sel, res, handBefore) {
  if (animMode === 'off' || !res) { render(); return; }
  animating = true;
  const trace = res.trace || [];
  const baseStep = animMode === 'ultra' ? 50 : animMode === 'fast' ? 150 : 300;
  const steps = Math.max(1, trace.length * 2 + 4);
  const speed = Math.min(1, 3800 / (steps * baseStep));
  const stepMs = Math.max(35, Math.round(baseStep * speed));
  const scoreEl = document.getElementById('score');
  const enemyEl = document.getElementById('enemy');
  const handEls = [...document.querySelectorAll('#hand .card')];
  const selEls = handEls.filter(el => sel.indexOf(el.dataset.card) >= 0);
  const enemyRect = enemyEl ? enemyEl.getBoundingClientRect() : null;
  const handBox = document.getElementById('hand');
  const handRect = handBox ? handBox.getBoundingClientRect() : (handEls[0] ? handEls[0].getBoundingClientRect() : { top: 500, left: 0, width: 360, height: 80 });
  const eqBar = document.getElementById('equipbar');
  const eqRect = eqBar ? eqBar.getBoundingClientRect() : null;
  const cardW = (selEls[0] && selEls[0].getBoundingClientRect().width) || 44;
  const cardH = (selEls[0] && selEls[0].getBoundingClientRect().height) || 60;

  const stage = document.createElement('div');
  stage.id = 'animstage';
  stage.innerHTML = '<div class="skiphint">点击任意处跳过</div>';
  document.body.appendChild(stage);
  let skipped = false;
  let skipResolve = null;
  const skipPromise = new Promise(r => { skipResolve = r; });
  stage.addEventListener('click', () => { skipped = true; if (skipResolve) skipResolve(); });
  document.addEventListener('click', function onAny() { document.removeEventListener('click', onAny); }, { once: true });
  const sleep = ms => skipped ? Promise.resolve() : Promise.race([new Promise(r => setTimeout(r, ms)), skipPromise]);
  const clones = [];
  const clearGlow = () => document.querySelectorAll('#hand .card.counting').forEach(el => el.classList.remove('counting'));

  const makeClone = (el, i, n) => {
    const r = el.getBoundingClientRect();
    const c = el.cloneNode(true);
    c.classList.add('anim-clone');
    c.classList.remove('counting', 'on');
    c.style.left = r.left + 'px';
    c.style.top = r.top + 'px';
    c.style.width = r.width + 'px';
    c.style.height = r.height + 'px';
    c.style.opacity = '1';
    document.body.appendChild(c);
    c._home = r;
    const bandTop = eqRect ? eqRect.bottom : (handRect.top - 90);
    const bandH = Math.max(40, handRect.top - bandTop);
    const slotY = bandTop + (bandH - cardH) / 2 - window.innerHeight * 0.05;
    const centerX = window.innerWidth * 0.5 - window.innerWidth * 0.20;
    c._slot = { x: centerX + (i - (n - 1) / 2) * cardW * 0.85, y: slotY };
    stage.appendChild(c);
    return c;
  };
  const move = async (el, x, y, scale, ms) => {
    el.style.transition = `transform ${ms}ms cubic-bezier(.2,.7,.3,1), opacity ${ms}ms ease-out`;
    el.style.transform = `translate(${x - parseFloat(el.style.left)}px, ${y - parseFloat(el.style.top)}px) scale(${scale})`;
    await sleep(ms);
  };

  const seq = async () => {
    for (const stp of trace) {
      if (skipped) break;
      if (stp.t === 'base') {
        scoreEl.innerHTML = `<span class="stype">${stp.name} Lv.${stp.level}</span><span><b>${fmtNum(stp.chips)}</b> × <b>${fmtNum(stp.mult)}</b></span>`;
        await sleep(stepMs);
      } else if (stp.t === 'card') {
        const idx = sel.indexOf(stp.uid);
        const el = handEls.find(x => x.dataset.card === stp.uid);
        if (el) { el.classList.add('counting'); el.style.opacity = '0'; }
        if (el) {
          const c = makeClone(el, clones.length, Math.max(1, trace.filter(x => x.t === 'card').length));
          clones.push(c);
          const cur = c._home;
          playSfx('card');
          await move(c, c._slot.x + cardW / 2, c._slot.y + cardH / 2, 1.06, 260);
        }
        scoreEl.innerHTML = `<span class="stype">${stp.rank} · ${(SUIT[stp.suit] || {}).cn || ''}</span><span><b>${fmtNum(stp.chips)}</b> × <b>${fmtNum(stp.mult)}</b> <i class="tick">+${fmtNum(stp.dChips)}${stp.dMult ? ' / +' + fmtNum(stp.dMult) : ''}</i></span>`;
        await sleep(stepMs);
      } else if (stp.t === 'recycle') {
        for (const uid of stp.uids) {
          const el = handEls.find(x => x.dataset.card === uid);
          if (el) { el.style.opacity = '0'; burnCard(el); }
        }
        await sleep(Math.round(stepMs * 0.6));
      } else if (stp.t === 'destroy') {
        for (const uid of stp.uids) {
          const el = handEls.find(x => x.dataset.card === uid);
          if (el) sliceCard(el);
        }
        await sleep(Math.round(stepMs * 0.6));
      } else if (stp.t === 'equip') {
        const isMul = stp.kind === 'mul';
        const ratio = stp.xBefore ? stp.xAfter / stp.xBefore : stp.xAfter;
        const delta = isMul ? `×${ratio.toFixed(2).replace(/0$/, '')}` : (stp.dChips ? `+${fmtNum(stp.dChips)} 点数` : `+${fmtNum(stp.dMult)} 倍率`);
        const badge = isMul ? '<i class="tag mul">乘算</i>' : '<i class="tag add">加算</i>';
        scoreEl.innerHTML = `<span class="stype">${stp.src}</span><span>${badge} <i class="tick">${delta}</i> → <b>${fmtNum(stp.chips)}</b> × <b>${fmtNum(stp.mult)}</b></span>`;
        await sleep(Math.round(stepMs * 0.7));
      } else if (stp.t === 'extra') {
        scoreEl.innerHTML = `<span class="stype">点数 / 弱点加成</span><span><b>${fmtNum(stp.chips)}</b> × <b>${fmtNum(stp.mult)}</b></span>`;
        await sleep(Math.round(stepMs * 0.7));
      } else if (stp.t === 'xmult') {
        scoreEl.innerHTML = `<span class="stype">倍率结算</span><span><b>${fmtNum(stp.chips)}</b> × <b>${fmtNum(stp.mult)}</b> × <b>${stp.xmult.toFixed(1)}</b></span>`;
        await sleep(stepMs);
      } else if (stp.t === 'total') {
        scoreEl.innerHTML = `<span class="stype">合计</span><span><b class="v">${fmtNum(stp.total)}</b></span>`;
        await sleep(stepMs);
      }
    }
    // 打向怪物
    if (skipped) return;
    const dur = animMode === 'ultra' ? 50 : animMode === 'fast' ? 150 : 300;
    for (const c of clones) {
      const tx = enemyRect ? enemyRect.left + enemyRect.width / 2 : c._slot.x;
      const ty = enemyRect ? enemyRect.top + enemyRect.height / 2 : c._slot.y - 60;
      move(c, tx, ty, 0.5, dur);
      c.style.opacity = '0';
    }
    await sleep(dur);
    playSfx('hit');
    if (enemyEl) {
      enemyEl.classList.remove('hit');
      void enemyEl.offsetWidth;
      enemyEl.classList.add('hit');
    }
    if (enemyRect) {
      const fl = document.createElement('div');
      fl.className = 'dmgfloat';
      fl.innerHTML = `<b>-${fmtNum(res.total)}</b><i>${res.name || ''}</i>`;
      fl.style.left = (enemyRect.left + enemyRect.width / 2) + 'px';
      fl.style.top = (enemyRect.top + enemyRect.height * 0.35) + 'px';
      document.body.appendChild(fl);
      setTimeout(() => fl.remove(), 900);
    }
  };

  (async () => {
    await seq();
    clearGlow();
    clones.forEach(c => c.remove());
    if (stage.parentNode) stage.remove();
    const dur = animMode === 'ultra' ? 50 : animMode === 'fast' ? 150 : 300;
    setTimeout(() => {
      animating = false;
      const en = document.getElementById('enemy');
      if (en) en.classList.remove('hit');
      render();
      drawInAnimation(handBefore || []);
    }, skipped ? 0 : dur);
  })();
}

function isBannedCard(c) {
  const f = st.fieldLive ? st.field : null;
  return !!(f && f.kind === 'ban' && f.suit === c.suit);
}
function isHiddenCard(c) {
  const f = st.fieldLive ? st.field : null;
  if (!f) return false;
  if (f.kind === 'meme') return f.suit === c.suit;
  if (f.kind === 'flip') return !!c.flipped;
  return false;
}
function fieldBlockMsg(cards) {
  const f = st.field;
  if (!f || !cards.length) return '';
  const k = evaluateHand(cards).key;
  if (f.kind === 'repeatBan' && (st.fieldTypes || []).includes(k)) return '圣斗士：重复牌型无法造成伤害';
  if (f.kind === 'singleType' && st.lockType && st.lockType !== k) return `理想乡：本层只能打出「${HT_NAME[st.lockType]}」`;
  if (f.kind === 'fiveOnly' && cards.length < 5) return '打出的牌数量不足5张，无法计分！';
  return '';
}
let hintFillCap = 5;
function bestHands() {
  const fourEq0 = (st.equipped || []).some(it => it && (it.mods || []).some(m => m.sizeEq === 4));
  hintFillCap = (st.field && st.field.kind === 'fiveOnly') ? 5 : (fourEq0 ? 4 : 5);
  const cs = st.hand.filter(c => !isHiddenCard(c)), ban = st.field && st.field.kind === 'ban' ? st.field.suit : null;
  const eqs = equipStats(st);
  const recycleBase = (st.floorRecycle || 0) + (eqs.recycle || 0);
  const handCnt = {};
  for (const c of st.hand) handCnt[c.rank] = (handCnt[c.rank] || 0) + 1;
  const all = [], seen = new Set(), pick = [];
  function rec(i) {
    if (pick.length > 5) return;
    if (i === cs.length) {
      if (!pick.length) return;
      const scored = pick.map(k => cs[k]);
      const cards = (autoRec && !eqs.allScore) ? fillRecycle(scored, hintFillCap) : scored;
      const ev = evaluateHand(cards);
      if (st.field && st.field.kind === 'repeatBan' && (st.fieldTypes || []).includes(ev.key)) return;
      if (st.field && st.field.kind === 'singleType' && st.lockType && st.lockType !== ev.key) return;
      const lv = (st.types[ev.key] || { level: 1 }).level;
      const bSetup = eqScoreSetup(st, cards, ev.key);
      const r = scoreHand(cards, { level: lv, banSuit: ban, hand: st.hand, itemMods: bSetup.itemMods, ctx: bSetup.ctx, rnd: () => 0.5,
        recycle: recycleBase, weakSuit: st.enemy && st.enemy.weak, resist: (st.enemy && st.enemy.resist) || [],
        multAdd: eqs.mult, typeMult: eqs.typeMult,
        pts: eqs.pts, weakPts: eqs.weakPts, weakMult: eqs.weakMult, eqXmult: eqs.xmult, allScore: eqs.allScore });
      if (!autoRec && r.discarded > 0) return;
      if (autoRec) {
        const scoredSet = new Set(r.scored);
        for (const c of cards) if (!scoredSet.has(c.uid) && handCnt[c.rank] > 1) return; // 不拆对子/三条凑回收
      }
      const uids = cards.map(c => c.uid).sort().join(',');
      if (!seen.has(uids)) { seen.add(uids); all.push({ key: ev.key, total: r.total, cards }); }
      return;
    }
    rec(i + 1); pick.push(i); rec(i + 1); pick.pop();
  }
  rec(0);
  const fourEq = (st.equipped || []).some(it => it && (it.mods || []).some(m => m.sizeEq === 4));
  const prefSize = (st.field && st.field.kind === 'fiveOnly') ? 5 : (fourEq ? 4 : 0);
  let pool = all;
  if (prefSize) { const fit = all.filter(x => x.cards.length === prefSize); if (fit.length) pool = fit; }
  const bestByType = {};
  for (const x of pool) bestByType[x.key] = Math.max(bestByType[x.key] || 0, x.total);
  pool.sort((a, b) => (bestByType[b.key] - bestByType[a.key]) || (b.total - a.total));
  return pool.slice(0, 80);
}
/** 自动回收：把推荐的计分牌补到 5 张，优先点数最小的单牌，其次同点数里点数最小的 */
function fillRecycle(scored, cap) {
  const size = Math.min(cap || 5, st.hand.filter(c => !isHiddenCard(c)).length);
  const out = scored.slice();
  if (out.length >= size) return out;
  const used = new Set(out.map(c => c.uid));
  const cnt = {};
  for (const c of st.hand) cnt[c.rank] = (cnt[c.rank] || 0) + 1;
  const rest = st.hand.filter(c => !used.has(c.uid) && !isHiddenCard(c));
  // 只补「单牌」：该点数在手里只出现 1 次；不拆对子/三条去凑回收
  const singles = rest.filter(c => cnt[c.rank] === 1).sort((a, b) => a.value - b.value);
  const baseKey = evaluateHand(scored).key;
  for (const c of singles) {
    if (out.length >= size) break;
    out.push(c);
    if (evaluateHand(out).key !== baseKey) out.pop(); // 补完变了牌型（比如补成同花）就不要这张
  }
  return out;
}
function hintStep() {
  const key = st.hand.map(c => c.uid).join(',');
  if (hintKey !== key) { hintList = null; hintIdx = 0; hintKey = key; }
  const cur = st.selected.slice().sort().join(',');
  // 收起选择、或当前选择不是上一次推荐 → 从最高伤害重新开始
  if (!cur || cur !== hintLastSel) { hintList = null; hintIdx = 0; }
  if (!hintList) hintList = bestHands();
  if (!hintList.length) return;
  const h = hintList[hintIdx % hintList.length]; hintIdx++;
  st.selected = h.cards.map(c => c.uid);
  hintLastSel = st.selected.slice().sort().join(',');
}
function bestSelection() {
  const cs = st.hand;
  const ban = st.field && st.field.kind === 'ban' ? st.field.suit : null;
  let best = null, bestTotal = -1;
  const n = cs.length;
  const pick = [];
  function rec(i) {
    if (pick.length > 5) return;
    if (i === n) {
      if (!pick.length) return;
      const cards = pick.map(k => cs[k]);
      const ev = evaluateHand(cards);
      if (st.field && st.field.kind === 'repeatBan' && (st.fieldTypes || []).includes(ev.key)) return;
      if (st.field && st.field.kind === 'singleType' && st.lockType && st.lockType !== ev.key) return;
      const lv = (st.types[ev.key] || { level: 1 }).level;
      const r = scoreHand(cards, { level: lv, banSuit: ban });
      if (r.total > bestTotal) { bestTotal = r.total; best = cards.map(c => c.uid); }
      return;
    }
    rec(i + 1);
    pick.push(i); rec(i + 1); pick.pop();
  }
  rec(0);
  return best;
}

let bagView = 'cur';
let bagTab = 'equip';
const RANK_ORDER = ['A','9','8','7','6','5','4','3','2'];
function bagDeckHtml(st) {
  const full = bagView !== 'cur';
  const deckSrc = st.deck;
  const drawSet = new Set((st.drawPile || []).map(c => c.uid));
  const src = full ? deckSrc : (st.drawPile || []);
  const cnt = {}; for (const c of src) { const k = c.suit + '|' + c.rank; cnt[k] = (cnt[k] || 0) + 1; }
  const suitCnt = {}; const rankCnt = {};
  for (const c of src) { suitCnt[c.suit] = (suitCnt[c.suit] || 0) + 1; rankCnt[c.rank] = (rankCnt[c.rank] || 0) + 1; }
  const head = `<div class="dsum">${SUITS.map(su => `<span class="dchip"><img src="assets/ui/el_${su.id}.png">×${suitCnt[su.id] || 0}</span>`).join('')}</div>
    <div class="dsum">${RANK_ORDER.filter(r => !full || rankCnt[r]).map(r => `<span class="dchip rk">${r}×${rankCnt[r] || 0}</span>`).join('')}</div>`;
  const byKey = {};
  for (const c of src) { const k = c.suit + '|' + c.rank; (byKey[k] = byKey[k] || []).push(c); }
  const mk = c => cardMarks(c) || (c.bonus ? '+' + c.bonus : '') || (c.mult ? '倍+' + c.mult : '');
  const keyMark = k => {
    const arr = byKey[k] || [];
    const hit = arr.find(c => mk(c));
    if (!hit) return '';
    return mk(hit) + (arr.filter(c => mk(c)).length > 1 ? '…' : '');
  };
  const bySuit = {};
  for (const c of deckSrc) (bySuit[c.suit] = bySuit[c.suit] || []).push(c);
  for (const k in bySuit) bySuit[k].sort((a, b) => RANK_ORDER.indexOf(a.rank) - RANK_ORDER.indexOf(b.rank));
  const rows = SUITS.map(su => {
    const cards = bySuit[su.id] || [];
    if (!cards.length) return '';
    return `<div class="drow wrap">${cards.map(c => cardHtml(c, false, 'bagcard', false, !full && !drawSet.has(c.uid))).join('')}</div>`;
  }).join('');
  const changed = st.deck.filter(c => mk(c));
  const list = changed.length
    ? changed.map(c => `<div class="dline"><span class="duid">${c.uid}</span><span class="drs">${c.rank} · ${SUIT[c.suit].cn}</span><span class="dmks">${mk(c)}</span></div>`).join('')
    : '<div class="dline empty">还没有被改造的牌</div>';
  return head + rows + `<div class="dlist"><b>被改造的牌 ${changed.length} 张</b>${list}</div>`;
}
function statsHtml() {
  const rs = st.runStats || {};
  const mins = Math.floor((Date.now() - (st.startedAt || Date.now())) / 60000);
  const bought = st.bought || {};
  const boughtAll = Object.keys(bought).reduce((a, k) => a + bought[k], 0);
  const d = st.destroy || {};
  const typeRows = Object.keys(st.typePlays || {}).sort((a, b) => st.typePlays[b] - st.typePlays[a])
    .map(k => `<div class="dline"><span class="drs">${HT_NAME[k] || k}</span><span>${st.typePlays[k]} 次</span></div>`).join('') || '<div class="dline empty">还没有出牌</div>';
  const row = (k, v) => `<div class="dline"><span class="drs">${k}</span><span>${v}</span></div>`;
  return `<div class="bagrow">
    ${row('当前进度', `循环 ${st.cycle} · 第 ${st.floor} 层`)}
    ${row('游戏时长', `${mins} 分钟`)}
    ${row('最高单次伤害', fmtNum(rs.maxHit || 0))}
    ${row('击杀数', rs.kills || 0)}
    ${row('出牌次数', st.playSeq || 0)}
    ${row('换牌次数', st.swapCount || 0)}
    ${row('金币获得', st.goldEarned || 0)}
    ${row('金币花费', st.goldSpent || 0)}
    ${row('当前金币', st.gold || 0)}
  </div>
  <div class="bagrow">
    ${row('牌型升级次数', st.typeUps || 0)}
    ${row('新卡加入牌库', st.cardsAdded || 0)}
    ${row('打出的顺子', st.straightPlays || 0)}
    ${row('摧毁（偶数/奇数/破损）', `${d.even || 0} / ${d.odd || 0} / ${d.broken || 0}`)}
    ${row('商店购买总数', boughtAll)}
    ${row('牌库张数', st.deck.length)}
    ${row('装备 / 护符', `${(st.equipped || []).filter(Boolean).length} / ${(st.charms || []).length}`)}
  </div>
  <div class="bagrow"><b>牌型使用次数</b>${typeRows}</div>`;
}
function openBag() {
 try {
  const eqs = st.equipped || [];
  const charms = (st.charms || []).map(id => CHARMS.find(c => c.id === id)).filter(Boolean);
  const typeRows = HAND_TYPES.slice().sort((a, b) => (b.chips * b.mult) - (a.chips * a.mult)).map(h => {
    const on = (st.unlocked || []).includes(h.key);
    const lv = ((st.types && st.types[h.key]) || { level: 1 }).level;
    const cnt = (st.typePlays && st.typePlays[h.key]) || 0;
    const chips = h.chips + (lv - 1) * h.up[0], mult = h.mult + (lv - 1) * h.up[1];
    return on
      ? `<tr><td>${h.name}${lv}级</td><td>${cnt} 次</td><td>${chips}×${mult}</td></tr>`
      : `<tr class="lock"><td>${h.name}（未解锁）</td><td>—</td><td>${h.chips}×${h.mult}</td></tr>`;
  }).join('');
  const tabs = [['equip','装备','equipment'],['charm','护符','guild'],['type','牌型','log'],['deck','牌库','wdtj'],['stats','统计','pm']];
  const tabbar = tabs.map(([k, n, ic]) => `<button class="bagtab ${bagTab === k ? 'on' : ''}" data-bagtab="${k}">${btnStyle === 'icon' ? `<img class="bagtabicon" src="assets/ui/shop/${ic}_${bagTab === k ? '2' : '0'}.png" alt="${n}">` : n}</button>`).join('');
  let content = '';
  if (bagTab === 'equip') {
    const tierCn = { blue: '蓝', purple: '紫', gold: '金' };
    const rows = eqs.map((e, i) => {
      if (!e) return `<div class="eqline empty"><span class="eqslotno">槽${i + 1}</span> 空</div>`;
      const deco = e.deco ? ` · 附魔：${({ d_e_atk: '锐利', d_e_mult: '倍率', d_e_prism: '棱彩', d_e_slot: '负重' })[e.deco] || e.deco}` : '';
      return `<div class="eqline" data-eqrow="${i}">
        <span class="eqslotno">槽${i + 1}</span><b>${e.name}</b><em class="eqtier t-${e.tier || 'purple'}">${tierCn[e.tier] || '紫'}</em>
        <span class="eqdesc">${e.desc || ''}${deco}${valRequirement(e) ? ' · ' + valRequirement(e) : ''} · ${equipScope(e)}${equipGrowthLevel(e) ? ' · Lv.' + equipGrowthLevel(e) : ''}${growthNowText(e) ? ' · ' + growthNowText(e) : ''}${posNowText(e) ? ' · ' + posNowText(e) : ''}${decayNowText(e) ? ' · ' + decayNowText(e) : ''}${e.grow ? growText(e) : ''}${e.sell > (e.price || 1) ? ` · 售价 ${e.sell}` : ''}</span>
        <button class="mini sellbtn" data-sell="${i}" ${e.bound ? 'disabled' : ''} title="${e.bound ? '已绑定，不可出售' : '出售 ' + (e.sell != null ? e.sell : 1) + ' 金'}">${btnStyle === 'icon' ? `<img class="btnicon sellicon" src="assets/ui/${e.bound ? 'sell_bound' : 'sell_ok'}.png" alt="${e.bound ? '不可出售' : '出售'}">` : (e.bound ? '已绑定' : `出售 ${e.sell != null ? e.sell : 1} 金`)}</button>
      </div>`;
    }).join('');
    content = `<div class="bagrow"><button class="mini" id="bagCodexEquip">装备图鉴</button></div><div class="bagrow">${rows || '<div class="eqline empty">还没有装备</div>'}</div>`;
  }
  else if (bagTab === 'charm') content = `<div class="bagrow"><button class="mini" id="bagCodexCharm">护符图鉴</button></div><div class="bagrow">${charms.map(c => `<b>${c.name}</b> · ${c.desc}`).join('<br>') || '空'}</div>`;
  else if (bagTab === 'type') content = `<table class="htab"><tr><th>牌型等级</th><th>出牌次数</th><th>伤害×倍率</th></tr>${typeRows}</table>`;
  else if (bagTab === 'stats') content = statsHtml();
  else content = `<div class="bagdeck"><div class="dhead"><span>${bagView === 'cur' ? '当前牌库一览' : '完整牌库一览'}</span><button class="mini" id="bagSwap">切换牌库</button></div>${bagDeckHtml(st)}</div>`;
  $('#bagBody').innerHTML = `<div class="bagtabs">${tabbar}</div><div class="bagcontent">${content}</div>`;
  document.getElementById('bag').classList.add('on');
 } catch (e) { const b=document.getElementById('bag'); b.classList.add('on'); document.getElementById('bagBody').textContent='OPEN ERR: '+e.message; }
}

const DEV_KEY = 'ktp2_dev';
function loadDev() { try { return JSON.parse(localStorage.getItem(DEV_KEY) || 'null'); } catch (e) { return null; } }
function saveDev(d) { try { localStorage.setItem(DEV_KEY, JSON.stringify(d)); } catch (e) {} }
function intOrNull(v, min, max) {
  const n = Math.floor(Number(v));
  if (!Number.isFinite(n)) return null;
  return Math.max(min, Math.min(max, n));
}
function syncHandSize(n) {
  st.devHand = n;
  while (st.hand.length > n) st.discardPile.push(st.hand.pop());
  refill(st);
}
/** d: { gold, rounds, plays, hand, floor }，字段为 null 表示不动 */
function applyDev(d) {
  if (!d) return;
  if (d.floor != null && d.floor !== st.floor) startFloor(st, d.floor);
  if (d.gold != null) st.gold = d.gold;
  if (d.rounds != null) st.rounds = d.rounds;
  if (d.plays != null) st.playsLeft = d.plays;
  if (d.hand != null) syncHandSize(d.hand);
}
function readDev() {
  const v = id => document.getElementById(id).value;
  const d = {
    gold: intOrNull(v('dvGold'), 0, 1e15),
    rounds: intOrNull(v('dvRounds'), 0, 999),
    plays: intOrNull(v('dvPlays'), 0, 99),
    hand: intOrNull(v('dvHand'), 1, 30),
    floor: intOrNull(v('dvFloor'), 1, 999),
  };
  if (Object.values(d).some(x => x === null)) { toast('请填整数：金币≥0，手牌 1–30，层数 1–999'); return null; }
  return d;
}
function shopCatalogHtml() {
  const cat = Object.keys(CATS).map(id => {
    const c = CATS[id];
    return `<b>${c.name}</b> ${c.tiers.map(t => `${t.n}选${t.pick || 1}·${t.price}金`).join(' / ')}`;
  }).join('<br>');
  const pools = [
    ['护符', CHARMS.map(c => c.name).join('、')],
    ['装饰', DECOS.map(d => d.name).join('、')],
    ['卡牌改造', MODS.map(m => m.name).join('、')],
    ['牌型升级', HAND_TYPES.map(h => h.name).join('、')],
    ['装备', PARTS.map(p => p.name).join('、') + ' × ' + TIERS.map(t => t.name).join('/')],
    ['新卡牌', '6 元素 × 9 点数 = 54 张'],
  ].map(([k, v]) => `<b>${k}</b> ${v}`).join('<br>');
  return `<b>商店价位</b><br>${cat}<br><b>可刷出的内容</b><br>${pools}`;
}
const DEV_PASS = 'ktp-2026';
function fillDevInputs() {
  document.getElementById('dvGold').value = st.gold;
  document.getElementById('dvRounds').value = st.rounds;
  document.getElementById('dvPlays').value = st.playsLeft;
  document.getElementById('dvHand').value = st.devHand || CFG.HAND_SIZE;
  document.getElementById('dvFloor').value = st.floor;
  document.getElementById('deOp').innerHTML = deckOpsHtml();
  const fsel = document.getElementById('dvField');
  fsel.innerHTML = '<option value="">无</option>' + Object.keys(FIELD_NAMES).map(k => `<option value="${k}">${FIELD_NAMES[k]}</option>`).join('');
  if (st.field && st.field.kind === 'flip') fsel.value = 'flip' + (st.field.n || 1);
  const ssel = document.getElementById('dvSuit');
  if (ssel) {
    ssel.innerHTML = SUITS.map(su => `<option value="${su.id}">${su.cn}</option>`).join('');
    if (st.field && st.field.suit) ssel.value = st.field.suit;
  }
}
function devUnlocked() { try { return sessionStorage.getItem('ktp2_dev_ok') === '1'; } catch (e) { return false; } }
function openDev() {
  const ok = devUnlocked();
  document.getElementById('devGate').style.display = ok ? 'none' : 'block';
  document.getElementById('devBody').style.display = ok ? 'block' : 'none';
  document.getElementById('devPass').value = '';
  document.getElementById('devGateMsg').textContent = '';
  if (ok) fillDevInputs();
  document.getElementById('settings').classList.remove('on');
  document.getElementById('dev').classList.add('on');
}
function tryDevUnlock() {
  if (document.getElementById('devPass').value !== DEV_PASS) {
    document.getElementById('devGateMsg').textContent = '密码不正确';
    return;
  }
  try { sessionStorage.setItem('ktp2_dev_ok', '1'); } catch (e) {}
  document.getElementById('devGate').style.display = 'none';
  document.getElementById('devBody').style.display = 'block';
  fillDevInputs();
  toast('已进入开发者模式');
}

let cardTipEl = null, cardTipTimer = null;
const TAG_CN = { broken: '破碎贴纸', steel: '法力贴纸', charge: '蓄力贴纸', lucky: '幸运贴纸', gold: '黄金边框', combo: '连击边框', upgrade: '升级边框', prism: '棱彩附魔' };
function removeCardTip() { if (cardTipEl) { cardTipEl.remove(); cardTipEl = null; } if (cardTipTimer) { clearTimeout(cardTipTimer); cardTipTimer = null; } }
const STICKER_INFO = {
  charge: ['蓄力贴纸', '手牌中持有时每次计分 +10，打出后清零'],
  steel: ['法力贴纸', '结算时手牌中持有此牌，计分牌型倍率×1.5'],
  lucky: ['幸运贴纸', '计分时 1/5 概率倍率+15；1/10 概率金币+5（连击可再触发）'],
  broken: ['破碎贴纸', '计分时倍率×2；同时 1/2 概率摧毁该牌'],
  prism: ['法力附魔', '计分时最终倍率×1.5'],
  gold: ['黄金边框', '计分时金币+3'],
  combo: ['连击边框', '计分时该牌再触发一次'],
  upgrade: ['升级边框', '战斗胜利时若此牌在手牌，升级本场最常用牌型 1 级'],
};
const ENCHANT_INFO = {
  atk: ['力量附魔', '伤害+50'],
  int: ['魔力附魔', '倍率+8'],
  mp: ['法力附魔', '计分时最终倍率×1.5'],
};
const META_KEY = 'ktp2_meta';
const META_DEFAULT = { points: 0, achieved: {}, goldTier: 0, relic: false, typeLv: {}, charm: null };
function loadMeta() {
  let m = {};
  try { m = Object.assign({}, META_DEFAULT, JSON.parse(localStorage.getItem(META_KEY) || '{}')); } catch (e) { m = Object.assign({}, META_DEFAULT); }
  if (!m.charm) {
    const arr = Array.isArray(m.charms) ? m.charms : [];
    if (arr.length) { m.charm = arr[0]; m.points = (m.points || 0) + Math.max(0, arr.length - 1) * 40; }
  }
  delete m.charms;
  return m;
}
function saveMeta(m) { try { localStorage.setItem(META_KEY, JSON.stringify(m)); } catch (e) {} }
const TYPE_PRICE = { high: 8, pair: 10, twoPair: 12, trips: 16, straight: 18, flush: 22, fullHouse: 26, quads: 32, straightFlush: 40, five: 50, flushHouse: 60, flushFive: 70 };
const CHARM_PRICE = 40;
const ACHV = [
  { id: 'firstClear', name: '初次下洞', desc: '通过第 1 层', pts: 5, check: st => (st.maxFloorReached || 0) >= 1 },
  { id: 'cycle1', name: '站稳脚跟', desc: '通过第 1 个循环', pts: 20, check: st => (st.cycle || 1) >= 2 },
  { id: 'cycle3', name: '深入者', desc: '到达第 3 循环', pts: 40, check: st => (st.cycle || 1) >= 3 },
  { id: 'hit10k', name: '一击必杀', desc: '单次伤害 ≥ 1 万', pts: 10, check: st => ((st.runStats || {}).maxHit || 0) >= 10000 },
  { id: 'hit100m', name: '天文数字', desc: '单次伤害 ≥ 1 亿', pts: 30, check: st => ((st.runStats || {}).maxHit || 0) >= 1e8 },
  { id: 'fullEquip', name: '装备大师', desc: '一次装备满 8 件', pts: 15, check: st => (st.equipped || []).filter(Boolean).length >= 8 },
  { id: 'deck70', name: '牌库构筑者', desc: '完整牌库 ≥ 70 张', pts: 15, check: st => (st.deck || []).length >= 70 },
  { id: 'stickers10', name: '贴纸收藏家', desc: '拥有 10 张带贴纸的牌', pts: 15, check: st => (st.deck || []).filter(c => (c.stickers || []).length).length >= 10 },
  { id: 'charms6', name: '护符猎人', desc: '一局收集 6 个护符', pts: 15, check: st => (st.charms || []).length >= 6 },
  { id: 'typeLv10', name: '千层套路', desc: '任一牌型升到 Lv.10', pts: 20, check: st => Object.values(st.types || {}).some(t => (t.level || 1) >= 10) },
  { id: 'gold500', name: '富有', desc: '单局金币 ≥ 500', pts: 20, check: st => (st.maxGold || 0) >= 500 },
  { id: 'revive1', name: '复活者', desc: '首次复活', pts: 10, check: st => (st.revives || 0) >= 1 },
  { id: 'floor10', name: '十层老手', desc: '到达第 10 层', pts: 8, check: st => (st.maxFloorReached || 0) >= 10 },
  { id: 'floor30', name: '洞窟常客', desc: '到达第 30 层', pts: 20, check: st => (st.maxFloorReached || 0) >= 30 },
  { id: 'floor60', name: '深渊行者', desc: '到达第 60 层', pts: 35, check: st => (st.maxFloorReached || 0) >= 60 },
  { id: 'floor120', name: '洞底之光', desc: '到达第 120 层', pts: 60, check: st => (st.maxFloorReached || 0) >= 120 },
  { id: 'cycle5', name: '轮回者', desc: '到达第 5 循环', pts: 50, check: st => (st.cycle || 1) >= 5 },
  { id: 'cycle10', name: '无尽旅人', desc: '到达第 10 循环', pts: 80, check: st => (st.cycle || 1) >= 10 },
  { id: 'hit1m', name: '百万伤害', desc: '单次伤害 ≥ 100 万', pts: 40, check: st => ((st.runStats || {}).maxHit || 0) >= 1e6 },
  { id: 'hit1b', name: '十亿伤害', desc: '单次伤害 ≥ 10 亿', pts: 80, check: st => ((st.runStats || {}).maxHit || 0) >= 1e9 },
  { id: 'gold1000', name: '小富翁', desc: '单局金币 ≥ 1000', pts: 25, check: st => (st.maxGold || 0) >= 1000 },
  { id: 'gold5000', name: '大富翁', desc: '单局金币 ≥ 5000', pts: 50, check: st => (st.maxGold || 0) >= 5000 },
  { id: 'deck90', name: '厚积薄发', desc: '完整牌库 ≥ 90 张', pts: 25, check: st => (st.deck || []).length >= 90 },
  { id: 'stickers20', name: '贴纸狂人', desc: '拥有 20 张带贴纸的牌', pts: 30, check: st => (st.deck || []).filter(c => (c.stickers || []).length).length >= 20 },
  { id: 'charms10', name: '护符收藏', desc: '一局收集 10 个护符', pts: 30, check: st => (st.charms || []).length >= 10 },
  { id: 'kills100', name: '百人斩', desc: '单局击败 100 个敌人', pts: 30, check: st => ((st.runStats || {}).kills || 0) >= 100 },
  { id: 'revive3', name: '不屈者', desc: '一局复活 3 次', pts: 25, check: st => (st.revives || 0) >= 3 },
  { id: 'normal60', name: '普通·深渊行者', desc: '普通模式到达第 60 层', pts: 40, check: st => st.mode === 'normal' && (st.maxFloorReached || 0) >= 60 },
  { id: 'normal120', name: '普通·通关者', desc: '普通模式到达第 120 层', pts: 100, check: st => st.mode === 'normal' && (st.maxFloorReached || 0) >= 120 },
];
function checkAchievements(st) {
  const m = loadMeta();
  let gained = 0;
  for (const a of ACHV) {
    if (m.achieved[a.id]) continue;
    let ok = false;
    try { ok = !!a.check(st); } catch (e) {}
    if (ok) { m.achieved[a.id] = true; m.points += a.pts; gained += a.pts; toast(`成就达成：${a.name}（+${a.pts}）`); }
  }
  if (gained) saveMeta(m);
}
function applyMeta(st) {
  const m = loadMeta();
  st.metaGold = m.goldTier || 0;
  st.metaRelic = !!m.relic;
  for (const k of Object.keys(m.typeLv || {})) { const n = Number(m.typeLv[k]) || (m.typeLv[k] ? 1 : 0); if (n) { st.types[k] = st.types[k] || { level: 1 }; st.types[k].level = Math.min(10, (st.types[k].level || 1) + n); } }
  if (m.charm) { st.charms = st.charms || []; if (!st.charms.includes(m.charm)) st.charms.push(m.charm); }
}
function refreshPname() {
  const el = document.getElementById('pname');
  if (!el) return;
  let p = null;
  try { p = JSON.parse(localStorage.getItem('ktp2_player') || 'null'); } catch (e) {}
  el.textContent = (p && p.name) || '未设置';
}
function playerInfo(silent) {
  let p = null;
  try { p = JSON.parse(localStorage.getItem('ktp2_player') || 'null'); } catch (e) {}
  if (!p || !p.id) {
    p = { id: 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8), name: '' };
  }
  if (!p.name || (!silent && p.name === '无名冒险者')) {
    if (silent && !p.name) { p.name = '无名冒险者'; }
    else {
      const nm = prompt('排行榜昵称（1–12 字）', '');
      if (!nm) return null;
      p.name = nm.slice(0, 12);
    }
  }
  try { localStorage.setItem('ktp2_player', JSON.stringify(p)); } catch (e) {}
  return p;
}
function openCalcDetail() {
  const lc = window.__lastCalc;
  const body = document.getElementById('calcBody');
  if (!lc || !lc.res) { toast('还没有出牌记录'); return; }
  const SUIT_CN = { fire: '火', water: '水', wood: '木', light: '光', dark: '暗', phys: '物攻' };
  const lines = [];
  for (const t of (lc.res.trace || [])) {
    if (t.t === 'base') lines.push(`【牌型】${t.name} Lv.${t.level} → ${fmtNum(t.chips)} 点 × ${fmtNum(t.mult)} 倍`);
    else if (t.t === 'card') lines.push(`· ${(SUIT_CN[t.suit] || t.suit)}${t.rank}：+${fmtNum(t.dChips)} 点${t.dMult ? ' / +' + fmtNum(t.dMult) + ' 倍' : ''} → ${fmtNum(t.chips)} × ${fmtNum(t.mult)}`);
    else if (t.t === 'equip') {
      const ratio = t.xBefore ? t.xAfter / t.xBefore : t.xAfter;
      const val = t.kind === 'mul' ? `×${ratio.toFixed(2)}` : (t.dChips ? `+${fmtNum(t.dChips)} 点` : `+${fmtNum(t.dMult)} 倍`);
      lines.push(`· 装备「${t.src}」${t.kind === 'mul' ? '乘' : '加'} ${val} → ${fmtNum(t.chips)} × ${fmtNum(t.mult)}`);
    } else if (t.t === 'extra') lines.push(`· 其他加成：+${fmtNum(t.dChips)} 点 / +${fmtNum(t.dMult)} 倍 → ${fmtNum(t.chips)} × ${fmtNum(t.mult)}`);
    else if (t.t === 'xmult') lines.push(`【结算】弱点 ×${(t.weakMult || 1).toFixed(2)} · 回收 ×${(t.recycleMult || 1).toFixed(2)} · 装备 ×${(t.xmult || 1).toFixed(2)}`);
    else if (t.t === 'total') lines.push(`【合计】${fmtNum(t.chips)} × ${fmtNum(t.mult)} × ${(t.xmult || 1).toFixed(2)} = ${fmtNum(t.total)}`);
  }
  body.innerHTML = lines.map(l => `<div>${l}</div>`).join('') || '<div>没有可显示的明细</div>';
  document.getElementById('calc').classList.add('on');
}
function submitScore(silent, notify) {
  const p = playerInfo(silent);
  if (!p) return;
  const floor = (st.cycle - 1) * 12 + st.floor;
  const hit = (st.runStats && st.runStats.maxHit) || 0;
  const elapsed = Math.floor((Date.now() - (st.startedAt || Date.now())) / 1000);
  const m = (document.querySelector('script[type=module]') || {}).src || '';
  const ver = (m.match(/v=(\d+)/) || [])[1] || '';
  const cardDigest = c => ({ s: c.suit, r: c.rank, st: c.stickers || [], en: c.ench || '', b: c.bonus || 0, m: c.mult || 0, ch: c.charge || 0, fl: !!c.flipped });
  const snap = {
    cycle: st.cycle, floor: st.floor, globalFloor: floor, gold: st.gold, maxGold: st.maxGold || 0,
    runStats: st.runStats || {}, revives: st.revives || 0, startedAt: st.startedAt, elapsed,
    field: st.field ? { kind: st.field.kind, text: st.field.text } : null,
    charms: st.charms || [], types: st.types || {},
    equipped: (st.equipped || []).filter(Boolean).map(e => ({ name: e.name, tier: e.tier, sell: e.sell, deco: e.deco || '', forgeSell: e.forgeSell || 0, slotBonus: e.slotBonus || 0, bound: !!e.bound, desc: e.desc })),
    deckSize: (st.deck || []).length,
    deck: (st.deck || []).slice(0, 80).map(cardDigest),
    hand: (st.hand || []).map(cardDigest),
    achv: (window.__ktpMeta && Object.keys(window.__ktpMeta.achieved || {})) || [],
  };
  const equipNames = (st.equipped || []).filter(Boolean).map(e => ({ name: e.name, lv: equipGrowthLevel(e) || 0 }));
  let topType = null;
  for (const k of Object.keys(st.types || {})) {
    const lv = (st.types[k] && st.types[k].level) || 1;
    const nm = (HAND_TYPES.find(h => h.key === k) || {}).name || k;
    if (!topType || lv > topType.level) topType = { name: nm, level: lv };
  }
  fetch('/api/score', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id: p.id, name: p.name, hit, floor, cycle: st.cycle, elapsed, ver, snap, equip: equipNames, topType, mode: st.mode || 'endless' }) })
    .then(r => { saveBest(hit, floor); return r; })
    .then(r => r.json())
    .then(d => {
      if (!silent || notify) toast(d.ok ? (d.flag ? '成绩已上传（数据存疑，暂不进榜）' : `本局成绩已上传：第 ${floor} 层 · ${fmtNum(hit)}`) : (d.msg || '上传失败'));
      if (!d.ok) st.scorePending = true;
    })
    .catch(() => { if (!silent || notify) toast('网络异常，成绩未上传（可稍后手动上传）'); st.scorePending = true; });
}
function openMeta(tab) {
  metaTab = tab || 'a';
  renderMeta();
  document.getElementById('meta').classList.add('on');
}
let metaTab = 'a';
function renderMeta() {
  const m = loadMeta();
  document.getElementById('metaPts').textContent = m.points;
  const body = document.getElementById('metaBody');
  if (metaTab === 'a') {
    body.innerHTML = ACHV.map(a => `<div class="metarow ${m.achieved[a.id] ? 'done' : ''}">
      <b>${a.name}</b><em>${a.pts} 点</em><span>${a.desc}${m.achieved[a.id] ? ' · 已达成' : ''}</span></div>`).join('');
  } else {
    const goldTier = m.goldTier || 0;
    const goldPrice = [10, 20, 30][goldTier];
    const typeRows = Object.entries(TYPE_PRICE).map(([k, p]) => {
      const nm = (HAND_TYPES.find(h => h.key === k) || {}).name || k;
      const owned = Number(m.typeLv && m.typeLv[k]) || (m.typeLv && m.typeLv[k] ? 1 : 0);
      const cur = 1 + owned, maxed = owned >= 9;
      return `<div class="metarow"><b>${nm} +1 级</b><em>${p} 点</em><span>${maxed ? '已满级 Lv.10' : 'Lv.' + cur + ' → Lv.' + (cur + 1) + '（上限 10）'}</span>
        <button class="mini" data-metatype="${k}" ${maxed || m.points < p ? 'disabled' : ''}>${maxed ? '已满级' : '购买'}</button></div>`;
    }).join('');
    const charmRow = CHARMS.filter(c => ['regen', 'wallet', 'contract'].indexOf(c.id) < 0).map(c => {
      const has = m.charm === c.id;
      const locked = !has && (!!m.charm || m.points < CHARM_PRICE);
      return `<button class="mini ${has ? 'on' : ''}" data-metacharm="${c.id}" ${locked ? 'disabled' : ''}>${has ? '✓ ' : ''}${c.name}</button>`;
    }).join('');
    body.innerHTML = `
      <div class="metarow"><b>初始金币 +1</b><em>${goldTier >= 3 ? '已满级' : goldPrice + ' 点'}</em><span>当前加成 +${goldTier}</span>
        <button class="mini" data-metagold="1" ${goldTier >= 3 || m.points < (goldPrice || 0) ? 'disabled' : ''}>购买</button></div>
      <div class="metarow"><b>解锁遗物系统</b><em>30 点</em><span>${m.relic ? '已解锁' : '死亡后可保留装备重开'}</span>
        <button class="mini" data-metarelic="1" ${m.relic || m.points < 30 ? 'disabled' : ''}>${m.relic ? '已解锁' : '购买'}</button></div>
      <div class="metarow"><b>指定初始护符</b><em>${CHARM_PRICE} 点</em><span>${m.charm ? '已选一个（再点一次取消）' : '只能选一个，开局自带；重生护符默认拥有'}</span></div>
      <div class="metarow wrap">${charmRow}</div>
      ${typeRows}`;
  }
}
const RELIC_KEY = 'ktp2_relic';
function startGold(st) {
  st.gold = st.relicPending ? 0 : 4;
}
function applyRelic(st) {
  try {
    const raw = localStorage.getItem(RELIC_KEY);
    if (!raw) return;
    const d = JSON.parse(raw);
    if (!d || !d.name) return;
    st.relicItem = blankRelic(d);
    st.relicPending = true;
  } catch (e) {}
}
function clearRelic(st) {
  try { localStorage.removeItem(RELIC_KEY); } catch (e) {}
  if (st) { st.relicPending = false; delete st.relicItem; }
}
let relicPickMode = 'death';
function openRelicPick(mode) {
  relicPickMode = mode || 'death';
  const list = (st.equipped || []).map((it, i) => it ? `<button class="relicrow" data-relicpick="${i}"><b>${it.name}</b><em>${it.desc || ''}</em></button>` : '').join('');
  document.getElementById('relicList').innerHTML = list || '<div class="invtip">没有可保留的装备</div>';
  document.getElementById('relicpick').classList.add('on');
}
function showCardTip(el, c) {
  removeCardTip();
  const hidden = isHiddenCard(c);
  const rows = hidden ? ['???', '翻面中：看不到点数与贴纸'] : [`${(SUIT[c.suit] || {}).cn || c.suit} · ${c.rank}`];
  if (!hidden) {
    if (c.bonus) rows.push(`点数 +${fmtNum(c.bonus)}`);
    if (c.mult) rows.push(`倍率 +${fmtNum(c.mult)}`);
    for (const t of c.stickers || []) {
      const inf = STICKER_INFO[t];
      if (inf) rows.push(`<b>${inf[0]}</b>：${inf[1]}${t === 'charge' && c.charge ? `（当前 +${c.charge}）` : ''}`);
    }
    if (c.ench) {
      const e = ENCHANT_INFO[c.ench];
      if (e) rows.push(`<b>${e[0]}</b>：${e[1]}`);
    }
    if (!(c.stickers || []).length && !c.ench && !c.bonus && !c.mult) rows.push('无改造 / 装饰 / 边框');
  }
  const tip = document.createElement('div');
  tip.className = 'cardtip';
  tip.innerHTML = rows.map((r, i) => `<div class="${i ? '' : 'first'}">${r}</div>`).join('');
  document.body.appendChild(tip);
  const rect = el.getBoundingClientRect();
  tip.style.left = Math.max(8, Math.min((window.innerWidth || 360) - 200, rect.left + rect.width / 2 - 96)) + 'px';
  tip.style.top = Math.max(8, rect.top - tip.offsetHeight - 8) + 'px';
  cardTipEl = tip;
  cardTipTimer = setTimeout(removeCardTip, 3000);
}

function heldTotal(h) {
  if (!h) return 0;
  let n = 0;
  for (const k of ['fourPlay', 'luckyGrow', 'stickerGrow', 'rank2', 'brokenGrow', 'refreshGrow', 'evenGrow', 'oddGrow']) n += h[k] || 0;
  if (h.bought) n += Object.values(h.bought).reduce((a, b2) => a + b2, 0);
  n += (h.boughtAny || 0) + (h.straightPlays || 0) + (h.typeUps || 0) + (h.cardsAdded || 0) + (h.scoredCount || 0);
  return Math.floor(n);
}
function valRequirement(it) {
  const ms = it.mods || [];
  const v = st.val || {};
  const suitCn = (SUIT[v.suit] || {}).cn || '未定';
  const typeName = (HAND_TYPES.find(h => h.key === v.type) || {}).name || '未定';
  for (const m of ms) if (m.valSuitX || m.valGold) return `本场花色：${suitCn}`;
  for (const m of ms) if (m.valTypeGold) return `本场牌型：${typeName}`;
  for (const m of ms) if (m.valRankGold) return `本场点数：${v.rank || '未定'}`;
  return '';
}
function decayNowText(it) {
  if (!it) return '';
  const ms = it.mods || [];
  const dec = ms.find(m => m.decay);
  if (dec) {
    const used = (it.g && it.g.usedPlays) || 0;
    const now = Math.max(0, dec.decay.base - dec.decay.step * used);
    return `当前：+${fmtNum(now)} 伤害（已出牌 ${used} 次）`;
  }
  if (it.decayMult) {
    const n = (it.g && it.g.battles) || 0;
    const now = Math.max(0, it.decayMult.start - it.decayMult.step * n);
    return `当前：+${fmtNum(now)} 倍率（已打 ${n} 场）`;
  }
  return '';
}
function posNowText(it) {
  if (!it) return '';
  const mods = it.mods || [];
  if (!mods.some(m => m.leftSell)) return '';
  const idx = (st.equipped || []).indexOf(it);
  let sum = 0;
  for (let i = 0; i < idx; i++) { const e = st.equipped[i]; if (e) sum += e.sell || 0; }
  return `当前：+${fmtNum(sum)} 倍率（左侧总售价 ${fmtNum(sum)}）`;
}
function growthNowText(it) {
  if (!it) return '';
  const hs = (it.g && it.g.held) || {};
  const hn = it.scope === 'held' ? heldNowOf(st, it) : null;
  const ms = it.mods || [];
  const parts = [];
  const fnum = x => (x > 0 && x < 1) ? x.toFixed(2).replace(/0+$/, '').replace(/\.$/, '') : fmtNum(x);
  const cnt = (m) => {
    if (it.scope === 'held') {
      if (m.bought) return (hs.bought || {})[m.bought] || 0;
      if (m.boughtAny) return (hn && hn.boughtAny) || hs.boughtAny || 0;
      if (m.luckyGrow) return hs.luckyGrow || 0;
      if (m.stickerGrow) return hs.stickerGrow || 0;
      if (m.brokenGrow) return hs.brokenGrow || 0;
      if (m.rank2Grow) return hs.rank2 || 0;
      if (m.fourPlay) return hs.fourPlay || 0;
      if (m.refreshGrow) return hs.refreshGrow || 0;
      return 0;
    }
    if (m.bought) return (st.bought || {})[m.bought] || 0;
    if (m.boughtAny) return Object.values(st.bought || {}).reduce((a, b2) => a + b2, 0);
    if (m.straightPlays) return st.straightPlays || 0;
    if (m.scoredCount) return st.scoredCards || 0;
    if (m.purpleX) return (st.equipped || []).filter(x => x && (x.tier === 'purple' || x.tier === 'gold')).length;
    if (m.deckOver) return Math.max(0, (st.deck || []).length - 54);
    if (m.steelCards) return (st.deck || []).filter(c => (c.stickers || []).indexOf('steel') >= 0).length;
    if (m.equipCount) return (st.equipped || []).filter(Boolean).length;
    if (m.emptySlots) return Math.max(0, maxSlots(st) - (st.equipped || []).filter(Boolean).length);
    if (m.goldPer) return Math.floor((st.gold || 0) / m.goldPer);
    if (m.goldPts) return st.gold || 0;
    if (m.perMissing) return Math.max(0, 54 - (st.deck || []).length);
    if (m.perDraw) return (st.drawPile || []).length;
    if (m.perRound) return st.rounds || 0;
    if (m.perPlay) return st.playsFloor || 0;
    if (m.handRankX) return (st.hand || []).filter(c => c.rank === m.handRankX).length;
    if (m.minCard) return Math.min(...(st.hand || []).map(c => c.rank === 'A' ? 10 : (c.value || 0)).concat([99]));
    return 0;
  };
  for (const m of ms) {
    const n = cnt(m);
    if (!n) continue;
    if (m.rank2Grow) parts.push(`+${fmtNum(m.rank2Grow * n)} 伤害`);
    else if (m.fourPlay) parts.push(`+${fmtNum(m.fourPlay * n)} 伤害`);
    else if (m.refreshGrow) parts.push(`+${fmtNum(m.refreshGrow * n)} 倍率`);
    else if (m.bought && m.chips) parts.push(`+${fmtNum(m.chips * n)} 伤害`);
    else if (m.bought && m.mult) parts.push(`+${fmtNum(m.mult * n)} 倍率`);
    else if (m.straightPlays) parts.push(`+${fmtNum(m.straightPlays * n)} 伤害`);
    else if (m.bought && m.xmult) parts.push(`×${(1 + m.xmult * n).toFixed(2)} 倍率`);
    else if (m.boughtAny) parts.push(`×${(1 + m.boughtAny * n).toFixed(2)} 倍率`);
    else if (m.luckyGrow) parts.push(`×${(1 + m.luckyGrow * n).toFixed(2)} 倍率`);
    else if (m.stickerGrow) parts.push(`×${(1 + m.stickerGrow * n).toFixed(2)} 倍率`);
    else if (m.brokenGrow) parts.push(`×${(1 + m.brokenGrow * n).toFixed(2)} 倍率`);
    else if (m.purpleX) parts.push(`×${(1 + m.purpleX * n).toFixed(2)} 倍率`);
    else if (m.deckOver) parts.push(`×${(1 + m.deckOver * n).toFixed(2)} 倍率`);
    else if (m.steelCards) parts.push(`+${fnum(m.steelCards * n)} 倍率`);
    else if (m.equipCount) parts.push(`+${fnum(m.equipCount * n)} 倍率`);
    else if (m.emptySlots) parts.push(`+${fnum(m.emptySlots * n)} 倍率`);
    else if (m.goldPer) parts.push(`+${fnum((m.mult || 0) * n)} 倍率`);
    else if (m.goldPts) parts.push(`+${fmtNum(m.goldPts * n)} 伤害（金币 ${fmtNum(n)}）`);
    else if (m.perMissing) parts.push(`+${fmtNum(m.perMissing * n)} 倍率（少 ${n} 张）`);
    else if (m.perDraw) parts.push(`+${fmtNum(m.perDraw * n)} 伤害（抽牌堆 ${n}）`);
    else if (m.perRound) parts.push(`+${fmtNum(m.perRound * n)} 伤害`);
    else if (m.perPlay) parts.push(`+${fmtNum(m.perPlay * n)} 伤害`);
    else if (m.handRankX) parts.push(`×${Math.pow(m.per, n).toFixed(2)} 倍率（${n} 张${m.handRankX}）`);
    else if (m.minCard) parts.push(`+${fmtNum(m.minCard * n)} 倍率`);
    else if (m.scoredCount) parts.push(`已计分 ${n} 张${n >= m.scoredCount ? '（已触发）' : `（还需 ${m.scoredCount - n}）`}`);
  }
  return parts.length ? `当前：${parts.join(' · ')}` : '';
}
function equipGrowthLevel(it) {
  if (!it) return 0;
  if (it.scope === 'held') { const hn2 = heldNowOf(st, it); return Math.max(heldTotal(it.g && it.g.held), (hn2 && hn2.boughtAny) || 0); }
  const ms = it.mods || [];
  let n = 0;
  for (const m of ms) {
    if (m.bought) n += (st.bought || {})[m.bought] || 0;
    if (m.boughtAny) n += Object.values(st.bought || {}).reduce((a, b2) => a + b2, 0);
    if (m.straightPlays) n += st.straightPlays || 0;
    if (m.scoredCount) n += st.scoredCards || 0;
    if (m.typeUps) n += st.typeUps || 0;
    if (m.cardsAdded) n += st.cardsAdded || 0;
  }
  return Math.floor(n);
}
function equipScope(it) {
  if (it.scope === 'held') return '持有时';
  if (it.scope === 'battle') return '战斗内';
  const ms = it.mods || [];
  const battle = ms.some(m => m.perPlay || m.perRound || m.decay || m.random || m.luckyX);
  const growBattle = it.grow && (it.grow === 'grow' || it.grow === 'decay');
  if (battle || growBattle || it.decayMult) return '战斗内';
  // 累计型计数器（整局保留的成长）
  const GROW_KEYS = ['bought', 'boughtAny', 'typeUps', 'cardsAdded', 'straightPlays', 'scoredCount'];
  if (ms.some(m => GROW_KEYS.some(k => m[k] != null))) return '全局';
  // 战斗结束类（涨金币/涨售价，收益整局保留）
  if (it.endGold || it.endSelfSell || it.endAllSell || it.sellOnAtk) return '全局';
  // 其余（按牌、牌型条件、金币/牌库/空槽等实时状态）都算即时
  return '即时';
}
function showEquipTip(el, it) {
  removeCardTip();
  const tierCn = { blue: '蓝', purple: '紫', gold: '金' };
  const rows = [`${it.name} · ${tierCn[it.tier] || '紫'}`, `售价 ${it.sell || 1} 金`];
  if (it.desc) rows.push(it.desc);
  const req = valRequirement(it);
  if (req) rows.push(`<b>${req}</b>`);
  const DECO_INFO = {
    d_e_atk: ['攻击锻造', '装备伤害 +50'],
    d_e_mult: ['魔力锻造', '装备倍率 +8'],
    d_e_prism: ['棱彩锻造', '装备最终倍率 ×1.5'],
    d_e_slot: ['负重锻造', '装备槽 +1，并绑定该装备'],
  };
  if (it.deco && DECO_INFO[it.deco]) rows.push(`<b>${DECO_INFO[it.deco][0]}</b>：${DECO_INFO[it.deco][1]}`);
  if (it.slotBonus) rows.push(`负重附魔：装备槽 +${it.slotBonus}（已绑定）`);
  rows.push(`成长范围：${equipScope(it)}${equipGrowthLevel(it) ? ` · 成长等级 Lv.${equipGrowthLevel(it)}` : ''}`);
  const gnow = growthNowText(it);
  if (gnow) rows.push(`<b>${gnow}</b>`);
  const pnow = posNowText(it);
  if (pnow) rows.push(`<b>${pnow}</b>`);
  const dnow = decayNowText(it);
  if (dnow) rows.push(`<b>${dnow}</b>`);
  if (it.grow) rows.push(growText(it));
  const tip = document.createElement('div');
  tip.className = 'cardtip equip';
  tip.innerHTML = rows.map(r => `<div class="${r === rows[0] ? 'first' : ''}">${r}</div>`).join('');
  document.body.appendChild(tip);
  const r = el.getBoundingClientRect();
  tip.style.left = Math.max(8, Math.min((window.innerWidth || 360) - 188, r.left + r.width / 2 - 90)) + 'px';
  tip.style.top = Math.max(8, r.top - tip.offsetHeight - 8) + 'px';
  cardTipEl = tip;
  cardTipTimer = setTimeout(removeCardTip, 2600);
}
function drawInAnimation(handBefore) {
  if (animMode === 'off') return;
  const prev = new Set(handBefore);
  const deckEl = document.getElementById('fdeck');
  const dr = deckEl ? deckEl.getBoundingClientRect() : { left: window.innerWidth - 40, top: window.innerHeight - 40 };
  const fresh = [...document.querySelectorAll('#hand .card')].filter(el => !prev.has(el.dataset.card));
  fresh.forEach((el, i) => {
    const r = el.getBoundingClientRect();
    const dx = dr.left - r.left, dy = dr.top - r.top;
    if (el.animate) {
      el.animate([
        { transform: `translate(${dx}px, ${dy}px) scale(.4)`, opacity: 0 },
        { transform: 'none', opacity: 1 },
      ], { duration: animMode === 'ultra' ? 180 : animMode === 'fast' ? 280 : 380, delay: i * 60, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'backwards' });
    } else {
      el.classList.add('drawin');
    }
  });
}
function escapeHtml(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
function openCodex(kind) {
  const tierCn = { blue: '蓝', purple: '紫', gold: '金' };
  const title = document.getElementById('codexTitle');
  const body = document.getElementById('codexBody');
  if (kind === 'charm') {
    title.textContent = `护符图鉴（${CHARMS.length}）`;
    body.innerHTML = CHARMS.map(c => `<div class="codexrow"><b>${c.name}</b>${c.unique ? '<em class="cx">唯一</em>' : '<em class="cx">可重复</em>'}<span>${escapeHtml(c.desc)}</span></div>`).join('');
  } else {
    title.textContent = `装备图鉴（${SPECIAL_EQUIPS.length}）`;
    const order = { gold: 0, purple: 1, blue: 2 };
    const list = SPECIAL_EQUIPS.slice().sort((a, b) => (order[a.tier] - order[b.tier]) || a.name.localeCompare(b.name));
    body.innerHTML = list.map(e => `<div class="codexrow"><b>${e.name}</b><em class="ct ${e.tier}">${tierCn[e.tier] || '紫'}</em><em class="cx">${equipScope(e)}</em><span>${escapeHtml(e.desc || '')}</span></div>`).join('');
  }
  document.getElementById('codex').classList.add('on');
}
function openCharmList() {
  const owned = st.charms || [];
  const body = document.getElementById('charmBody');
  body.innerHTML = CHARMS.map(c => {
    const n = owned.filter(x => x === c.id).length;
    return `<div class="codexrow"><b>${c.name}</b><em class="cx">${n ? '已有 ' + n : ''}</em>
      <button class="mini" data-addcharm="${c.id}">添加</button>
      ${n ? `<button class="mini" data-delcharm="${c.id}">移除</button>` : ''}
      <span>${escapeHtml(c.desc)}</span></div>`;
  }).join('');
  document.getElementById('charmlist').classList.add('on');
}
function openLogPanel() {
  const list = (st.log || []).slice(0, 30).map((x, i) => `<div class="logitem"><span>${i + 1}</span><em>${x}</em></div>`).join('') || '<div class="dline empty">还没有记录</div>';
  document.getElementById('logList').innerHTML = list;
  document.getElementById('logpanel').classList.add('on');
}
function openShopInfo() {
  document.getElementById('shopinfoBody').innerHTML = shopCatalogHtml();
  document.getElementById('shopinfo').classList.add('on');
}
let deSel = [];
function deckOpsHtml() {
  const mods = MODS.map(m => `<option value="mod:${m.id}">改造 · ${m.name}</option>`).join('');
  const decos = DECOS.filter(d => d.target === 'card').map(d => `<option value="deco:${d.id}">装饰 · ${d.name}</option>`).join('');
  return `<option value="del">销毁所选（移出牌库）</option>${mods}${decos}`;
}
function deSelectFiltered() {
  const fs1 = document.getElementById('deFilterSuit');
  const fr1 = document.getElementById('deFilterRank');
  const suit = fs1 ? fs1.value : '';
  const rank = fr1 ? fr1.value : '';
  deSel = st.deck.filter(c => (!suit || c.suit === suit) && (!rank || c.rank === rank)).map(c => c.uid);
  renderDeckEdit();
  toast(`已选中 ${deSel.length} 张`);
}
function updateDeHint() {
  document.getElementById('deHint').textContent = `已选 ${deSel.length} 张 · 牌库 ${st.deck.length} 张`;
}
function renderDeckEdit() {
  // 按元素分组、组内按点数从大到小，跟「背包 → 完整牌库」一致
  const suitOrder = Object.fromEntries(SUITS.map((s, i) => [s.id, i]));
  const rankOrder = Object.fromEntries(RANK_ORDER.map((r, i) => [r, i]));
  const groups = {};
  for (const c of st.deck) (groups[c.suit] = groups[c.suit] || []).push(c);
  let html = '';
  for (const su of SUITS) {
    const g = (groups[su.id] || []).slice().sort((a, b) =>
      (rankOrder[a.rank] ?? 99) - (rankOrder[b.rank] ?? 99) || (b.value - a.value));
    if (!g.length) continue;
    html += `<div class="dsuit">${su.cn} · ${g.length} 张</div>`;
    html += g.map(c => cardHtml(c, deSel.includes(c.uid), 'decard', true)).join('');
  }
  document.getElementById('deCards').innerHTML = html;
  updateDeHint();
}
function openDeckEdit() {
  deSel = [];
  document.getElementById('dev').classList.remove('on');
  document.getElementById('deSuit').innerHTML = SUITS.map(s => `<option value="${s.id}">${s.cn}</option>`).join('');
  const fs2 = document.getElementById('deFilterSuit');
  if (fs2) fs2.innerHTML = '<option value="">全部花色</option>' + SUITS.map(s => `<option value="${s.id}">${s.cn}</option>`).join('');
  const fr2 = document.getElementById('deFilterRank');
  if (fr2) fr2.innerHTML = '<option value="">全部点数</option>' + ['A','9','8','7','6','5','4','3','2'].map(r => `<option value="${r}">${r}</option>`).join('');
  document.getElementById('deRank').innerHTML = ['2', '3', '4', '5', '6', '7', '8', '9', 'A'].map(r => `<option value="${r}">${r}</option>`).join('');
  renderDeckEdit();
  document.getElementById('deckedit').classList.add('on');
}
function addDeckCard() {
  const suit = document.getElementById('deSuit').value;
  const rank = document.getElementById('deRank').value;
  const c = makeCard(suit, rank);
  st.deck.push(c);
  if (st.drawPile) st.drawPile.push(c);
  renderDeckEdit();
  toast(`已加入 ${SUIT[suit].cn}${rank}，牌库 ${st.deck.length} 张`);
}
function applyDeckEdit() {
  if (!deSel.length) { toast('先点牌选择'); return; }
  const op = document.getElementById('deOp').value;
  const cards = deSel.map(u => st.deck.find(c => c.uid === u)).filter(Boolean);
  if (cards.length !== deSel.length) { toast('有牌已不在牌库'); return; }
  if (op === 'del') {
    const ids = new Set(deSel);
    st.deck = st.deck.filter(c => !ids.has(c.uid));
    st.hand = st.hand.filter(c => !ids.has(c.uid));
    st.drawPile = st.drawPile.filter(c => !ids.has(c.uid));
    st.discardPile = st.discardPile.filter(c => !ids.has(c.uid));
    toast(`已销毁 ${cards.length} 张`);
  } else if (op.indexOf('mod:') === 0) {
    const mod = MODS.find(m => 'mod:' + m.id === op);
    if (mod.id === 'm_copy' && cards.length !== 2) { toast('手牌复制需要选 2 张'); return; }

    applyMod(st, mod, cards);
    toast(`改造：${mod.name} × ${cards.length}`);
  } else {
    const deco = DECOS.find(d => 'deco:' + d.id === op);
    applyDeco(st, deco, cards);
    toast(`装饰：${deco.name} × ${cards.length}`);
  }
  deSel = [];
  renderDeckEdit();
  render();
}
let eqSlotSel = 0;
function renderEqSlots() {
  const n = maxSlots(st);
  if (eqSlotSel >= n) eqSlotSel = n - 1;
  document.getElementById('eqSlots').innerHTML = Array.from({ length: n }, (_, i) => {
    const it = (st.equipped || [])[i];
    return `<button class="deqslot ${eqSlotSel === i ? 'sel' : ''}" data-eqslot="${i}">槽${i + 1}<br>${it ? it.name : '空'}</button>`;
  }).join('');
}
function eqListHtml() {
  const sp = SPECIAL_EQUIPS.map(e => `<button class="deqbtn" data-eqpick="sp:${e.id}" title="${e.desc}">${e.name}</button>`).join('');
  const dbox = { d_e_atk: '4', d_e_mult: '5', d_e_prism: 'transmogrify', d_e_slot: '7' };
  const deco = DECOS.filter(d => d.target === 'equip').map(d => `<button class="deqbtn" data-eqdeco="${d.id}" title="${d.desc}"><img class="decoframe" src="assets/ui/box_quality_${dbox[d.id]}.png" alt="">${d.name}</button>`).join('');
  return `<div class="deqrow"><b>装备饰品</b>${deco}</div><div class="deqrow"><b>操作</b><button class="deqbtn" id="eqResetAll">重置全部装备（含负重附魔）</button></div><div class="deqrow"><b>新装备</b>${sp}</div>`;
}
function openEqList() {
  document.getElementById('dev').classList.remove('on');
  renderEqSlots();
  document.getElementById('eqBody').innerHTML = eqListHtml();
  document.getElementById('eqlist').classList.add('on');
}
function pickEquip(key) {
  let item = null;
  if (key.indexOf('sp:') === 0) {
    const e = SPECIAL_EQUIPS.find(x => 'sp:' + x.id === key);
    if (e) item = Object.assign({}, e, { id: e.id + '_' + Date.now(), g: {} });
  } else if (key.indexOf('grow:') === 0) {
    const g = GROW.find(x => 'grow:' + x.id === key);
    if (g) item = makeEquip(g.part, 'dark', null, Math.random, g.id);
  } else {
    const p = key.split(':');
    let setId = null;
    if (p[2] === 'set') { const s = SETS.find(x => x.parts.includes(p[1])); setId = s ? s.id : null; }
    item = makeEquip(p[1], setId ? 'set' : p[2], setId);
  }
  if (!item) return;
  st.equipped = st.equipped || [];
  while (st.equipped.length < maxSlots(st)) st.equipped.push(null);
  snapshotHeld(st, item);
  st.equipped[eqSlotSel] = item;
  renderEqSlots();
  render();
  toast(`${item.name} → 槽${eqSlotSel + 1}`);
}


const HT_ORIG = HAND_TYPES.map(h => ({ key: h.key, chips: h.chips, mult: h.mult, up: h.up.slice() }));
function htSaved() { try { return JSON.parse(localStorage.getItem('ktp2_ht') || 'null'); } catch (e) { return null; } }
function applyHtTable(data) {
  if (!data) return;
  for (const h of HAND_TYPES) {
    const d = data[h.key];
    if (!d) continue;
    if (d.chips != null) h.chips = d.chips;
    if (d.mult != null) h.mult = d.mult;
    if (d.up) h.up = [Number(d.up[0]) || 0, Number(d.up[1]) || 0];
  }
}
function restoreHtDefaults() {
  for (const o of HT_ORIG) {
    const h = HAND_TYPES.find(x => x.key === o.key);
    h.chips = o.chips; h.mult = o.mult; h.up = o.up.slice();
  }
}
function htRowsHtml() {
  const head = `<div class="htrow hthead"><span>牌型</span><span>等级</span><span>基础点</span><span>基础倍</span><span>每级点</span><span>每级倍</span></div>`;
  const rows = HAND_TYPES.map(h => {
    const lv = (st.types[h.key] || { level: 1 }).level;
    return `<div class="htrow" data-htkey="${h.key}">
      <span class="htname">${h.name}</span>
      <input data-ht="level" type="number" inputmode="numeric" value="${lv}">
      <input data-ht="chips" type="number" inputmode="numeric" value="${h.chips}">
      <input data-ht="mult" type="number" inputmode="numeric" value="${h.mult}">
      <input data-ht="up0" type="number" inputmode="numeric" value="${h.up[0]}">
      <input data-ht="up1" type="number" inputmode="numeric" value="${h.up[1]}">
    </div>`;
  }).join('');
  return head + rows;
}
function openHtEdit() {
  document.getElementById('dev').classList.remove('on');
  document.getElementById('htBody').innerHTML = htRowsHtml();
  document.getElementById('htedit').classList.add('on');
}
function collectHt() {
  const out = {};
  document.querySelectorAll('#htBody .htrow[data-htkey]').forEach(row => {
    const key = row.dataset.htkey;
    const num = f => { const el = row.querySelector(`[data-ht="${f}"]`); const n = Math.floor(Number(el.value)); return Number.isFinite(n) ? Math.max(0, n) : 0; };
    out[key] = { level: Math.max(1, num('level')), chips: num('chips'), mult: num('mult'), up0: num('up0'), up1: num('up1') };
  });
  return out;
}
function applyHtEdit(persist) {
  const d = collectHt();
  const save = {};
  for (const key in d) {
    const o = d[key];
    const h = HAND_TYPES.find(x => x.key === key);
    if (!h) continue;
    h.chips = o.chips; h.mult = o.mult; h.up = [o.up0, o.up1];
    st.types[key] = Object.assign({}, st.types[key], { level: o.level });
    save[key] = { chips: o.chips, mult: o.mult, up: [o.up0, o.up1] };
  }
  if (persist) { try { localStorage.setItem('ktp2_ht', JSON.stringify(save)); } catch (e) {} }
  render();
  document.getElementById('htBody').innerHTML = htRowsHtml();
  toast(persist ? '已保存牌型数值' : '已应用');
}
function resetHtEdit() {
  try { localStorage.removeItem('ktp2_ht'); } catch (e) {}
  restoreHtDefaults();
  document.getElementById('htBody').innerHTML = htRowsHtml();
  render();
  toast('已还原默认牌型数值');
}
applyHtTable(htSaved());

function equipBox(it) {
  if (!it) return '1';
  if (it.slotBonus) return '7';
  if (it.extra && it.extra.xmult) return 'transmogrify';
  if (it.extra && it.extra.mult) return '5';
  if (it.extra && it.extra.pts) return '4';
  return String(TIER_BOX[it.tier] || 2);
}
function render() {
  $('#hud').innerHTML = `<img class="coinicon" src="assets/ui/coin.png" alt="金币"><b class="hudgold" title="${st.gold} 金币">${fmtNum(st.gold)}</b>
    <span class="hact"><button class="mini hbtn" id="rankOpen">${btnInner('排行', 'assets/ui/btn_rank.png')}</button><button class="mini hbtn" id="bagBtn">${btnInner('背包', 'assets/ui/btn_package.png')}</button><button class="mini hbtn" id="setBtn">${btnInner('设置', 'assets/ui/btn_set.png')}</button><button class="mini hbtn" id="helpBtn">${btnInner('提示', 'assets/ui/btn_help.png')}</button><button class="mini hbtn" id="restart">${btnInner('重开', 'assets/ui/btn_restart.png')}</button></span>`;
  const e = st.enemy || { name: '', hp: 0, maxHp: 1, kind: 'normal' };
  if (e.maxHp > 0 && e.hp > e.maxHp) e.hp = e.maxHp;
  $('#bname').textContent = 'Lv.' + ((st.cycle - 1) * 12 + st.floor) + ' · ' + (e.kind === 'boss' ? 'BOSS · ' : e.kind === 'elite' ? '精英 · ' : '') + e.name;
  const wb = document.getElementById('bweak');
  if (wb) {
    const res = (e.resist || []).map(r => `<img class="rdef" src="assets/ui/el_${r}_def.png" alt="">`).join('');
    wb.innerHTML = (e.weak ? `弱点 <img class="wdef" src="assets/ui/el_${e.weak}.png" alt="">` : '弱点 无') + (res ? ` <span class="rlbl">抗性</span>${res}` : '');
    wb.style.display = 'inline-flex';
  }
  const bf = document.getElementById('bfield');
  if (bf) { const ft = st.field && st.field.text ? st.field.text : ''; bf.textContent = ft; bf.style.display = ft ? 'block' : 'none'; }
  const acts = document.getElementById('bacts');
  if (acts) acts.style.display = 'flex';
  const fightB = document.getElementById('fightBtn');
  if (fightB) fightB.style.display = st.phase === 'idle' ? '' : 'none';
  const sb2 = document.getElementById('shopBtn2');
  if (sb2) {
    const showShop = st.phase === 'idle' && !(st.cycle === 1 && st.floor === 1);
    sb2.style.display = showShop ? '' : 'none';
    sb2.classList.toggle('pulse', showShop);
  }
  $('#bhpnum').textContent = fmtNum(Math.max(0, e.hp)) + ' / ' + fmtNum(e.maxHp);
  $('#bhpfill').style.width = Math.max(0, Math.min(100, e.hp / e.maxHp * 100)) + '%';
  $('#enemy').className = st.phase === 'idle' ? 'idle' : '';
  $('#enemy').innerHTML = `<div class="mstrip one" data-mon="0">${e.icon ? `<img class="msolo" src="${e.icon}" alt="${e.name}">` : ''}<em class="msname">${e.name}</em></div>`;

  const eqs = st.equipped || [];
  const eqb = [];
  const nSlot = maxSlots(st);
  for (let i = 0; i < nSlot; i++) {
    const it = eqs[i] || null;
    const broken = !!(st.field && st.field.kind === 'hades' && st.hadesIdx === i);
    const box = equipBox(it);
    const bg = ` style="background-image:url(assets/ui/box_quality_${box}.png)"`;
    const glv = it ? equipGrowthLevel(it) : 0;
    eqb.push(`<button class="eslot5 ${st.eqSel === i ? 'sel' : ''} ${broken ? 'broken' : ''} ${it ? 'filled' : 'emptybox'} n${nSlot}" data-eq="${i}"${bg}>${it ? `${broken ? '✕' : ''}${it.name}${glv ? `<i class="glv">Lv.${glv}</i>` : ''}` : '空'}</button>`);
  }
  $('#equipbar').innerHTML = eqb.join('');

  const hand = st.hand || [];
  if (st.phase === 'battle' && st.field && st.field.kind === 'forceSelect' && st.forcedUid && hand.some(c => c.uid === st.forcedUid) && !st.selected.includes(st.forcedUid)) st.selected.push(st.forcedUid);
  $('#hand').classList.toggle('compact', handCompact);
  $('#hand').style.setProperty('--n', Math.max(1, Math.min(8, hand.length)));
  const handSel = (st.phase === 'shop' && st.shopPick && st.shopPick.stage === 'cards') ? st.shopPick.chosen : st.selected;
  $('#hand').innerHTML = hand.map(c => cardHtml(c, handSel.includes(c.uid), 'card')).join('');

  let score = '<span class="idle">牌型点数 × 倍率 × 弱点倍率 × 回收倍率 = 伤害</span>';
  if (st.selected.length) {
    const cards = hand.filter(c => st.selected.includes(c.uid) && !isHiddenCard(c));
    const pvSetup = eqScoreSetup(st, cards);
    const pvOpts = {
      level: (st.types && st.types[HT_KEY(cards)] && st.types[HT_KEY(cards)].level) || 1,
      itemMods: pvSetup.itemMods,
      ctx: pvSetup.ctx,
      banSuit: st.field && st.field.kind === 'ban' ? st.field.suit : null,
      hand,
      multAdd: equipStats(st).mult,
      typeMult: equipStats(st).typeMult,
      recycle: (st.floorRecycle || 0) + (equipStats(st).recycle || 0),
      excludeNow: !autoRec,
      weakSuit: st.enemy && st.enemy.weak,
      resist: (st.enemy && st.enemy.resist) || [],
      pts: equipStats(st).pts,
      weakPts: equipStats(st).weakPts,
      weakMult: equipStats(st).weakMult,
      eqXmult: equipStats(st).xmult,
      allScore: equipStats(st).allScore,
      autoRate: 1,
    };
    const pvTrace = [];
    pvOpts.trace = pvTrace;
    const rMin = scoreHand(cards, Object.assign({}, pvOpts, { rnd: () => 0.99999, trace: [] }));
    const rMax = scoreHand(cards, Object.assign({}, pvOpts, { rnd: () => 0.00001 }));
    const eqParts = pvTrace.filter(t => t.t === 'equip').map(t => {
      const isMul = t.kind === 'mul';
      const ratio = t.xBefore ? t.xAfter / t.xBefore : t.xAfter;
      const val = isMul ? `×${ratio.toFixed(2).replace(/0$/, '')}` : (t.dChips ? `+${fmtNum(t.dChips)}` : `+${fmtNum(t.dMult)}`);
      return `${t.src}${isMul ? '乘' : '加'}${val}`;
    });
    const r = rMax;
    const blk = fieldBlockMsg(cards);
    const lo = rMin.total, hi = rMax.total;
    const range = lo !== hi ? `<span class="prange">参考</span> <b class="v">${fmtNum(lo)}–${fmtNum(hi)}</b>` : `<b class="v">${fmtNum(hi)}</b>`;
    const partsLine = eqParts.length ? `<span class="eqparts">${eqParts.join(' · ')}</span>` : '';
    score = blk ? `<span class="blocked">${blk}</span>`
      : `${r.name}Lv.${r.level} · ${fmtNum(r.chips)}×${fmtNum(r.mult)}${r.xmult > 1 ? '×' + r.xmult.toFixed(1) : ''} = ${range}${partsLine}`;
  }
  const scoreEl = $('#score');
  scoreEl.innerHTML = score;
  scoreEl.style.display = st.phase === 'idle' ? 'none' : 'flex';

  if (st.log && st.log.length > 30) st.log.length = 30;
  $('#frounds').textContent = st.rounds;
  const roundKey = st.cycle + '-' + st.floor;
  if (st.rounds === 1 && st.phase !== 'victory' && st.phase !== 'dead' && lastRoundWarn !== roundKey) {
    lastRoundWarn = roundKey;
    toast('最后一回合！');
  }
  $('#fplays').textContent = st.playsLeft;
  $('#fswaps').textContent = st.swapsLeft == null ? CFG.SWAPS : st.swapsLeft;
  $('#fdeck').textContent = `${st.drawPile.length}/${st.deck.length}`;
  $('#logbox').innerHTML = `<div class="logline">${(st.log || [])[0] || ''}</div><button class="mini" id="logOpen">打开记录</button>`;

  { const v0 = document.getElementById('victory'); if (v0) v0.classList.toggle('on', st.phase === 'victory'); }
  const inShop = st.phase === 'shop';
  document.body.classList.toggle('shopmode', inShop);
  const cardPick = inShop && st.shopPick && st.shopPick.stage === 'cards';
  document.body.classList.toggle('cardpick', !!cardPick);
  const shopEl = document.getElementById('shop');
  if (shopEl) { shopEl.classList.remove('on'); shopEl.innerHTML = ''; }
  if (inShop) {
    let full = '';
    try { full = shopHtml(); }
    catch (err) {
      document.getElementById('enemy').className = 'shopmode';
      document.getElementById('enemy').innerHTML = `<div class="empty">商店渲染失败：${err.message}</div>`;
      document.body.classList.add('shopmode');
      return;
    }
    shopEl.innerHTML = full;
    shopEl.classList.add('on');
    document.body.classList.add('shopmode');
    return;
  } else {
    document.querySelector('.toolbar').innerHTML = TOOLBAR_HTML;
    const hm = document.getElementById('handMode'); if (hm) hm.textContent = handCompact ? '一行' : '完整';
    $('#sortRank').classList.toggle('on', st.sortMode === 'rank');
    $('#sortSuit').classList.toggle('on', st.sortMode === 'suit');
    const battle2 = st.phase === 'battle';
    $('#sortRank').disabled = !battle2;
    $('#sortSuit').disabled = !battle2;
    $('#hint').disabled = !battle2 || !hintOn;
    $('#play').disabled = !battle2 || !st.selected.length;
    const swb = document.getElementById('swapBtn'); if (swb) swb.disabled = !battle2 || !st.swapsLeft || !st.selected.length;
  }
  const deadEl = document.getElementById('dead');
  if (deadEl) deadEl.classList.toggle('on', st.phase === 'dead');
  if (st.phase === 'dead' && !st.runSubmitted) { st.runSubmitted = true; try { submitScore(false, true); } catch (e) {} }
  const vic = document.getElementById('victory');
  vic.classList.toggle('on', st.phase === 'victory');
  if (st.phase === 'victory' && st.victory) {
    document.getElementById('victoryBox').innerHTML = `
      <h3 class="vwin">挑战胜利</h3>
      <div class="ibody">
        <div class="irow">金币 +${st.victory.base}</div>
        <div class="irow">剩余回合 ${st.victory.rounds} · 金币 +${st.victory.roundGold}</div>
        ${st.victory.interest ? `<div class="irow">利滚利 · 金币 +${st.victory.interest}</div>` : ''}
        ${st.victory.up ? `<div class="irow">升级边框：${st.victory.up.name} → Lv.${st.victory.up.level}</div>` : ''}
      </div>
      <button class="big ok" id="goShop">继续</button>`;
  }
  $('#setBtn').disabled = false;
  try { const hc = document.querySelector('#hand .card'); if (hc) { const w = hc.getBoundingClientRect().width; if (w > 0) document.documentElement.style.setProperty('--handw', w + 'px'); } } catch (e) {}
  try { st.maxGold = Math.max(st.maxGold || 0, st.gold || 0); st.maxFloorReached = Math.max(st.maxFloorReached || 0, (st.cycle - 1) * 12 + st.floor); checkAchievements(st); } catch (e) {}
  try {
    const be = document.getElementById('sBest');
    if (be) { const bst = playerBest(); be.textContent = (bst.hit || bst.floor) ? `我的最高记录：${fmtNum(bst.hit)} 伤害 · 第 ${bst.floor} 层` : ''; }
  } catch (e) {}
  saveNow();
}

function HT_KEY(cards) { try { return evaluateHand(cards).key; } catch (e) { return 'high'; } }
let logOpen = false;
let lastRoundWarn = '';

const toast = msg => {
  const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg;
  document.body.appendChild(t); setTimeout(() => t.remove(), 1600);
};
let lpTimer = null, lpFired = false;
document.addEventListener('pointerdown', ev => {
  const card = ev.target.closest('#hand [data-card], #shop [data-card]');
  if (!card) return;
  lpFired = false;
  lpTimer = setTimeout(() => {
    lpFired = true;
    const uid = card.dataset.card;
    const c = (st.hand || []).find(x => String(x.uid) === uid) || (st.deck || []).find(x => String(x.uid) === uid);
    if (c) showCardDetail(c);
  }, 450);
});
['pointerup','pointercancel','pointerleave'].forEach(t => document.addEventListener(t, () => { if (lpTimer) { clearTimeout(lpTimer); lpTimer = null; } }));
// 每次点击后立即落档，保证刷新回到最后一步操作
document.addEventListener('toggle', ev => {
  const d = ev.target;
  if (!d || d.tagName !== 'DETAILS' || !d.classList.contains('sgrp') || !d.open) return;
  document.querySelectorAll('#settings details.sgrp').forEach(o => { if (o !== d && o.open) o.open = false; });
}, true);
document.addEventListener('input', ev => {
  if (ev.target && ev.target.id === 'sfxVol') {
    masterVol = Number(ev.target.value) || 0;
    localStorage.setItem('ktp2_vol', String(masterVol));
    syncVolUI();
    applyMasterVol();
  }
});
document.addEventListener('click', () => { setTimeout(() => { try { saveNow(); } catch (e) {} }, 0); });
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') try { saveNow(); } catch (e) {} });
window.addEventListener('pagehide', () => { try { saveNow(); } catch (e) {} });
document.addEventListener('click', ev => {
  const sm = ev.target.closest && ev.target.closest('#settings details.sgrp > summary');
  if (sm) { setTimeout(() => { document.querySelectorAll('#settings details.sgrp').forEach(o => { if (o !== sm.parentElement && o.open) o.open = false; }); }, 0); }
  if (lpFired) { lpFired = false; return; }
  if (ev.target.id === 'shopBtn' || ev.target.id === 'shopIdle') { if (st.phase === 'battle') return; if (st.cycle === 1 && st.floor === 1) { toast('通关第 1 层后解锁商店'); return; } openShop(st); render(); return; }
  if (ev.target.id === 'goShop') {
    st.victory = null;
    const nr = nextFloor(st);
    if (nr && nr.done) {
      st.phase = 'idle';
      clearSave();
      render();
      showStart(null);
      alert('恭喜通关普通模式 120 层！无尽模式已解锁');
      return;
    }
    if (autoShopOn) openShop(st);
    render();
    return;
  }
  if (ev.target.id === 'rankOpen') { refreshPname(); document.getElementById('rankpanel').classList.add('on'); return; }
  if (ev.target.id === 'rankClose') { document.getElementById('rankpanel').classList.remove('on'); return; }
  if (ev.target.id === 'bagBtn' || ev.target.id === 'shopBag') { openBag(); return; }
  const bt = ev.target.closest('[data-bagtab]');
  if (bt) { bagTab = bt.dataset.bagtab; openBag(); return; }
  if (ev.target.id === 'bagClose') { document.getElementById('bag').classList.remove('on'); return; }
  if (ev.target.id === 'bagSwap') { bagView = bagView === 'cur' ? 'all' : 'cur'; openBag(); return; }
  if (ev.target.id === 'gear') { openShopInfo(); return; }
  if (ev.target.id === 'shopinfoClose') { document.getElementById('shopinfo').classList.remove('on'); return; }
  if (ev.target.id === 'dvDeck') { openDeckEdit(); return; }
  if (ev.target.id === 'deAdd') { addDeckCard(); return; }
  if (ev.target.id === 'deSelectAll') { deSelectFiltered(); return; }
  if (ev.target.id === 'deClearSel') { deSel = []; renderDeckEdit(); return; }
  if (ev.target.id === 'dvHt') { openHtEdit(); return; }
  if (ev.target.id === 'htApply') { applyHtEdit(false); return; }
  if (ev.target.id === 'htSave') { applyHtEdit(true); return; }
  if (ev.target.id === 'htReset') { resetHtEdit(); return; }
  if (ev.target.id === 'htClose') { document.getElementById('htedit').classList.remove('on'); document.getElementById('dev').classList.add('on'); return; }
  if (ev.target.id === 'dvEq') { openEqList(); return; }
  if (ev.target.id === 'deClose') { document.getElementById('deckedit').classList.remove('on'); document.getElementById('dev').classList.add('on'); return; }
  if (ev.target.id === 'deApply') { applyDeckEdit(); return; }
  if (ev.target.id === 'eqClose') { document.getElementById('eqlist').classList.remove('on'); document.getElementById('dev').classList.add('on'); return; }
  const dec = ev.target.closest('[data-decard]');
  if (dec) {
    const uid = dec.dataset.decard;
    const i = deSel.indexOf(uid);
    if (i >= 0) { deSel.splice(i, 1); dec.classList.remove('on'); }
    else { deSel.push(uid); dec.classList.add('on'); }
    updateDeHint();
    return;
  }
  const eqs2 = ev.target.closest('[data-eqslot]');
  if (eqs2) { eqSlotSel = Number(eqs2.dataset.eqslot); renderEqSlots(); return; }
  const eqp = ev.target.closest('[data-eqpick]');
  if (eqp) { pickEquip(eqp.dataset.eqpick); return; }
  if (ev.target.id === 'eqResetAll') {
    if (!confirm('清空当前所有装备（包括负重附魔）？')) return;
    st.equipped = [];
    st.eqSel = null;
    eqSlotSel = 0;
    renderEqSlots();
    render();
    toast('已清空全部装备');
    return;
  }
  const eqd = ev.target.closest('[data-eqdeco]');
  if (eqd) {
    const target = (st.equipped || [])[eqSlotSel];
    if (!target) { toast('先选一个已装备的槽位'); return; }
    const deco = DECOS.find(d => d.id === eqd.dataset.eqdeco);
    const rr = applyEquipDeco(deco, target);
    if (!rr.ok) { toast(rr.msg); return; }
    renderEqSlots(); render();
    toast(`${deco.name} → ${target.name}`);
    return;
  }
  if (ev.target.id === 'devBtn') { openDev(); return; }
  if (ev.target.id === 'devUnlock') { tryDevUnlock(); return; }
  if (ev.target.id === 'devGateClose') { document.getElementById('dev').classList.remove('on'); return; }
  if (ev.target.id === 'dvClose') { document.getElementById('dev').classList.remove('on'); return; }
  if (ev.target.id === 'dvFieldApply') {
    const id = document.getElementById('dvField').value;
    st.field = id ? buildField(id) : null;
    const suitPick = document.getElementById('dvSuit');
    if (st.field && suitPick && (st.field.kind === 'ban' || st.field.kind === 'meme')) {
      const su = SUITS.find(x => x.id === suitPick.value);
      if (su) {
        st.field.suit = su.id;
        st.field.text = st.field.kind === 'ban'
          ? `${su.cn}禁令：${su.cn}牌打出时不记分`
          : `${su.cn}迷因：${su.cn}牌翻面，看不到点数`;
      }
    }
    refreshFieldState(st);
    if (st.field && st.field.kind === 'gamble') st.rounds = 1;
    render();
    toast(st.field ? `场地：${st.field.text}` : '已清除场地');
    return;
  }
  if (ev.target.id === 'dvApply') { const d = readDev(); if (!d) return; applyDev(d); render(); toast('已应用'); return; }
  if (ev.target.id === 'dvSave') { const d = readDev(); if (!d) return; saveDev(d); applyDev(d); render(); toast('已保存，下次进入自动套用'); return; }
  if (ev.target.id === 'dvReset') {
    if (confirm2 && !confirm('重置所有开发者修改？')) return;
    localStorage.removeItem(DEV_KEY);
    try { localStorage.removeItem('ktp2_ht'); } catch (e) {}
    restoreHtDefaults();
    delete st.devHand;
    startFloor(st, st.floor);
    st.gold = CFG.START_GOLD;
    render(); openDev(); toast('已重置');
    return;
  }
  if (ev.target.id === 'codexClose') { document.getElementById('codex').classList.remove('on'); return; }
  if (ev.target.id === 'charmClose') { document.getElementById('charmlist').classList.remove('on'); return; }
  if (ev.target.id === 'bagCodexEquip') { openCodex('equip'); return; }
  if (ev.target.id === 'bagCodexCharm') { openCodex('charm'); return; }
  if (ev.target.id === 'dvCharm') { openCharmList(); return; }
  if (ev.target.id === 'dvFb') {
    let k = '';
    try { k = localStorage.getItem('ktp_fb_key') || ''; } catch (e) {}
    const input = prompt('输入反馈后台口令 FB_KEY', k);
    if (!input) return;
    try { localStorage.setItem('ktp_fb_key', input); } catch (e) {}
    window.open('/feedback.html?key=' + encodeURIComponent(input), '_blank');
    return;
  }
  if (ev.target.id === 'charmClear') {
    if (!confirm('清空当前所有护符？')) return;
    st.charms = [];
    openCharmList(); render(); return;
  }
  const addC = ev.target.closest('[data-addcharm]');
  if (addC) {
    const ch = CHARMS.find(c => c.id === addC.dataset.addcharm);
    if (!ch) return;
    st.charms = st.charms || [];
    if (ch.unique && st.charms.includes(ch.id)) { toast('这个护符是唯一的'); return; }
    st.charms.push(ch.id);
    openCharmList(); render(); return;
  }
  const delC = ev.target.closest('[data-delcharm]');
  if (delC) {
    const id2 = delC.dataset.delcharm;
    const idx2 = (st.charms || []).indexOf(id2);
    if (idx2 >= 0) st.charms.splice(idx2, 1);
    openCharmList(); render(); return;
  }
  if (ev.target.id === 'helpBtn') { document.getElementById('help').classList.add('on'); return; }
  if (ev.target.id === 'helpClose') { document.getElementById('help').classList.remove('on'); return; }
  if (ev.target.id === 'setBtn') { const vn = document.querySelector('#settings .srow b'); if (vn) { const m = (document.querySelector('script[type=module]')||{}).src || ''; const mm = m.match(/v=(\d+)/); if (mm) vn.textContent = 'v' + mm[1]; } const ar = document.getElementById('autorec'); if (ar) ar.textContent = autoRec ? '是' : '否';
    const hs = document.getElementById('hintsw'); if (hs) hs.textContent = hintOn ? '开' : '关';
    const asw = document.getElementById('animSw'); if (asw) asw.textContent = animLabel();
    const asb = document.getElementById('autoShopBtn'); if (asb) asb.textContent = autoShopOn ? '开' : '关';
    syncVolUI();
    const bsb = document.getElementById('btnStyleBtn'); if (bsb) bsb.textContent = btnStyle === 'icon' ? '图标' : '文字';
    refreshPname(); { const vl = document.getElementById('verLabel'); if (vl) { const m = (document.querySelector('script[type=module]') || {}).src || ''; vl.textContent = 'v' + ((m.match(/v=(\d+)/) || [])[1] || '?'); } }
    document.getElementById('settings').classList.add('on'); return; }
  if (ev.target.id === 'hintsw') { hintOn = !hintOn; localStorage.setItem('ktp2_hint', hintOn ? '1' : '0'); ev.target.textContent = hintOn ? '开' : '关'; render(); return; }
  if (ev.target.id === 'sfxVol') { masterVol = Number(ev.target.value) || 0; localStorage.setItem('ktp2_vol', String(masterVol)); syncVolUI(); applyMasterVol(); return; }
  if (ev.target.id === 'autorec') { autoRec = !autoRec; localStorage.setItem('ktp2_auto', autoRec ? '1' : '0'); ev.target.textContent = autoRec ? '是' : '否'; hintKey = ''; hintList = null; render(); return; }
  if (ev.target.id === 'animSw') {
    animMode = animMode === 'normal' ? 'fast' : animMode === 'fast' ? 'ultra' : animMode === 'ultra' ? 'off' : 'normal';
    localStorage.setItem('ktp2_anim', animMode);
    ev.target.textContent = animLabel();
    return;
  }
  if (ev.target.id === 'confirm2') { confirm2 = !confirm2; localStorage.setItem('ktp2_confirm', confirm2 ? '1' : '0'); ev.target.textContent = confirm2 ? '开' : '关'; return; }
  if (ev.target.id === 'copyGroup') {
    const gid = '696244128';
    try { navigator.clipboard.writeText(gid); toast('群号已复制：' + gid); } catch (e) { toast('复制失败，群号：' + gid); }
    return;
  }
  if (ev.target.id === 'btnStyleBtn') {
    btnStyle = btnStyle === 'icon' ? 'text' : 'icon';
    localStorage.setItem('ktp2_btnstyle', btnStyle);
    ev.target.textContent = btnStyle === 'icon' ? '图标' : '文字';
    render(); return;
  }
  if (ev.target.id === 'autoShopBtn') { autoShopOn = !autoShopOn; localStorage.setItem('ktp2_autoshop', autoShopOn ? '1' : '0'); ev.target.textContent = autoShopOn ? '开' : '关'; return; }
  if (ev.target.id === 'handMode') { handCompact = !handCompact; localStorage.setItem('ktp2_hand', handCompact ? '1' : '0'); render(); return; }
  const eqRow = ev.target.closest('[data-eqrow]');
  if (eqRow && !ev.target.closest('[data-sell]')) {
    const itm = (st.equipped || [])[Number(eqRow.dataset.eqrow)];
    if (itm) showEquipTip(eqRow, itm);
    return;
  }
  const sl = ev.target.closest('[data-sell]');
  if (sl) { const i = Number(sl.dataset.sell ?? sl.dataset.shopsell); const it = (st.equipped || [])[i]; if (!it) return; const sp = it.sell != null ? it.sell : 1; if (!confirm(`出售「${it.name}」可获得 ${sp} 金，确定？`)) return; const r = sellEquip(st, i); if (!r.ok) alert(r.msg); render(); return; }
  if (ev.target.id === 'closeSettings') { document.getElementById('settings').classList.remove('on'); return; }
  if (ev.target.closest('#logbox')) { openLogPanel(); return; }
  if (ev.target.id === 'logClose') { document.getElementById('logpanel').classList.remove('on'); return; }
  if (ev.target.id === 'sortRank') { sortHand(st, 'rank'); toast('按点数排序！'); render(); return; }
  if (ev.target.id === 'sortSuit') { sortHand(st, 'suit'); toast('按花色排序！'); render(); return; }
  if (ev.target.id === 'hint') { hintStep(); render(); return; }
  const eqb = ev.target.closest('[data-eq]');
  if (eqb) {
    const i = Number(eqb.dataset.eq);
    const it = (st.equipped || [])[i];
    if (it) showEquipTip(eqb, it);
    if (st.eqSel == null) st.eqSel = i;
    else { swapEquip(st, st.eqSel, i); st.eqSel = null; }
    render(); return;
  }
  const bcard = ev.target.closest('[data-bagcard]');
  if (bcard) {
    const bc = (st.deck || []).find(x => x.uid === bcard.dataset.bagcard) || (st.hand || []).find(x => x.uid === bcard.dataset.bagcard);
    if (bc) showCardTip(bcard, bc);
    return;
  }
  const card = ev.target.closest('[data-card]');
  if (card && card.dataset.card) {
    { const cc = (st.hand || []).find(x => x.uid === card.dataset.card) || (st.deck || []).find(x => x.uid === card.dataset.card); if (cc) showCardTip(card, cc); }
    if (st.phase === 'shop' && st.shopPick && ['cards','mod','deco'].includes(st.shopPick.stage)) toggleCardPick(st, card.dataset.card);
    else toggleSelect(st, card.dataset.card);
    render(); return;
  }
  if (ev.target.id === 'swapBtn') {
    if (st.selected.length > 3) { toast('一次最多换 3 张'); return; }
    if (st.selected.length && !confirm(`确认换掉选中的 ${st.selected.length} 张牌？`)) return;
    const sr = swapCards(st);
    if (!sr.ok) { toast(sr.msg); render(); return; }
    toast(`换牌 ${sr.n} 张，剩余 ${st.swapsLeft} 次`);
    render(); return;
  }
  if (ev.target.id === 'play') {
    if (animating) return;
    const selNow = st.selected.slice();
    const handBefore = (st.hand || []).map(c => c.uid);
    const calcCards = st.hand.filter(c => selNow.includes(c.uid)).map(c => ({ s: c.suit, r: c.rank, st: (c.stickers || []).slice() }));
    const pr = playSelected(st);
    if (!pr.ok) { alert(pr.msg); render(); return; }
    if (st.upNotice) { toast(`牌型升级：${st.upNotice.name} → Lv.${st.upNotice.level}`); delete st.upNotice; }
    window.__lastCalc = { res: pr.res, cards: calcCards, at: Date.now() };
    playAnim(selNow, pr.res, handBefore);
    return;
  }
  const cat = ev.target.closest('[data-cat]');
  if (cat) { const i = Number(cat.dataset.cat); if ((st.shopUsed || []).includes(i)) return; st.shopSel = i; render(); return; }
  const mon = ev.target.closest('[data-mon]');
  if (ev.target.id === 'fightBtn' && st.phase === 'idle') { beginBattle(st, 0); render(); return; }
  if (ev.target.id === 'shopBtn2') { if (st.cycle === 1 && st.floor === 1) { toast('通关第 1 层后解锁商店'); return; } openShop(st); render(); return; }
  const shopEq = ev.target.closest('[data-shopeq]');
  if (shopEq) {
    const it2 = (st.equipped || [])[Number(shopEq.dataset.shopeq)];
    if (it2) showEquipTip(shopEq, it2);
    return;
  }
  const eqTarget = ev.target.closest('[data-eqtarget]');
  if (eqTarget) { st.shopPick.chosen = [Number(eqTarget.dataset.eqtarget)]; render(); return; }
  const opt = ev.target.closest('[data-opt]');
  if (opt) {
    togglePick(st, Number(opt.dataset.opt));
    render(); return;
  }
  const eqo = ev.target.closest('[data-eqopt]');
  if (eqo) {
    togglePick(st, Number(eqo.dataset.eqopt));
    render(); return;
  }
  const applyWithCards = idx => {
    const p = st.shopPick, opt = p && p.options[idx];
    window.__ap = { idx, stage: p&&p.stage, sel: (st.selected||[]).length, opt: opt&&opt.id, ok: !!(p&&opt&&!(opt.target&&opt.target!=='card')&&(st.selected||[]).length) };
    if (!p || !opt || (opt.target && opt.target !== 'card') || !st.selected.length) return false;
    const wasDeco = p.stage === 'deco';
    if (wasDeco) p.deco = opt; else p.mod = opt;
    p.stage = 'cards';
    p.need = (opt.max || 1);
    p.chosen = st.selected.slice(0, opt.max || 1);
    if (!p.chosen.length) return false;
    const r = confirmPick(st);
    if (!r.ok) { alert(r.msg); return false; }
    resetTable(st); st.shopPick = null; st.selected = []; render(); return true;
  };
  const md = ev.target.closest('[data-mod]');
  if (md) { const p = st.shopPick; if (!p) return; p.sel = Number(md.dataset.mod); p.chosen = []; render(); return; }
  const dc = ev.target.closest('[data-deco]');
  if (dc) {
    const p = st.shopPick;
    if (!p) return;
    const i = Number(dc.dataset.deco);
    const opt = p.options[i];
    if (p.options[p.sel || 0] !== opt) p.chosen = [];
    p.sel = i; render(); return;
  }
  const ch = ev.target.closest('[data-charm]');
  if (ch) { st.shopPick.chosen = [Number(ch.dataset.charm)]; render(); return; }

  if (ev.target.id === 'shopSortRank') { sortHand(st, 'rank'); toast('按点数排序！'); render(); return; }
  if (ev.target.id === 'shopSortSuit') { sortHand(st, 'suit'); toast('按花色排序！'); render(); return; }
  if (ev.target.id === 'pickok') {
    if (!st.shopPick) {
      const idx0 = Math.min(st.shopSel || 0, st.shop.length - 1);
      const o = st.shop[idx0];
      if (o && o.id === 'relic') {
        const rr = openTier(st, 'relic', idx0);
        toast(rr.ok ? `遗物已购回：${o.name}` : rr.msg);
        render(); return;
      }
    }
    if (st.shopPick && st.shopPick.need > 1 && st.shopPick.chosen.length < st.shopPick.need) {
      const lack = st.shopPick.need - st.shopPick.chosen.length;
      if (confirm2 && !confirm(`还差 ${lack} 个没选（要选 ${st.shopPick.need} 个），确定就这样？`)) return;
    }
    if (!st.shopPick) {
      const idx0 = Math.min(st.shopSel || 0, st.shop.length - 1);
      const o = st.shop[idx0];
      const cost = priceOf(st, o.price);
      if (confirm2 && !confirm(`花 ${cost} 金进入「${o.name}」？进入后不再退款`)) return;
      const r = openTier(st, o.id, idx0);
      if (!r.ok) toast(r.msg);
    }
    else if (st.shopPick.stage === 'mod' || st.shopPick.stage === 'deco') {
      const p = st.shopPick, opt = p.options[p.sel || 0];
      if (p.stage === 'deco' && opt.target === 'equip') {
        if (!p.chosen.length) { toast('先点上方装备栏选择装备'); render(); return; }
        p.deco = opt;
        p.stage = 'equip';
        const r = confirmPick(st);
        if (!r.ok) toast(r.msg); else resetTable(st);
        render(); return;
      }
      if (!p.chosen.length) { toast('先点下方手牌选择目标'); render(); return; }
      if (p.chosen.length > (opt.max || 1)) { toast('最多选 ' + (opt.max || 1) + ' 张'); render(); return; }
      if (opt.id === 'm_copy' && p.chosen.length !== 2) { toast('复制需要选 2 张牌'); render(); return; }
      if (p.stage === 'mod') p.mod = opt; else p.deco = opt;
      p.stage = 'cards';
      const r = confirmPick(st);
      if (!r.ok) toast(r.msg); else resetTable(st);
    }
    else if (st.shopPick.stage === 'cards') {
      const m = st.shopPick.mod || st.shopPick.deco;
      if (!st.shopPick.chosen.length) { toast('至少要选 1 张牌'); render(); return; }
      if (m && m.id === 'm_copy' && st.shopPick.chosen.length !== 2) { toast('复制需要选 2 张牌'); render(); return; }
      const before = st.shopPick && st.shopPick.id;
      const r = confirmPick(st);
      if (!r.ok) toast(r.msg); else if (['mod', 'deco', 'card', 'cards'].includes(before)) resetTable(st);
    }
    else { const before = st.shopPick && st.shopPick.id; const r = confirmPick(st); if (!r.ok) toast(r.msg); else if (['mod', 'deco', 'card', 'cards'].includes(before)) resetTable(st); }
    render(); return;
  }
  if (ev.target.id === 'swapPick') { const p = st.shopPick; if (p && p.chosen.length === 2) { p.chosen.reverse(); render(); } return; }
  if (ev.target.id === 'pickcancel') {
    if (st.shopPick && st.shopPick.chosen && st.shopPick.chosen.length) {
      st.shopPick.chosen = []; toast('已取消选择'); render(); return;
    }
    if (st.shopPick) { if (!st.shopPick.chosen.length && !confirm('没有选择商品，是否返回？')) return; st.shopPick = null; }
    else { st.phase = 'idle'; }
    render(); return;
  }
  if (ev.target.id === 'refresh') {
    const rc = shopRefreshCost(st);
    if (confirm2 && !confirm(rc === 0 ? '免费刷新商店？' : `花 ${rc} 金刷新商店？`)) return;
    const r = refreshShop(st);
    if (!r.ok) alert(r.msg);
    render(); return;
  }
  if (ev.target.id === 'next') {
    if (st.relicPending && st.relicItem) {
      if (!confirm(`「${st.relicItem.name}」还没买，继续会永久失去这件遗物，确定？`)) return;
      if (!confirm('真的确定放弃遗物吗？')) return;
      clearRelic(st);
    }
    nextFloor(st); render(); return;
  }
  if (ev.target.id === 'renameBtn') {
    let p = null;
    try { p = JSON.parse(localStorage.getItem('ktp2_player') || 'null'); } catch (e) {}
    if (!p) p = { id: 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8), name: '' };
    const inp = document.getElementById('renameInput');
    inp.value = p.name === '无名冒险者' ? '' : (p.name || '');
    document.getElementById('renameMsg').textContent = '';
    document.getElementById('rename').classList.add('on');
    setTimeout(() => inp.focus(), 50);
    return;
  }
  if (ev.target.id === 'renameCancel') { document.getElementById('rename').classList.remove('on'); return; }
  if (ev.target.id === 'renameOk') {
    const raw = (document.getElementById('renameInput').value || '').trim();
    const msg = document.getElementById('renameMsg');
    if (!raw) { msg.textContent = '昵称不能为空'; return; }
    let p = null;
    try { p = JSON.parse(localStorage.getItem('ktp2_player') || 'null'); } catch (e) {}
    if (!p) p = { id: 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8), name: '' };
    p.name = raw.slice(0, 12);
    try { localStorage.setItem('ktp2_player', JSON.stringify(p)); } catch (e) {}
    refreshPname();
    document.getElementById('rename').classList.remove('on');
    toast('昵称已更新：' + p.name + '（下次上传生效）');
    return;
  }
  if (ev.target.id === 'rankBtn') { window.open('/rank.html', '_blank'); return; }
  if (ev.target.id === 'submitScore') { submitScore(); return; }
  if (ev.target.id === 'fbBtn') { document.getElementById('fb').classList.add('on'); return; }
  if (ev.target.id === 'fbClose') { document.getElementById('fb').classList.remove('on'); return; }
  const ft = ev.target.closest('[data-fbtype]');
  if (ft) {
    document.querySelectorAll('[data-fbtype]').forEach(b => b.classList.remove('on'));
    ft.classList.add('on');
    return;
  }
  if (ev.target.id === 'fbCopy') {
    const t = document.getElementById('fbText').value;
    try { navigator.clipboard.writeText(t); toast('已复制'); } catch (e) { toast('复制失败，请手动选择文本'); }
    return;
  }
  if (ev.target.id === 'fbSend') {
    const text = (document.getElementById('fbText').value || '').trim();
    const contact = (document.getElementById('fbContact').value || '').trim();
    const typeBtn = document.querySelector('[data-fbtype].on');
    const type = typeBtn ? typeBtn.dataset.fbtype : '建议';
    const msg = document.getElementById('fbMsg');
    if (text.length < 3) { msg.textContent = '请至少写几个字'; return; }
    const m = (document.querySelector('script[type=module]') || {}).src || '';
    const ver = (m.match(/v=(\d+)/) || [])[1] || '';
    msg.textContent = '提交中…';
    fetch('/api/feedback', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ type, text, contact, ver, extra: `cycle ${st.cycle} · floor ${st.floor}` }) })
      .then(r => r.json())
      .then(d => {
        if (d && d.ok) { msg.textContent = '已提交，感谢反馈！'; document.getElementById('fbText').value = ''; document.getElementById('fbCopy').style.display = 'none'; }
        else { msg.textContent = (d && d.msg) || '提交失败'; document.getElementById('fbCopy').style.display = 'inline-block'; }
      })
      .catch(() => { msg.textContent = '网络异常，可复制内容后发给群管理'; document.getElementById('fbCopy').style.display = 'inline-block'; });
    return;
  }
  if (ev.target.id === 'calcClose') { document.getElementById('calc').classList.remove('on'); return; }
  if (ev.target.id === 'score' || ev.target.closest('#score')) { openCalcDetail(); return; }
  if (ev.target.id === 'metaBtn') { openMeta('a'); return; }
  if (ev.target.id === 'metaClose') { document.getElementById('meta').classList.remove('on'); return; }
  if (ev.target.id === 'metaTabA') { metaTab = 'a'; renderMeta(); return; }
  if (ev.target.id === 'metaReset') {
    const m0 = loadMeta();
    const earned = ACHV.reduce((sum, a) => sum + (m0.achieved[a.id] ? a.pts : 0), 0);
    if (!confirm('重置成就点：退还所有已花费的点数，已购买的场外养成会清空（成就保留），确定？')) return;
    if (!confirm('再次确认：重置后可以重新分配养成方向，要继续吗？')) return;
    m0.points = earned; m0.goldTier = 0; m0.relic = false; m0.typeLv = {}; m0.charm = null;
    saveMeta(m0); renderMeta();
    toast(`已重置：返还 ${earned} 点成就点`);
    return;
  }
  if (ev.target.id === 'metaTabS') { metaTab = 's'; renderMeta(); return; }
  const mg = ev.target.closest('[data-metagold]');
  if (mg) {
    const m = loadMeta(); const price = [10, 20, 30][m.goldTier || 0];
    if (m.points < price) { toast('成就点不够'); return; }
    m.points -= price; m.goldTier = (m.goldTier || 0) + 1; saveMeta(m); renderMeta(); toast('初始金币 +1'); return;
  }
  const mr = ev.target.closest('[data-metarelic]');
  if (mr) {
    const m = loadMeta();
    if (m.relic) return;
    if (m.points < 30) { toast('成就点不够'); return; }
    m.points -= 30; m.relic = true; saveMeta(m); renderMeta(); toast('已解锁遗物系统'); return;
  }
  const mt = ev.target.closest('[data-metatype]');
  if (mt) {
    const k = mt.dataset.metatype, m = loadMeta(), price = TYPE_PRICE[k];
    m.typeLv = m.typeLv || {};
    const owned = Number(m.typeLv[k]) || (m.typeLv[k] ? 1 : 0);
    if (owned >= 9) { toast('该牌型已满级 Lv.10'); return; }
    if (m.points < price) { toast('成就点不够'); return; }
    m.points -= price; m.typeLv[k] = owned + 1; saveMeta(m); renderMeta(); toast(`牌型升级：Lv.${1 + owned} → Lv.${2 + owned}`); return;
  }
  const mc = ev.target.closest('[data-metacharm]');
  if (mc) {
    const m = loadMeta(), id = mc.dataset.metacharm;
    if (m.charm === id) { m.points += CHARM_PRICE; m.charm = null; saveMeta(m); renderMeta(); toast('已取消，退还 ' + CHARM_PRICE + ' 点'); return; }
    if (m.charm) { toast('一次只能带一个护符，先取消当前选择'); return; }
    if (m.points < CHARM_PRICE) { toast('成就点不够'); return; }
    m.points -= CHARM_PRICE; m.charm = id; saveMeta(m); renderMeta(); toast('已指定初始护符'); return;
  }
  if (ev.target.id === 'keepRelic') { if (!loadMeta().relic) { toast('先在「成就 / 场外养成」里解锁遗物系统'); return; } openRelicPick(); return; }
  if (ev.target.id === 'relicClose') { document.getElementById('relicpick').classList.remove('on'); return; }
  if (ev.target.id === 'relicSkip') {
    document.getElementById('relicpick').classList.remove('on');
    try { localStorage.removeItem(RELIC_KEY); } catch (e) {}
    clearSave(); { const md = st.mode || 'normal'; st = newRun(); st.mode = md; applyRelic(st); startGold(st); applyMeta(st); st.gold += (st.metaGold || 0); }
    gameStarted = true;
    if (relicPickMode === 'restart') { render(); showStart(null); }
    else { localStorage.setItem(VISIT_KEY, '1'); document.getElementById('start').classList.remove('on'); render(); }
    return;
  }
  const rp = ev.target.closest('[data-relicpick]');
  if (rp) {
    const it = (st.equipped || [])[Number(rp.dataset.relicpick)];
    if (!it) return;
    try { localStorage.setItem(RELIC_KEY, JSON.stringify({ name: it.name, tier: it.tier })); } catch (e) {}
    document.getElementById('relicpick').classList.remove('on');
    clearSave();
    { const md = st.mode || 'normal'; st = newRun(); st.mode = md; }
    applyRelic(st); startGold(st); applyMeta(st); st.gold += (st.metaGold || 0);
    gameStarted = true;
    if (relicPickMode === 'restart') { render(); showStart(null); }
    else { localStorage.setItem(VISIT_KEY, '1'); document.getElementById('start').classList.remove('on'); render(); }
    toast(`已保留遗物：${it.name}，打赢第一层后可花 5 金买回`);
    return;
  }
  if (ev.target.id === 'revive') {
    const rv = reviveFloor(st);
    if (rv && !rv.ok) { toast(rv.msg); render(); return; }
    gameStarted = true;
    render();
    toast(`已复活：循环 ${st.cycle} · 第 ${st.floor} 层，可以先逛商店`);
    return;
  }
  if (ev.target.id === 'restart') {
    if (!confirm('重开会清空当前存档，确定？')) return;
    if (!confirm('再次确认：重开会放弃当前进度，无法撤销。要继续吗？')) return;
    if (!st.runSubmitted) { st.runSubmitted = true; try { submitScore(false, true); } catch (e) {} }
    if (loadMeta().relic && (st.equipped || []).filter(Boolean).length) { openRelicPick('restart'); return; }
    { const md = st.mode || 'normal'; clearSave(); st = newRun(); st.mode = md; applyRelic(st); startGold(st); applyMeta(st); st.gold += (st.metaGold || 0); render(); showStart(null); return; }
  }
  if (ev.target.id === 'restart2') { const md2 = st.mode || 'normal'; clearSave(); st = newRun(); st.mode = md2; applyRelic(st); startGold(st); applyMeta(st); st.gold += (st.metaGold || 0); render(); showStart(null); return; }
  if (ev.target.id === 'startNormal' || ev.target.id === 'startGo') {
    clearSave(); st = newRun(); st.mode = 'normal'; localStorage.setItem('ktp2_mode', 'normal'); applyRelic(st); startGold(st); applyMeta(st); st.gold += (st.metaGold || 0); startFloor(st, 1);
    gameStarted = true; applyDev(loadDev()); localStorage.setItem(VISIT_KEY, '1'); document.getElementById('start').classList.remove('on'); render(); return;
  }
  if (ev.target.id === 'startEndless') {
    if (localStorage.getItem('ktp2_endless') !== '1') { alert('通关普通难度 60 层后解锁无尽模式'); return; }
    clearSave(); st = newRun(); st.mode = 'endless'; localStorage.setItem('ktp2_mode', 'endless'); applyRelic(st); startGold(st); applyMeta(st); st.gold += (st.metaGold || 0); startFloor(st, 1);
    gameStarted = true; applyDev(loadDev()); localStorage.setItem(VISIT_KEY, '1'); document.getElementById('start').classList.remove('on'); render(); return;
  }
  if (ev.target.id === 'startCont') {
    st = loadSave() || newRun();
    gameStarted = true;
    applyDev(loadDev());
    st.shop = (st.shop || []).filter(o => !!CATS[o && o.id]).map(o => {
      const g = CATS[o.id];
      const t = (o.tierIdx != null && g.tiers[o.tierIdx]) || g.tiers.find(tt => tt.n === o.n && tt.price === o.price) || g.tiers.find(tt => tt.n === o.n) || g.tiers[0];
      return Object.assign({}, o, { tierIdx: g.tiers.indexOf(t), n: t.n, price: t.price, pick: t.pick || 1 });
    });
    if (!st.shop.length) { st.shopUsed = []; st.shopSel = 0; st.shopPick = null; }
    localStorage.setItem(VISIT_KEY, '1'); document.getElementById('start').classList.remove('on'); render(); return;
  }
  if (ev.target.id === 'startRestart') {
    if (!confirm('重新开始会清空当前存档，确定？')) return;
    const sv = loadSave();
    if (sv) st = sv;
    if (loadMeta().relic && (st.equipped || []).filter(Boolean).length) { openRelicPick('startnew'); return; }
    const md = st.mode || 'normal';
    clearSave(); st = newRun(); st.mode = md; applyRelic(st); startGold(st); applyMeta(st); st.gold += (st.metaGold || 0);
    gameStarted = true; applyDev(loadDev()); localStorage.setItem(VISIT_KEY, '1'); document.getElementById('start').classList.remove('on'); render(); return;
  }
});

const __save = loadSave();
initBgm();
showStart(__save);
render();
window.__v2 = { get st() { return st; }, render, scoreHand, fmtNum, startFloor: (f) => { startFloor(st, f); render(); }, beginBattle: (i) => { beginBattle(st, i); render(); }, newRun: () => { st = newRun(); render(); } };
