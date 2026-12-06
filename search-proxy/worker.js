// 매일한장 책 검색 중계 서버 (Cloudflare Worker)
// - 카카오 REST API 키는 Cloudflare 비밀 변수 KAKAO_KEY 에만 저장합니다.
// - ALLOWED_ORIGINS 에 적힌 주소(앱 주소)에서 온 요청만 받습니다. 예: https://macloudrich.github.io
// - 같은 검색어는 하루 동안 캐시해서 카카오 호출 횟수를 줄입니다.
export default {
  async fetch(req, env, ctx) {
    const origin = req.headers.get('Origin') || '';
    const allowed = (env.ALLOWED_ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean);
    const ok = allowed.includes(origin);
    const cors = ok ? { 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Methods': 'GET, OPTIONS', 'Vary': 'Origin' } : {};
    if (req.method === 'OPTIONS') return new Response(null, { status: ok ? 204 : 403, headers: cors });
    if (!ok) return new Response('forbidden', { status: 403 });
    if (req.method !== 'GET') return new Response('method not allowed', { status: 405, headers: cors });

    const url = new URL(req.url);
    if (url.pathname !== '/search') return new Response('not found', { status: 404, headers: cors });
    const query = (url.searchParams.get('query') || '').trim().slice(0, 100);
    const json = { ...cors, 'Content-Type': 'application/json; charset=utf-8' };
    if (!query) return new Response('{"documents":[]}', { headers: json });

    const api = new URL('https://dapi.kakao.com/v3/search/book');
    api.searchParams.set('query', query);
    api.searchParams.set('size', String(Math.min(50, Math.max(1, +url.searchParams.get('size') || 30))));
    const target = url.searchParams.get('target');
    if (['title', 'isbn', 'person', 'publisher'].includes(target)) api.searchParams.set('target', target);

    const cache = caches.default;
    const key = new Request(api.toString());
    let res = await cache.match(key);
    if (!res) {
      const up = await fetch(api, { headers: { Authorization: 'KakaoAK ' + env.KAKAO_KEY } });
      const body = await up.text();
      if (!up.ok) return new Response(body, { status: up.status, headers: json });
      res = new Response(body, { headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'public, max-age=86400' } });
      ctx.waitUntil(cache.put(key, res.clone()));
    }
    return new Response(res.body, { status: 200, headers: json });
  }
};
