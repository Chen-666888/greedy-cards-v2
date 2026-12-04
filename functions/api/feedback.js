// Cloudflare Pages Function: /api/feedback
// 需要绑定 KV：变量名 FEEDBACK；管理员查看口令：环境变量 FB_KEY
function json(obj, status = 200) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });
}

export async function onRequestPost({ request, env }) {
  try {
    if (!env.FEEDBACK) return json({ ok: false, msg: '反馈服务未配置（缺少 FEEDBACK KV 绑定）' }, 503);
    const body = await request.json().catch(() => ({}));
    const type = String(body.type || '建议').slice(0, 20);
    const text = String(body.text || '').trim().slice(0, 2000);
    const contact = String(body.contact || '').trim().slice(0, 100);
    const ver = String(body.ver || '').slice(0, 30);
    const extra = String(body.extra || '').slice(0, 500);
    if (text.length < 3) return json({ ok: false, msg: '内容太短' }, 400);
    const id = Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7);
    const rec = {
      id, at: new Date().toISOString(), type, text, contact, ver,
      ua: (request.headers.get('user-agent') || '').slice(0, 200),
      extra,
    };
    await env.FEEDBACK.put('fb:item:' + id, JSON.stringify(rec));
    return json({ ok: true, id });
  } catch (e) {
    return json({ ok: false, msg: '提交失败，请稍后再试' }, 500);
  }
}

export async function onRequestGet({ request, env }) {
  try {
    const url = new URL(request.url);
    const key = url.searchParams.get('key') || '';
    if (!env.FB_KEY || key !== env.FB_KEY) return json({ ok: false, msg: '无权限' }, 403);
    if (!env.FEEDBACK) return json({ ok: false, msg: '反馈服务未配置' }, 503);
    const limit = Math.min(200, Math.max(1, parseInt(url.searchParams.get('limit') || '100', 10) || 100));
    const list = await env.FEEDBACK.list({ prefix: 'fb:item:', limit });
    const items = [];
    for (const k of list.keys) {
      const v = await env.FEEDBACK.get(k.name);
      if (v) { try { items.push(JSON.parse(v)); } catch (e) {} }
    }
    items.sort((a, b) => String(b.at).localeCompare(String(a.at)));
    return json({ ok: true, count: items.length, items });
  } catch (e) {
    return json({ ok: false, msg: '读取失败' }, 500);
  }
}
