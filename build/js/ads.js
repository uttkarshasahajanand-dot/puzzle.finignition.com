// Ads. The AdSense loader and the display units are written into each page's HTML by build.py.
// This file adds the Ad Placement API (interstitial and rewarded) and test mode on local previews.
(function () {
  var C = window.SITE_CONFIG;
  window.adsbygoogle = window.adsbygoogle || [];
  window.adsenseClientId = C.adsenseClient;
  window.adBreak = window.adConfig = function (o) { window.adsbygoogle.push(o); };
  window.adConfig({ preloadAdBreaks: "on", sound: "off" });
  // Request each display unit once, after the page is revealed: a responsive unit asked
  // for while still hidden has no width and AdSense rejects it.
  window.__adsenseDisplayPushed = true; // stops performance-core.js requesting them too
  document.addEventListener("DOMContentLoaded", function () {
    var units = document.querySelectorAll("ins.adsbygoogle[data-ad-slot]");
    var started = Date.now();
    (function wait() {
      var visible = Array.prototype.every.call(units, function (u) { return u.parentNode.offsetWidth > 0; });
      if (document.documentElement.classList.contains("app-ready") && visible || Date.now() - started > 4000) {
        units.forEach(function () { window.adsbygoogle.push({}); });
      } else {
        setTimeout(wait, 50);
      }
    })();
  });

  var loader = document.querySelector('script[src*="adsbygoogle.js"]');
  var ready = function () {
    window.__adsenseReady = true;
    window.dispatchEvent(new Event("adsense-ready"));
  };
  if (loader) loader.addEventListener("load", ready);

  // never request live ads from a local preview
  if (/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname)) {
    if (loader) loader.setAttribute("data-adbreak-test", "on");
    new MutationObserver(function () {
      document.querySelectorAll("ins.adsbygoogle:not([data-adtest])").forEach(function (ins) {
        ins.setAttribute("data-adtest", "on");
      });
    }).observe(document.documentElement, { childList: true, subtree: true });
  }

  if (C.analyticsId || C.googleAdsId) {
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag("js", new Date());
    if (C.analyticsId) window.gtag("config", C.analyticsId);
    if (C.googleAdsId) window.gtag("config", C.googleAdsId);
    var s = document.createElement("script");
    s.async = true;
    s.src = "https://www.googletagmanager.com/gtag/js?id=" + (C.analyticsId || C.googleAdsId);
    document.head.appendChild(s);
  }
})();
