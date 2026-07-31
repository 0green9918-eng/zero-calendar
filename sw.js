// ZERO CALENDAR — 오프라인 지원
//
// 화면(index.html)은 "새것 먼저, 안 되면 캐시" 방식이라
// 파일을 새로 올리면 다음에 열 때 자동으로 반영된다.
// 아이콘처럼 잘 안 바뀌는 파일만 캐시를 먼저 쓴다.
//
// 앞으로 수정할 때는 index.html 만 올리면 된다.
// 이 파일은 손대지 않아도 된다.

const CACHE = 'zero-calendar-v2';
const SHELL = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE)
      .then(c => c.addAll(SHELL))
      .catch(() => {})
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;   // 날씨·글꼴 등 외부 요청은 건드리지 않는다

  const isPage = req.mode === 'navigate' || url.pathname.endsWith('/') || url.pathname.endsWith('.html');

  if (isPage) {
    // 새것 먼저. 인터넷이 없으면 캐시로.
    e.respondWith(
      fetch(req)
        .then(res => {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put(req, copy)).catch(() => {});
          return res;
        })
        .catch(() => caches.match(req).then(hit => hit || caches.match('./index.html')))
    );
    return;
  }

  // 그 외 파일은 캐시 먼저, 없으면 받아와서 저장
  e.respondWith(
    caches.match(req).then(hit => hit || fetch(req).then(res => {
      const copy = res.clone();
      caches.open(CACHE).then(c => c.put(req, copy)).catch(() => {});
      return res;
    }))
  );
});
