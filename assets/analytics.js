/* Google Analytics 4: asynchronous loading and infrequent gameplay events. */
(function () {
  'use strict';
  const id = document.querySelector('meta[name="google-analytics-id"]')?.content.trim();
  const local = window.location.protocol === 'file:' ||
    ['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname);
  if (local || !/^G-[A-Z0-9]+$/.test(id || '')) return;

  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  window.gtag = gtag;
  gtag('js', new Date());
  gtag('config', id, {
    allow_google_signals: false,
    allow_ad_personalization_signals: false
  });
  // Events are infrequent actions, never per-frame telemetry or save contents.
  const events = new Set(['dive_planner_open', 'dive_start', 'dive_end', 'dive_shop_open']);
  window.MegAnalytics = Object.freeze({
    track(name, parameters = {}) {
      if (events.has(name)) gtag('event', name, { ...parameters, send_to: id });
    }
  });
  const script = document.createElement('script');
  script.async = true;
  script.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(id);
  document.head.appendChild(script);
})();
