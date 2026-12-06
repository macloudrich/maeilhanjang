// 매일한장 책 검색 중계 서버 (Cloudflare Worker)
// - 카카오 REST API 키는 Cloudflare 비밀 변수 KAKAO_KEY 에만 저장합니다.
// - ALLOWED_ORIGINS 에 적힌 주소(앱 주소)에서 온 요청만 받습니다. 예: https://macloudrich.github.io
// - 같은 검색어는 하루 동안 캐시해서 카카오 호출 횟수를 줄입니다.
// - /img?u= 는 카카오 표지 이미지를 독서 카드에 그릴 수 있게 중계합니다(카카오·다음 이미지 주소만 허용).
// - (선택) 비밀 변수 ALADIN_KEY 에 알라딘 TTB 키를 넣으면 /pages?isbn= 으로 쪽수를 알려 줍니다.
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
    const json0 = { ...cors, 'Content-Type': 'application/json; charset=utf-8' };
    if (url.pathname === '/pages') return pages(url, env, ctx, json0);
    if (url.pathname === '/img') return img(url, cors);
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

// ISBN으로 전체 쪽수 찾기 (알라딘 TTB API). 결과: {"pages": 216} 또는 {"pages": 0}
async function pages(url, env, ctx, headers) {
  const isbn = (url.searchParams.get('isbn') || '').replace(/[^0-9X]/gi, '');
  if (!env.ALADIN_KEY || !/^(\d{9}[\dX]|\d{13})$/i.test(isbn)) return new Response('{"pages":0}', { headers });
  const api = new URL('https://www.aladin.co.kr/ttb/api/ItemLookUp.aspx');
  api.searchParams.set('ttbkey', env.ALADIN_KEY);
  api.searchParams.set('itemIdType', isbn.length === 13 ? 'ISBN13' : 'ISBN');
  api.searchParams.set('ItemId', isbn);
  api.searchParams.set('output', 'js');
  api.searchParams.set('Version', '20131101');
  const cache = caches.default;
  const key = new Request('https://cache.local/pages/' + isbn);
  let hit = await cache.match(key);
  if (hit) return new Response(hit.body, { headers });
  let n = 0;
  try {
    const r = await fetch(api);
    const t = (await r.text()).trim().replace(/;$/, '');
    const j = JSON.parse(t);
    n = +(j.item && j.item[0] && j.item[0].subInfo && j.item[0].subInfo.itemPage) || 0;
  } catch (e) { n = 0; }
  const body = JSON.stringify({ pages: n });
  if (n) ctx.waitUntil(cache.put(key, new Response(body, { headers: { 'Cache-Control': 'public, max-age=2592000' } })));
  return new Response(body, { headers });
}

// 표지 이미지 중계: 독서 카드(캔버스)에 그리려면 CORS 헤더가 필요해서 거쳐 갑니다.
async function img(url, cors) {
  let target;
  try { target = new URL(url.searchParams.get('u') || ''); } catch (e) { return new Response('bad url', { status: 400, headers: cors }); }
  const okHost = /(^|\.)(kakaocdn\.net|daumcdn\.net|aladin\.co\.kr|covers\.openlibrary\.org|books\.google\.com)$/.test(target.hostname);
  if (target.protocol !== 'https:' || !okHost) return new Response('host not allowed', { status: 403, headers: cors });
  const r = await fetch(target, { cf: { cacheTtl: 2592000, cacheEverything: true } });
  const type = r.headers.get('Content-Type') || '';
  if (!r.ok || !type.startsWith('image/')) return new Response('not image', { status: 502, headers: cors });
  return new Response(r.body, { headers: { ...cors, 'Content-Type': type, 'Cache-Control': 'public, max-age=2592000' } });
}
