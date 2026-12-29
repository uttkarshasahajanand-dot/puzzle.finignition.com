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

// ---------------------------------------------------------------- ad and reward rules
// UTM visitor = arrived with utm_campaign=allcountry (remembered for the session).
//   UTM mobile:     rewarded ad 1.2s after load (once), clicks 1-4 rewarded, 5+ interstitial
//   Non-UTM mobile: interstitial on every click
//   PC:             interstitial on every 5th click, with or without UTM
// A "click" is a tap on a button or link. The welcome quiz and watch-ad buttons have their own ads.
(function () {
  var store = window.sessionStorage;
  if (new URLSearchParams(location.search).get("utm_campaign") === "allcountry") store.setItem("bfg_utm", "1");
  var utm = store.getItem("bfg_utm") === "1";
  var mobile = /Android|iPhone|iPad|iPod|Mobi/i.test(navigator.userAgent) ||
    (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);

  // If Google never answers (blocked, offline, not approved), finish the ad break anyway
  // so that a button can never stay stuck on "Loading ad".
  var request = window.adBreak;
  window.adBreak = function (o) {
    var started = false, expired = false;
    var timer = setTimeout(function () {
      if (started) return;
      expired = true;
      if (o.adBreakDone) o.adBreakDone({ breakStatus: "timeout" });
      else if (o.afterAd) o.afterAd();
    }, 5000);
    var copy = Object.assign({}, o);
    ["beforeAd", "beforeReward", "adBreakDone"].forEach(function (key) {
      copy[key] = function (arg) {
        if (expired) return;
        started = true;
        clearTimeout(timer);
        if (o[key]) o[key](arg);
      };
    });
    request(copy);
  };

  function once(fn) {
    var called = false;
    return function (arg) { if (!called) { called = true; fn(arg); } };
  }

  function interstitial(name, done) {
    var finish = once(done);
    try { window.adBreak({ type: "next", name: name, afterAd: finish, adBreakDone: finish }); }
    catch (e) { finish(); }
  }

  // rewarded ad with no popup of its own; done(true) only if it was watched to the end
  function rewarded(name, done) {
    var viewed = false, finish = once(done);
    try {
      window.adBreak({
        type: "reward", name: name,
        beforeReward: function (show) { show(); },
        adViewed: function () { viewed = true; },
        adDismissed: function () { viewed = false; },
        adBreakDone: function () { finish(viewed); }
      });
    } catch (e) { finish(false); }
  }

  // the Watch Ads popup (reward-ad-handler): shows the coins, credits them after a full view
  function watchAdsPopup(name, done) {
    var finish = once(done);
    if (typeof window.rewardAdHandler !== "function") return finish();
    var button = document.createElement("button");
    window.rewardAdHandler({ button: button, adName: name, source: name, onComplete: finish });
    if (!button.disabled) finish(); // another reward ad is already running
  }

  window.BFG_ADS = { utm: utm, mobile: mobile, rewarded: rewarded };

  var CLICKABLE = 'a[href], button, input[type="submit"], input[type="button"], [role="button"], [onclick], [data-bs-toggle], .header-menu-icon';
  var NOT_COUNTED = '#rewardAdConsentModal, #rewardAdStatusModal, #introQuickStart, #introWonCoinsModal, ' +
    '#introWrongAnswerModal, #earnFreeCoinsBtn, #homeEarnFreeCoinsBtn, #quizResultBonusBtn, #watchAdForHintBtn, ' +
    '#quizContinueAdBtn, .btn-close, [data-bs-dismiss]';
  var busy = false;

  function adFor(count) {
    if (!mobile) return count % 5 === 0 ? "interstitial" : "";
    if (utm && count <= 4) return "rewarded";
    return "interstitial";
  }

  window.addEventListener("click", function (e) {
    if (!e.isTrusted || !e.target.closest) return;
    var el = e.target.closest(CLICKABLE);
    if (!el || e.target.closest(NOT_COUNTED)) return;
    function hold() { e.preventDefault(); e.stopImmediatePropagation(); }
    if (busy) return hold();

    var count = (parseInt(store.getItem("bfg_clicks"), 10) || 0) + 1;
    store.setItem("bfg_clicks", String(count));
    var type = adFor(count);
    if (!type) return;

    // show the ad first, then carry out what was clicked
    hold();
    busy = true;
    var resume = function () {
      setTimeout(function () { busy = false; el.click(); }, type === "rewarded" ? 400 : 0);
    };
    if (type === "rewarded") watchAdsPopup("click-reward", resume);
    else interstitial("click-interstitial", resume);
  }, true);

  // UTM visitors see the coin amount on the other watch-ad popups too
  document.addEventListener("DOMContentLoaded", function () {
    if (!utm) return;
    var coins = " (+" + window.SITE_CONFIG.rewardCoins + " coins)";
    ["quizContinueAdBtn", "watchAdForHintBtn"].forEach(function (id) {
      var button = document.getElementById(id);
      if (button) button.appendChild(document.createTextNode(coins));
    });
  });

  if (utm && mobile) {
    window.addEventListener("load", function () {
      setTimeout(function show() {
        if (store.getItem("bfg_load_ad")) return;
        if (busy || document.querySelector(".modal.show")) return void setTimeout(show, 1000);
        store.setItem("bfg_load_ad", "1");
        busy = true;
        watchAdsPopup("pageload-reward", function () { busy = false; });
      }, 1200);
    });
  }
})();
