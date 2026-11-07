/* Optional analytics (Google Analytics 4).
 *
 * Does nothing until a Measurement ID is set as `ga4Id` in config.js. Tracks
 * the actions that matter for a services business: calls, WhatsApp, email,
 * enquiries and quote requests. IP addresses are anonymised.
 */
(function () {
  "use strict";

  var OBS = (window.OBS = window.OBS || {});
  var id = (window.OBS_CONFIG || {}).ga4Id;

  OBS.track = function (name, params) {
    try {
      if (window.gtag) window.gtag("event", name, params || {});
    } catch (e) {}
  };

  if (id) {
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () {
      window.dataLayer.push(arguments);
    };
    window.gtag("js", new Date());
    window.gtag("config", id, { anonymize_ip: true });
    var s = document.createElement("script");
    s.async = true;
    s.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(id);
    document.head.appendChild(s);
  }

  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("a[href]");
    if (!a) return;
    var href = a.getAttribute("href") || "";
    var where = location.pathname;
    if (href.indexOf("tel:") === 0) OBS.track("click_call", { page: where });
    else if (href.indexOf("wa.me/") !== -1) OBS.track("click_whatsapp", { page: where });
    else if (href.indexOf("mailto:") === 0) OBS.track("click_email", { page: where });
    else if (a.hasAttribute("data-track")) OBS.track(a.getAttribute("data-track"), { page: where });
  });
})();
