/*
 * Visitor network names for Google Analytics 4.
 *
 * Looks up the network (ASN organisation) the visitor is browsing from, e.g.
 * "Equinor ASA" / "equinor.com", and sends it to GA4. The visitor's IP address
 * itself is never sent to Google Analytics, only the organisation name.
 * IP data by IPinfo (https://ipinfo.io), free "Lite" plan.
 *
 * Setup: paste your IPinfo token below, then in GA4 go to
 * Admin > Data display > Custom definitions > Create custom dimension:
 *   - "Visitor org"    scope User, user property: visitor_org
 *   - "Visitor domain" scope User, user property: visitor_domain
 */
(function () {
  'use strict';

  var IPINFO_TOKEN = '09b84d4d2f18a9';
  var CACHE_KEY = 'visitor_network_v1';

  // Do nothing until a token is set, if GA is missing, or if the visitor asked not to be tracked.
  if (!IPINFO_TOKEN || IPINFO_TOKEN.indexOf('PASTE_') === 0) return;
  if (typeof window.gtag !== 'function' || typeof window.fetch !== 'function') return;
  if (navigator.globalPrivacyControl === true || navigator.doNotTrack === '1') return;

  // GA4 limits user property values to 36 characters.
  function clip(value) {
    return String(value || '(unknown)').slice(0, 36);
  }

  function apply(net, sendEvent) {
    var props = { visitor_org: clip(net.org), visitor_domain: clip(net.domain) };
    window.gtag('set', 'user_properties', props);
    if (sendEvent) {
      window.gtag('event', 'visitor_network', {
        network_org: String(net.org || '(unknown)').slice(0, 100),
        network_domain: String(net.domain || '(unknown)').slice(0, 100),
        network_asn: String(net.asn || '(unknown)')
      });
    }
  }

  // One lookup per browser session; later pages reuse the cached result.
  var cached = null;
  try { cached = JSON.parse(window.sessionStorage.getItem(CACHE_KEY)); } catch (e) { cached = null; }
  if (cached && cached.org) { apply(cached, false); return; }

  window.fetch('https://api.ipinfo.io/lite/me?token=' + encodeURIComponent(IPINFO_TOKEN))
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (d) {
      if (!d) return;
      var net = { org: d.as_name, domain: d.as_domain, asn: d.asn };
      try { window.sessionStorage.setItem(CACHE_KEY, JSON.stringify(net)); } catch (e) { /* storage blocked */ }
      apply(net, true);
    })
    .catch(function () { /* lookup blocked or offline: ignore */ });
})();
