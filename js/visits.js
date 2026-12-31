// Counts visits with PostHog, without cookies or anything stored in the browser.
// Runs only on the real site, so the preview and local copies are never counted.
if (location.hostname === 'r-yoshimoto.github.io') {
  // The project token is public by design. The region is where the PostHog account lives: us or eu
  const token = 'phc_od6URGRyGZfJK6n28U8baDEJEsgpRoFutBM6JFmmjf8d';
  const region = 'us';
  const language = document.documentElement.lang.slice(0, 2);

  const start = () => {
    window.posthog.init(token, {
      api_host: `https://${region}.i.posthog.com`,
      defaults: '2026-01-30',
      cookieless_mode: 'always',
      person_profiles: 'never',
      capture_pageview: true,
      // Also records how far down the page the reader got
      capture_pageleave: true,
      // Everything else stays off
      autocapture: false,
      rageclick: false,
      capture_dead_clicks: false,
      capture_heatmaps: false,
      capture_performance: false,
      capture_exceptions: false,
      disable_session_recording: true,
      disable_surveys: true,
      advanced_disable_flags: true,
      loaded: (posthog) => posthog.register({ language }),
    });
    const count = (name, details) => window.posthog.capture(name, details);
    document.addEventListener('click', (e) => {
      const link = e.target.closest('a[href]');
      if (!link) return;
      const href = link.href;
      if (link.hasAttribute('download')) count('CV downloaded');
      else if (href.startsWith('mailto:')) count(href.includes('subject=') ? 'Tailored CV asked' : 'Contact clicked', { contact: 'Email' });
      else if (href.includes('linkedin.com')) count('Contact clicked', { contact: 'LinkedIn' });
      else if (href.includes('github.com')) count('Contact clicked', { contact: 'GitHub' });
    });
  };

  addEventListener('load', () => {
    const script = document.createElement('script');
    script.src = `https://${region}-assets.i.posthog.com/static/array.js`;
    script.async = true;
    script.onload = start;
    document.head.append(script);
  });
}
