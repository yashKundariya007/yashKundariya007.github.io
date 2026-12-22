/* Cookie consent, Meta Pixel and Google Analytics for garbhamantra.com.
   Both load only after the visitor taps "Okay, it works for me". Until then (or after "Decline") nothing is sent.
   Google Analytics never loads on /thanks/: the payment id can be in that page's address.
   Pages call gmTrack(event, params, eventId); calls made before consent wait in a queue and are
   sent if the visitor accepts on this page, or dropped if they decline.
   Never include this script on /download/ (its URL holds the buyer's personal token). */
(function () {
  var PIXEL_ID = "2303970480378834";
  var GA_ID = "G-P36XZ11QQ3";
  // "all" = Pixel + Analytics, "no" = neither. "yes" = accepted before Analytics was added
  // (22 Dec 2026): that covers the Pixel only, so those visitors are asked again.
  var KEY = "gm_consent";
  var queue = [];

  function get() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function set(v) { try { localStorage.setItem(KEY, v); } catch (e) {} }

  function pixelOk() { var c = get(); return c === "yes" || c === "all"; }

  function loadAnalytics() {
    if (window.gtag || /^\/(thanks|download|admin)(\/|$)/.test(location.pathname)) return;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { dataLayer.push(arguments); };
    // Visit statistics only: every advertising use is refused.
    gtag("consent", "default", { analytics_storage: "granted", ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied" });
    gtag("js", new Date());
    gtag("config", GA_ID, { allow_google_signals: false, allow_ad_personalization_signals: false });
    var t = document.createElement("script");
    t.async = true; t.src = "https://www.googletagmanager.com/gtag/js?id=" + GA_ID;
    document.head.appendChild(t);
  }

  function clearCookies() {
    document.cookie.split(";").forEach(function (c) {
      var n = c.split("=")[0].trim();
      if (!/^(_ga|_fbp$|_fbc$)/.test(n)) return;
      ["", ";domain=" + location.hostname, ";domain=." + location.hostname].forEach(function (d) {
        document.cookie = n + "=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/" + d;
      });
    });
  }

  function loadPixel() {
    if (window.fbq) return;
    /* Meta's standard base code */
    !function (f, b, e, v, n, t, s) {
      if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); };
      if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = "2.0"; n.queue = [];
      t = b.createElement(e); t.async = !0; t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s);
    }(window, document, "script", "https://connect.facebook.net/en_US/fbevents.js");
    // No automatic click reports on the thank-you page: its help link contains the payment id.
    if (/^\/thanks(\/|$)/.test(location.pathname)) fbq("set", "autoConfig", false, PIXEL_ID);
    fbq("init", PIXEL_ID);
    fbq("track", "PageView");
    while (queue.length) send(queue.shift());
  }

  function send(e) {
    if (window.gtag && e[0] === "InitiateCheckout") gtag("event", "begin_checkout", { value: e[1].value, currency: e[1].currency });
    e[2] ? fbq("track", e[0], e[1] || {}, { eventID: e[2] }) : fbq("track", e[0], e[1] || {});
  }

  window.gmTrack = function (event, params, eventId) {
    var e = [event, params, eventId];
    if (pixelOk() && window.fbq) send(e);
    else if (get() !== "no") queue.push(e);
  };

  var css =
    ".gm-consent{position:fixed;left:12px;right:12px;bottom:12px;z-index:60;max-width:560px;margin:0 auto;" +
    "background:#fff;border:1px solid #E6E2DA;border-radius:12px;box-shadow:0 18px 40px -18px rgba(43,42,46,.35);" +
    "padding:12px 14px;font-family:Hind,system-ui,sans-serif;font-size:.86rem;line-height:1.55;color:#2B2A2E}" +
    ".gm-consent p{margin:0 0 9px}.gm-consent a{color:#4F63A0}" +
    ".gm-consent .row{display:flex;gap:10px;flex-wrap:wrap}" +
    ".gm-consent button{font:inherit;font-weight:500;border-radius:999px;padding:9px 20px;cursor:pointer}" +
    ".gm-consent .ok{background:#2B2A2E;color:#fff;border:1px solid #2B2A2E}.gm-consent .no{background:#fff;color:#2B2A2E;border:1px solid #2B2A2E}" +
    ".gm-consent button:focus-visible{outline:3px solid #4F63A0;outline-offset:2px}";

  function banner() {
    if (document.querySelector(".gm-consent")) return;
    if (!document.getElementById("gm-consent-css")) {
      var st = document.createElement("style"); st.id = "gm-consent-css"; st.textContent = css; document.head.appendChild(st);
    }
    var d = document.createElement("div");
    d.className = "gm-consent"; d.setAttribute("role", "dialog"); d.setAttribute("aria-label", "Cookie choice");
    d.innerHTML = '<p>We use cookies to provide you with a better user experience. For more details, see our ' +
      '<a href="/privacy/#cookies">Privacy Policy</a>.</p>' +
      '<div class="row"><button type="button" class="ok">Okay, it works for me</button><button type="button" class="no">Decline</button></div>';
    d.querySelector(".ok").onclick = function () { set("all"); d.remove(); loadAnalytics(); loadPixel(); };
    d.querySelector(".no").onclick = function () {
      set("no"); queue = []; d.remove(); clearCookies();
      if (window.fbq || window.gtag) location.reload();   // stop anything already running on this page
    };
    document.body.appendChild(d);
    var bar = document.querySelector(".buybar");   // on phones, sit above the buy button instead of covering it
    if (bar && getComputedStyle(bar).display !== "none") d.style.bottom = bar.offsetHeight + 8 + "px";
  }

  window.gmCookieSettings = function () { try { localStorage.removeItem(KEY); } catch (e) {} banner(); };

  function start() {
    var c = get();
    if (c === "no") clearCookies();   // also removes any that were rewritten while the page was closing
    if (c === "all") loadAnalytics();
    if (pixelOk()) loadPixel();
    if (c !== "all" && c !== "no") banner();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
