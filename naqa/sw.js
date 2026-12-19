const CACHE = 'naqa-v13';

// Camel model + its runtime (~17 MB). They rarely change, so they live in their
// own cache and an app update only has to download the small files below.
// Bump this name only when one of these files changes.
const HEAVY_CACHE = 'naqa-heavy-v1';
const HEAVY = [
  '/vendor/ort.min.js',
  '/vendor/ort-wasm-simd-threaded.mjs',
  '/vendor/ort-wasm-simd-threaded.wasm',
  '/models/camel/labels.json',
  '/models/camel/camel_triage_model.onnx',
];

// Pre-cache the full app shell on install.
// Uses Promise.allSettled so one slow/missing file never blocks the SW.
const SHELL = [
  '/',
  '/index.html',
  '/manifest.json',
  '/styles/theme.css',
  '/styles/home.css',
  '/styles/intro.css',
  '/icons/icon-192.svg',
  '/icons/icon-512.svg',
  // Core
  '/src/main.js',
  '/src/app.js',
  '/src/core/html.js',
  '/src/core/store.js',
  // Hooks
  '/src/hooks/useLocalStorage.js',
  '/src/hooks/useWeather.js',
  '/src/hooks/useJobs.js',
  // Pages
  '/src/pages/CamelFarm.js',
  '/src/pages/PalmFarm.js',
  '/src/pages/ScanPage.js',
  '/src/pages/Calendar.js',
  '/src/pages/Home.js',
  '/src/pages/Intro.js',
  '/src/pages/More.js',
  '/src/pages/Worker.js',
  // Components
  '/src/components/AdvisoryBanner.js',
  '/src/components/Avatar.js',
  '/src/components/Chatbot.js',
  '/src/components/Contacts.js',
  '/src/components/Diagnosis.js',
  '/src/components/EmptyState.js',
  '/src/components/Expenses.js',
  '/src/components/FarmHealthCard.js',
  '/src/components/Footer.js',
  '/src/components/Icons.js',
  '/src/components/OfflineBanner.js',
  '/src/components/Onboarding.js',
  '/src/components/ProfileBits.js',
  '/src/components/Qr.js',
  '/src/components/Reminders.js',
  '/src/components/Settings.js',
  '/src/components/Tabs.js',
  '/src/components/Toaster.js',
  '/src/components/TrendChart.js',
  '/src/components/WeatherHistory.js',
  '/src/components/WeatherWidget.js',
  '/src/components/Art.js',
  '/src/components/EntityCard.js',
  '/src/components/Jobs.js',
  '/src/components/Nav.js',
  '/src/components/SOSModal.js',
  // Utils
  '/src/utils/alerts.js',
  '/src/utils/breeding.js',
  '/src/utils/calendar.js',
  '/src/utils/camelModel.js',
  '/src/utils/care.js',
  '/src/utils/completeness.js',
  '/src/utils/deeplink.js',
  '/src/utils/diagnosis.js',
  '/src/utils/expenses.js',
  '/src/utils/health.js',
  '/src/utils/workerLink.js',
  '/src/utils/helpers.js',
  '/src/utils/palmModel.js',
  '/src/utils/passport.js',
  '/src/utils/photoCheck.js',
  '/src/utils/qrgen.js',
  '/src/utils/seed.js',
  '/src/utils/summary.js',
  '/src/utils/weather.js',
  '/src/utils/weatherLog.js',
  '/src/utils/weight.js',
  '/src/utils/whatsapp.js',
  '/src/utils/yieldPredict.js',
  '/src/utils/jobs.js',
];

// ── Install ───────────────────────────────────────────────────────────────────
self.addEventListener('install', evt => {
  self.skipWaiting(); // activate immediately, don't wait for old SW to die
  evt.waitUntil(
    caches.open(CACHE).then(cache =>
      // allSettled: one slow or missing file won't abort the whole install
      // cache: 'reload' skips the browser's own HTTP cache. Without it an update
      // can save old CSS or HTML next to new code, which breaks the page.
      Promise.allSettled(SHELL.map(url => cache.add(new Request(url, { cache: 'reload' }))))
    )
  );
});

// ── Activate ──────────────────────────────────────────────────────────────────
self.addEventListener('activate', evt => {
  evt.waitUntil((async () => {
    const old = (await caches.keys()).filter(k => k !== CACHE && k !== HEAVY_CACHE);
    // Keep big files an older version already downloaded.
    const heavy = await caches.open(HEAVY_CACHE);
    for (const url of HEAVY) {
      if (await heavy.match(url)) continue;
      const hit = await caches.match(url);
      if (hit) await heavy.put(url, hit);
    }
    await Promise.all(old.map(k => caches.delete(k)));
    await self.clients.claim(); // take control of open tabs immediately
    // After an update, reload open tabs once so nobody stays on the old version.
    if (old.length) {
      const tabs = await self.clients.matchAll({ type: 'window' });
      tabs.forEach(tab => tab.navigate(tab.url).catch(() => {}));
    }
  })());
});

// ── Big files ─────────────────────────────────────────────────────────────────
// The page asks for these once it has loaded, so they never hold up an update.
self.addEventListener('message', evt => {
  if (evt.data !== 'cache-heavy') return;
  evt.waitUntil((async () => {
    const heavy = await caches.open(HEAVY_CACHE);
    for (const url of HEAVY) {
      if (!(await heavy.match(url))) await heavy.add(url).catch(() => {});
    }
  })());
});

// ── Fetch ─────────────────────────────────────────────────────────────────────
self.addEventListener('fetch', evt => {
  const { request } = evt;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  // Never intercept backend API calls (port 8000 or 8001)
  if (url.hostname === 'localhost' && (url.port === '8000' || url.port === '8001')) return;

  // Network-first for live weather data (stale weather is worse than no weather)
  if (url.hostname.includes('open-meteo.com')) {
    evt.respondWith(networkFirst(request));
    return;
  }

  // Network-first for Google Fonts (always want latest, fall back to cached)
  if (url.hostname.includes('fonts.googleapis.com') || url.hostname.includes('fonts.gstatic.com')) {
    evt.respondWith(networkFirst(request));
    return;
  }

  // Cache-first for everything else (CDN libs, app files, model weights)
  evt.respondWith(cacheFirst(request));
});

// ── Strategies ────────────────────────────────────────────────────────────────
async function cacheFirst(request) {
  const cached = await caches.match(request);
  if (cached) return cached;
  try {
    const response = await fetch(request);
    if (response.ok || response.type === 'opaque') {
      const cache = await caches.open(HEAVY.includes(new URL(request.url).pathname) ? HEAVY_CACHE : CACHE);
      cache.put(request, response.clone());
    }
    return response;
  } catch {
    return new Response('Ezba is offline and this resource is not cached.', {
      status: 503,
      headers: { 'Content-Type': 'text/plain' },
    });
  }
}

async function networkFirst(request) {
  try {
    const response = await fetch(request);
    if (response.ok) {
      const cache = await caches.open(CACHE);
      cache.put(request, response.clone());
    }
    return response;
  } catch {
    const cached = await caches.match(request);
    return cached || new Response('Offline', { status: 503 });
  }
}
