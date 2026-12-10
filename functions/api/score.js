// Cloudflare Pages Function: /api/score
// GET  ?board=hit|floor&mode=normal|endless   排行榜
// GET  ?detail=<id>&key=                      快照详情
// GET  ?trash=1&key=                          回收站
// GET  ?bans=1&key=                           封禁列表
// POST {id,name,hit,floor,cycle,elapsed,ver,mode,snap,equip,topType}
// POST ?admin=ban|unban|restore|purge&key=
// DELETE ?id=&key=                            软删除（进回收站）
const MODES = ['normal', 'endless'];
const TRASH_KEY = 'trash:list';
function rk(mode, board) { return 'rank:' + (MODES.includes(mode) ? mode : 'endless') + ':' + board; }
function json(obj, status = 200) {
  return new Response(JSON.stringify(obj), {
    status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });
}
function clean(s, n) { return String(s == null ? '' : s).replace(/[\u0000-\u001f]/g, '').slice(0, n); }
function plaus(hit, floor) {
  const cap = 1e6 * Math.pow(1e4, Math.max(0, floor - 1) / 12) * 10;
  return hit <= cap;
}
function auth(env, key) { return !!env.FB_KEY && key === env.FB_KEY; }
async function readList(env, key) {
  try { const raw = await env.FEEDBACK.get(key); return raw ? (JSON.parse(raw) || []) : []; } catch (e) { return []; }
}
async function writeList(env, key, list) { await env.FEEDBACK.put(key, JSON.stringify(list)); }
function scoreHit(x) { return x.flag ? -1 : (x.hit || 0); }
function scoreFloor(x) { return x.flag ? -1 : (x.floor || 0) * 1e15 + Math.min(1e15, x.hit || 0); }
function mergeInto(list, rec) {
  const old = list.find(x => x.id === rec.id);
  if (old) {
    old.name = rec.name;
    if (scoreHit(rec) >= scoreHit(old)) Object.assign(old, rec);
    old.hit = Math.max(old.hit || 0, rec.hit || 0);
    old.floor = Math.max(old.floor || 0, rec.floor || 0);
  } else list.push(rec);
  return list;
}
export async function onRequestPost({ request, env }) {
  try {
    if (!env.FEEDBACK) return json({ ok: false, msg: '排行榜未配置' }, 503);
    const url0 = new URL(request.url);
    const admin = url0.searchParams.get('admin');
    const key0 = url0.searchParams.get('key') || '';
    if (admin === 'ban' || admin === 'unban') {
      if (!auth(env, key0)) return json({ ok: false, msg: '无权限' }, 403);
      const bid = clean(url0.searchParams.get('id'), 40).toLowerCase();
      if (!bid) return json({ ok: false, msg: '缺少 id' }, 400);
      if (admin === 'ban') await env.FEEDBACK.put('ban:' + bid, '1');
      else await env.FEEDBACK.delete('ban:' + bid);
      for (const m of MODES) for (const b of ['hit', 'floor']) {
        const k = rk(m, b);
        const list = await readList(env, k);
        let changed = false;
        for (const x of list) {
          if (x.id !== bid) continue;
          if (admin === 'ban') x.banned = true; else delete x.banned;
          changed = true;
        }
        if (changed) await writeList(env, k, list);
      }
      return json({ ok: true });
    }
    if (admin === 'restore' || admin === 'purge') {
      if (!auth(env, key0)) return json({ ok: false, msg: '无权限' }, 403);
      const tid = clean(url0.searchParams.get('tid'), 40);
      const trash = await readList(env, TRASH_KEY);
      const idx = trash.findIndex(t => t.tid === tid);
      if (idx < 0) return json({ ok: false, msg: '回收站里没有这条' }, 404);
      const item = trash[idx];
      if (admin === 'restore') {
        const rec = item.rec;
        for (const b of ['hit', 'floor']) {
          const k = rk(item.mode, b);
          const list = await readList(env, k);
          mergeInto(list, rec);
          list.sort((a, b2) => (b === 'hit' ? scoreHit(b2) - scoreHit(a) : scoreFloor(b2) - scoreFloor(a)));
          await writeList(env, k, list.slice(0, 200));
        }
      }
      trash.splice(idx, 1);
      await writeList(env, TRASH_KEY, trash);
      if (admin === 'purge' && item.rec) await env.FEEDBACK.delete('snap:' + item.rec.id);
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
    const maxFloor = mode === 'normal' ? 130 : cycle * 12;
    if (floor > maxFloor) return json({ ok: false, msg: '数据异常（层数与循环不符）' }, 400);
    if (elapsed > 0 && elapsed < floor * 8) return json({ ok: false, msg: '数据异常（用时过短）' }, 400);
    const flag = plaus(hit, floor) ? '' : 'suspicious';
    const rl = await env.FEEDBACK.get('rl:' + id);
    if (rl) return json({ ok: false, msg: '提交太频繁，稍后再试' }, 429);
    await env.FEEDBACK.put('rl:' + id, '1', { expirationTtl: 60 });
    let prev = null;
    try { prev = (await readList(env, rk(mode, 'hit'))).find(x => x.id === id) || null; } catch (e) {}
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
    const keys = [rk(mode, 'hit'), rk(mode, 'floor')];
    for (const key of keys) {
      let list = await readList(env, key);
      if (!list.length && mode === 'endless') {
        const legacy = await readList(env, 'rank:' + key.split(':').pop());
        if (legacy.length) list = legacy;
      }
      mergeInto(list, rec);
      list.sort((a, b2) => (key.endsWith('hit') ? scoreHit(b2) - scoreHit(a) : scoreFloor(b2) - scoreFloor(a)));
      await writeList(env, key, list.slice(0, 200));
    }
    return json({ ok: true, flag });
  } catch (e) {
    return json({ ok: false, msg: '提交失败' }, 500);
  }
}
async function removeToTrash(env, id) {
  const trash = await readList(env, TRASH_KEY);
  let removed = null;
  for (const m of MODES) for (const b of ['hit', 'floor']) {
    const k = rk(m, b);
    const list = await readList(env, k);
    const rec = list.find(x => x.id === id);
    if (!rec) continue;
    if (!removed) removed = { tid: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), at: new Date().toISOString(), mode: m, rec: Object.assign({}, rec) };
    await writeList(env, k, list.filter(x => x.id !== id));
  }
  for (const b of ['hit', 'floor']) {
    const legKey = 'rank:' + b;
    const list = await readList(env, legKey);
    const rec = list.find(x => x.id === id);
    if (!rec) continue;
    if (!removed) removed = { tid: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), at: new Date().toISOString(), mode: 'endless', rec: Object.assign({}, rec) };
    await writeList(env, legKey, list.filter(x => x.id !== id));
  }
  if (removed) { trash.unshift(removed); await writeList(env, TRASH_KEY, trash.slice(0, 200)); }
  return removed;
}
export async function onRequestDelete({ request, env }) {
  try {
    if (!env.FEEDBACK) return json({ ok: false, msg: '排行榜未配置' }, 503);
    const url = new URL(request.url);
    if (!auth(env, url.searchParams.get('key') || '')) return json({ ok: false, msg: '无权限' }, 403);
    const id = clean(url.searchParams.get('id'), 40).toLowerCase();
    if (!id) return json({ ok: false, msg: '缺少 id' }, 400);
    const t = await removeToTrash(env, id);
    return json({ ok: true, tid: t ? t.tid : '' });
  } catch (e) {
    return json({ ok: false, msg: '删除失败' }, 500);
  }
}
export async function onRequestGet({ request, env }) {
  try {
    if (!env.FEEDBACK) return json({ ok: false, msg: '排行榜未配置' }, 503);
    const url = new URL(request.url);
    const key0 = url.searchParams.get('key') || '';
    const detail = url.searchParams.get('detail');
    if (detail) {
      if (!auth(env, key0)) return json({ ok: false, msg: '无权限' }, 403);
      const rawSnap = await env.FEEDBACK.get('snap:' + clean(detail, 40).toLowerCase());
      if (!rawSnap) return json({ ok: false, msg: '没有快照' }, 404);
      return json({ ok: true, item: JSON.parse(rawSnap) });
    }
    if (url.searchParams.get('trash') === '1') {
      if (!auth(env, key0)) return json({ ok: false, msg: '无权限' }, 403);
      return json({ ok: true, items: await readList(env, TRASH_KEY) });
    }
    if (url.searchParams.get('bans') === '1') {
      if (!auth(env, key0)) return json({ ok: false, msg: '无权限' }, 403);
      const ids = new Set();
      for (const m of MODES) for (const b of ['hit', 'floor']) {
        for (const x of await readList(env, rk(m, b))) if (x.banned) ids.add(x.id);
      }
      return json({ ok: true, items: [...ids] });
    }
    const board = url.searchParams.get('board') === 'floor' ? 'floor' : 'hit';
    const mode = MODES.includes(url.searchParams.get('mode')) ? url.searchParams.get('mode') : 'endless';
    let list = await readList(env, rk(mode, board));
    if (!list.length && mode === 'endless') list = await readList(env, 'rank:' + board);
    const adminView = url.searchParams.get('admin') === '1' && auth(env, key0);
    list = list.filter(x => !x.flag && (adminView || !x.banned)).slice(0, 100);
    return json({ ok: true, board, mode, items: list });
  } catch (e) {
    return json({ ok: false, msg: '读取失败' }, 500);
  }
}
