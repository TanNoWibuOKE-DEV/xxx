import { resolveApiUrl } from './api';

type EventMeta = Record<string, string | number | boolean>;

type UtmState = {
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
};

const SESSION_KEY = 'vttd_sid';
const UTM_KEY = 'vttd_utm';

let initialized = false;
let memorySid = '';
let lastTrackedPath = '';
let lastTrackedAt = 0;

function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `sid_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

function getSessionId(): string {
  try {
    let sid = sessionStorage.getItem(SESSION_KEY);
    if (!sid) {
      sid = generateId();
      sessionStorage.setItem(SESSION_KEY, sid);
    }
    return sid;
  } catch {
    if (!memorySid) memorySid = generateId();
    return memorySid;
  }
}

function getUtmParams(): UtmState {
  try {
    const params = new URLSearchParams(window.location.search);
    const utmSource = params.get('utm_source')?.trim().slice(0, 100);
    const utmMedium = params.get('utm_medium')?.trim().slice(0, 100);
    const utmCampaign = params.get('utm_campaign')?.trim().slice(0, 100);
    if (utmSource || utmMedium || utmCampaign) {
      const next: UtmState = {
        ...(utmSource ? { utmSource } : {}),
        ...(utmMedium ? { utmMedium } : {}),
        ...(utmCampaign ? { utmCampaign } : {})
      };
      sessionStorage.setItem(UTM_KEY, JSON.stringify(next));
      return next;
    }
    const saved = sessionStorage.getItem(UTM_KEY);
    return saved ? JSON.parse(saved) : {};
  } catch {
    return {};
  }
}

function loadScriptOnce(id: string, src: string, attrs: Record<string, string> = {}) {
  if (typeof document === 'undefined' || document.getElementById(id)) return;
  const s = document.createElement('script');
  s.id = id;
  s.src = src;
  s.async = true;
  for (const [k, v] of Object.entries(attrs)) {
    s.setAttribute(k, v);
  }
  document.head.appendChild(s);
}

function getScreenInfo(): string | undefined {
  if (typeof window === 'undefined') return undefined;
  return `${window.innerWidth}x${window.innerHeight}`;
}

function postTelemetry(payload: Record<string, any>) {
  if (typeof window === 'undefined') return;
  const url = resolveApiUrl('/api/analytics/collect');
  try {
    fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      keepalive: true,
      body: JSON.stringify(payload)
    }).catch(() => {});
  } catch {}
}

export function initAnalytics() {
  if (initialized || typeof window === 'undefined') return;
  initialized = true;

  const env = (import.meta as any).env || {};
  const gaId = String(env.VITE_GA_MEASUREMENT_ID || '').trim();
  const enableVercel = String(env.VITE_ENABLE_VERCEL_ANALYTICS || '').trim() === 'true';
  const umamiId = String(env.VITE_UMAMI_WEBSITE_ID || '').trim();
  const umamiSrc = String(env.VITE_UMAMI_SRC || 'https://cloud.umami.is/script.js').trim();

  if (gaId) {
    (window as any).dataLayer = (window as any).dataLayer || [];
    (window as any).gtag =
      (window as any).gtag ||
      function gtag() {
        (window as any).dataLayer.push(arguments);
      };
    (window as any).gtag('js', new Date());
    (window as any).gtag('config', gaId, { send_page_view: false, anonymize_ip: true });
    loadScriptOnce('vttd-ga4', `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(gaId)}`);
  }

  if (enableVercel) {
    (window as any).va =
      (window as any).va ||
      function va() {
        ((window as any).vaq = (window as any).vaq || []).push(arguments);
      };
    loadScriptOnce('vttd-vercel-analytics', '/_vercel/insights/script.js', { 'data-sdkn': 'vantanthedev-analytics' });
  }

  if (umamiId && umamiSrc) {
    loadScriptOnce('vttd-umami', umamiSrc, { 'data-website-id': umamiId });
  }

  // Capture navigation load timing once page settles
  const sendVitals = () => {
    window.setTimeout(() => {
      try {
        const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
        if (!nav || nav.loadEventEnd <= 0) return;
        const loadMs = Math.min(600_000, Math.max(0, Math.round(nav.loadEventEnd - nav.startTime)));
        const ttfbMs = Math.min(600_000, Math.max(0, Math.round(nav.responseStart - nav.requestStart)));
        const domReadyMs = Math.min(600_000, Math.max(0, Math.round(nav.domContentLoadedEventEnd - nav.startTime)));

        postTelemetry({
          sessionId: getSessionId(),
          eventType: 'web_vitals',
          eventName: 'page_load_timing',
          path: `${window.location.pathname}${window.location.search}`,
          durationMs: loadMs,
          screen: getScreenInfo(),
          language: navigator.language,
          meta: { ttfbMs, domReadyMs, loadMs }
        });
      } catch {}
    }, 350);
  };

  if (document.readyState === 'complete') {
    sendVitals();
  } else {
    window.addEventListener('load', sendVitals, { once: true });
  }
}

export function trackPageView(path: string, title?: string) {
  if (typeof window === 'undefined') return;
  const now = Date.now();
  if (path === lastTrackedPath && now - lastTrackedAt < 500) {
    return;
  }
  lastTrackedPath = path;
  lastTrackedAt = now;

  const utm = getUtmParams();
  postTelemetry({
    sessionId: getSessionId(),
    eventType: 'page_view',
    eventName: 'page_view',
    path,
    pageTitle: title || document.title,
    referrer: document.referrer || undefined,
    ...utm,
    screen: getScreenInfo(),
    language: navigator.language
  });

  const gtag = (window as any).gtag;
  if (typeof gtag === 'function') {
    gtag('event', 'page_view', {
      page_path: path,
      page_title: title || document.title
    });
  }
}

export function trackEvent(eventName: string, meta?: EventMeta, pathOverride?: string) {
  if (typeof window === 'undefined') return;
  const path = pathOverride || `${window.location.pathname}${window.location.search}`;
  const utm = getUtmParams();

  postTelemetry({
    sessionId: getSessionId(),
    eventType: 'event',
    eventName,
    path,
    pageTitle: document.title,
    ...utm,
    screen: getScreenInfo(),
    language: navigator.language,
    meta
  });

  const gtag = (window as any).gtag;
  if (typeof gtag === 'function') {
    gtag('event', eventName, meta || {});
  }

  const va = (window as any).va;
  if (typeof va === 'function') {
    try {
      va('event', { name: eventName, data: meta });
    } catch {}
  }

  const umami = (window as any).umami;
  if (umami && typeof umami.track === 'function') {
    try {
      umami.track(eventName, meta);
    } catch {}
  }
}
