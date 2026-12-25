/**
 * Performance Core - Ad-revenue-safe loader for quiz/ad sites
 * - Above-fold ads: init immediately when AdSense ready (no delay)
 * - Below-fold ads: lazy load via IntersectionObserver, 300px preload for viewability
 * - CLS: fixed slot dimensions; analytics via requestIdleCallback
 */
(function() {
    'use strict';

    window.requestIdleCallback = window.requestIdleCallback || function(cb) {
        return setTimeout(function() { cb({ didTimeout: false, timeRemaining: function() { return 50; } }); }, 1);
    };
    window.cancelIdleCallback = window.cancelIdleCallback || clearTimeout;

    function hasUnfilledAdsenseSlot() {
        return !!document.querySelector('ins.adsbygoogle:not([data-ad-status="filled"]):not([data-ad-status="unfilled"])');
    }

    function pushAdsenseIfNeeded() {
        if (typeof window.adsbygoogle === 'undefined' || !window.adsbygoogle.push) return false;
        if (!hasUnfilledAdsenseSlot()) return false;
        try {
            (window.adsbygoogle = window.adsbygoogle || []).push({});
            return true;
        } catch (e) {
            return false;
        }
    }

    function injectLazyAd(slot) {
        var cfg = slot.getAttribute('data-ad-config');
        if (!cfg) return;
        try {
            var c = JSON.parse(cfg);
            var wrapper = slot.querySelector('.ad-lazy-placeholder');
            if (!wrapper) return;
            var ins = document.createElement('ins');
            ins.className = 'adsbygoogle';
            ins.style.display = 'block';
            ins.setAttribute('data-ad-client', c.client);
            ins.setAttribute('data-ad-slot', c.slot);
            ins.setAttribute('data-ad-format', c.format);
            ins.setAttribute('data-full-width-responsive', 'true');
            if (c.layout) ins.setAttribute('data-ad-layout', c.layout);
            if (c.layoutKey) ins.setAttribute('data-ad-layout-key', c.layoutKey);
            wrapper.parentNode.replaceChild(ins, wrapper);
            pushAdsenseIfNeeded();
        } catch (e) {}
    }

    function initLazyAds() {
        var slots = document.querySelectorAll('.ad-slot-inner[data-ad-lazy="1"]');
        if (!slots.length) return;
        var observer = new IntersectionObserver(function(entries) {
            entries.forEach(function(entry) {
                if (!entry.isIntersecting) return;
                var slot = entry.target;
                if (slot.dataset.adInitialized === '1') return;
                slot.dataset.adInitialized = '1';
                observer.unobserve(slot);
                if (typeof window.adsbygoogle !== 'undefined' && window.adsbygoogle.push) {
                    injectLazyAd(slot);
                } else {
                    slot.dataset.adPending = '1';
                }
            });
        }, { rootMargin: '300px', threshold: 0.01 });
        slots.forEach(function(s) { observer.observe(s); });
    }

    function processPendingLazyAds() {
        document.querySelectorAll('.ad-slot-inner[data-ad-pending="1"]').forEach(function(slot) {
            slot.removeAttribute('data-ad-pending');
            injectLazyAd(slot);
        });
    }

    function initEagerAds() {
        var slots = document.querySelectorAll('.ad-slot-inner:not([data-ad-lazy="1"]) ins.adsbygoogle');
        if (!slots.length) return;
        if (window.__adsenseDisplayPushed) return;
        if (pushAdsenseIfNeeded()) {
            window.__adsenseDisplayPushed = true;
            processPendingLazyAds();
        }
    }

    // Expose for layout: call when AdSense script added to init above-fold ads immediately
    window.__adPerfInitEager = initEagerAds;

    // Fallback: if layout doesn't call, init when DOM ready (ad script may already be loading)
    function scheduleEager() {
        if (window.__adsenseDisplayPushed) return;
        requestIdleCallback(function() { initEagerAds(); }, { timeout: 800 });
    }
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', scheduleEager);
    } else {
        scheduleEager();
    }

    function scheduleLazy() {
        requestIdleCallback(function() { initLazyAds(); }, { timeout: 2500 });
    }
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', scheduleLazy);
    } else {
        scheduleLazy();
    }
    window.addEventListener('load', scheduleLazy);
})();
