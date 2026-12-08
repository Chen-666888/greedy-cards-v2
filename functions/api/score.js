// Cloudflare Pages Function: /api/score
// KV 绑定：FEEDBACK（复用同一个命名空间）
// GET ?board=hit|floor  → 排行榜前 100
// POST {id,name,hit,floor,cycle,elapsed,ver}
const MODES = ['normal', 'endless'];
function rk(mode, board) { return 'rank:' + (MODES.includes(mode) ? mode : 'endless') + ':' + board; }
function json(obj, status = 200) {
  return new Response(JSON.stringify(obj), {
    status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });
}
function clean(s, n) { return String(s == null ? '' : s).replace(/[\u0000-\u001f]/g, '').slice(0, n); }
function plaus(hit, floor) {
  // 宽松上界：每 12 层伤害上限 ×1e4；再给 10 倍余量
  const cap = 1e6 * Math.pow(1e4, Math.max(0, floor - 1) / 12) * 10;
  return hit <= cap;
}
export async function onRequestPost({ request, env }) {
  try {
    if (!env.FEEDBACK) return json({ ok: false, msg: '排行榜未配置' }, 503);
    const url0 = new URL(request.url);
    if (url0.searchParams.get('admin') === 'ban') {
      const key0 = url0.searchParams.get('key') || '';
      if (!env.FB_KEY || key0 !== env.FB_KEY) return json({ ok: false, msg: '无权限' }, 403);
      const bid = clean(url0.searchParams.get('id'), 40).toLowerCase();
      if (!bid) return json({ ok: false, msg: '缺少 id' }, 400);
      await env.FEEDBACK.put('ban:' + bid, '1');
      await removeId(env, bid);
      return json({ ok: true });
    }
    const b = await request.json().catch(() => ({}));
    const mode = MODES.includes(b.mode) ? b.mode : 'endless';
    const id = clean(b.id, 40).toLowerCase();
    if (await env.FEEDBACK.get('ban:' + id)) return json({ ok: false, msg: '该玩家已被封禁' }, 403);
    const name = clean(b.name, 12).trim();
    const hit = Math.max(0, Math.min(1e32, Number(b.hit) || 0));
    const floor = Math.max(1, Math.min(600, Math.floor(Number(b.floor) || 1)));
    const cycle = Math.max(1, Math.min(60, Math.floor(Number(b.cycle) || 1)));
    const elapsed = Math.max(0, Math.min(1e9, Number(b.elapsed) || 0));
    if (!/^[a-z0-9-]{6,40}$/.test(id)) return json({ ok: false, msg: '玩家 ID 无效' }, 400);
    if (name.length < 1) return json({ ok: false, msg: '请填写昵称' }, 400);
    if (floor > 12 && floor > cycle * 12) return json({ ok: false, msg: '数据异常（层数与循环不符）' }, 400);
    if (elapsed > 0 && elapsed < floor * 8) return json({ ok: false, msg: '数据异常（用时过短）' }, 400);
    const flag = plaus(hit, floor) ? '' : 'suspicious';
    // 简单限流：同一 ID 30 秒一次
    const rl = await env.FEEDBACK.get('rl:' + id);
    if (rl) return json({ ok: false, msg: '提交太频繁，稍后再试' }, 429);
    await env.FEEDBACK.put('rl:' + id, '1', { expirationTtl: 60 });
    let prev = null;
    try { const raw0 = await env.FEEDBACK.get(rk(mode, 'hit')); const l0 = raw0 ? JSON.parse(raw0) : []; prev = l0.find(x => x.id === id) || null; } catch (e) {}
    const improved = !prev || hit > (prev.hit || 0) || floor > (prev.floor || 0);
    let snapKey = '';
    if (improved && b.snap && typeof b.snap === 'object') {
      let snapStr = JSON.stringify(b.snap);
      if (snapStr.length > 90000) snapStr = JSON.stringify({ truncated: true, size: snapStr.length });
      snapKey = 'snap:' + id;
      await env.FEEDBACK.put(snapKey, snapStr);
    }
    const equip = Array.isArray(b.equip) ? b.equip.slice(0, 10).map(x => {
      if (x && typeof x === 'object') return { name: clean(x.name, 20), lv: Math.max(0, Math.min(9999, Math.floor(Number(x.lv) || 0))) };
      return { name: clean(x, 20), lv: 0 };
    }) : [];
    const topType = b.topType && typeof b.topType === 'object'
      ? { name: clean(b.topType.name, 12), level: Math.max(1, Math.floor(Number(b.topType.level) || 1)) }
      : null;
    const rec = { id, name, hit, floor, cycle, elapsed, ver: clean(b.ver, 20), at: new Date().toISOString(), flag, hasSnap: !!snapKey, equip, topType, mode };
    const merge = async (key, scoreFn) => {
      let list = [];
      try { const raw = await env.FEEDBACK.get(key); if (raw) list = JSON.parse(raw); } catch (e) {}
      if (!list.length && key.indexOf(':endless:') >= 0) {
        const legacyKey = 'rank:' + key.split(':').pop();
        try { const old = await env.FEEDBACK.get(legacyKey); if (old) list = JSON.parse(old) || []; } catch (e) {}
      }
      const old = list.find(x => x.id === id);
      if (old) {
        const better = scoreFn(rec) > scoreFn(old);
        const prevHit = old.hit || 0, prevFloor = old.floor || 0;
        old.name = rec.name;
        if (better) Object.assign(old, rec);
        old.hit = Math.max(prevHit, rec.hit || 0);
        old.floor = Math.max(prevFloor, rec.floor || 0);
        old.cycle = Math.max(old.cycle || 1, rec.cycle || 1);
      }
      else list.push(rec);
      list.sort((a, b2) => scoreFn(b2) - scoreFn(a));
      list = list.slice(0, 200);
      await env.FEEDBACK.put(key, JSON.stringify(list));
    };
    await merge(rk(mode, 'hit'), x => x.flag ? -1 : x.hit);
    await merge(rk(mode, 'floor'), x => x.flag ? -1 : x.floor * 1e15 + Math.min(1e15, x.hit));
    return json({ ok: true, flag });
  } catch (e) {
    return json({ ok: false, msg: '提交失败' }, 500);
  }
}
async function removeId(env, id) {
  const keys = [];
  for (const m of MODES) { keys.push(rk(m, 'hit'), rk(m, 'floor')); }
  keys.push('rank:hit', 'rank:floor');
  for (const key of keys) {
    let list = [];
    try { const raw = await env.FEEDBACK.get(key); if (raw) list = JSON.parse(raw); } catch (e) {}
    list = list.filter(x => x.id !== id);
    await env.FEEDBACK.put(key, JSON.stringify(list));
  }
  await env.FEEDBACK.delete('snap:' + id);
}
export async function onRequestDelete({ request, env }) {
  try {
    if (!env.FEEDBACK) return json({ ok: false, msg: '排行榜未配置' }, 503);
    const url = new URL(request.url);
    const key = url.searchParams.get('key') || '';
    if (!env.FB_KEY || key !== env.FB_KEY) return json({ ok: false, msg: '无权限' }, 403);
    const id = clean(url.searchParams.get('id'), 40).toLowerCase();
    if (!id) return json({ ok: false, msg: '缺少 id' }, 400);
    await removeId(env, id);
    return json({ ok: true });
  } catch (e) {
    return json({ ok: false, msg: '删除失败' }, 500);
  }
}
export async function onRequestGet({ request, env }) {
  try {
    if (!env.FEEDBACK) return json({ ok: false, msg: '排行榜未配置' }, 503);
    const url = new URL(request.url);
    const detail = url.searchParams.get('detail');
    if (detail) {
      const key = url.searchParams.get('key') || '';
      if (!env.FB_KEY || key !== env.FB_KEY) return json({ ok: false, msg: '无权限' }, 403);
      const rawSnap = await env.FEEDBACK.get('snap:' + clean(detail, 40).toLowerCase());
      if (!rawSnap) return json({ ok: false, msg: '没有快照' }, 404);
      return json({ ok: true, item: JSON.parse(rawSnap) });
    }
    const board = url.searchParams.get('board') === 'floor' ? 'floor' : 'hit';
    const mode = MODES.includes(url.searchParams.get('mode')) ? url.searchParams.get('mode') : 'endless';
    let raw = await env.FEEDBACK.get(rk(mode, board));
    let list = [];
    try { list = raw ? JSON.parse(raw) : []; } catch (e) {}
    if (!list.length && mode === 'endless') {
      const legacy = await env.FEEDBACK.get('rank:' + board);
      try { list = legacy ? JSON.parse(legacy) : []; } catch (e) { list = []; }
    }
    list = list.filter(x => !x.flag).slice(0, 100);
    return json({ ok: true, board, mode, items: list });
  } catch (e) {
    return json({ ok: false, msg: '读取失败' }, 500);
  }
}
