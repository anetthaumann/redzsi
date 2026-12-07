/* =========================================
   REDZSI RENT SZEGED – SÜTIKEZELŐ
   ========================================= */

(function () {
  "use strict";

  /* ALAPBEÁLLÍTÁSOK */

  const STORAGE_KEY = "redzsi_cookie_consent";
  const CONSENT_VERSION = "1.0";
  const CONSENT_DAYS = 180;

  const GA_ID = "G-WTJY2WJM1M";
  const META_PIXEL_ID = "3391493427720790";

  const DEFAULT_CONSENT = {
    necessary: true,
    analytics: false,
    marketing: false,
    maps: false
  };

  let currentConsent = null;
  let analyticsLoaded = false;
  let marketingLoaded = false;


  /* MENTETT BEÁLLÍTÁSOK BEOLVASÁSA */

  function readConsent() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);

      if (!raw) return null;

      const saved = JSON.parse(raw);

      if (
        !saved ||
        saved.version !== CONSENT_VERSION ||
        !Number.isFinite(saved.expiresAt) ||
        Date.now() >= saved.expiresAt ||
        typeof saved.analytics !== "boolean" ||
        typeof saved.marketing !== "boolean" ||
        typeof saved.maps !== "boolean"
      ) {
        localStorage.removeItem(STORAGE_KEY);
        return null;
      }

      return saved;

    } catch (error) {
      return null;
    }
  }


  /* BEÁLLÍTÁSOK MENTÉSE */

  function saveConsent(settings) {
    const now = Date.now();

    const consent = {
      version: CONSENT_VERSION,
      necessary: true,
      analytics: settings.analytics === true,
      marketing: settings.marketing === true,
      maps: settings.maps === true,
      savedAt: new Date(now).toISOString(),
      expiresAt: now + CONSENT_DAYS * 86400000
    };

    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(consent)
      );
    } catch (error) {
      return null;
    }

    return consent;
  }


  /* GOOGLE ANALYTICS */

  function loadAnalytics() {
    if (document.body.dataset.noTracking === "true") return;
    if (analyticsLoaded) return;

    analyticsLoaded = true;

    window["ga-disable-" + GA_ID] = false;

    window.dataLayer = window.dataLayer || [];

    window.gtag = function () {
      window.dataLayer.push(arguments);
    };

    window.gtag("consent", "default", {
      analytics_storage: "granted",
      ad_storage: "denied",
      ad_user_data: "denied",
      ad_personalization: "denied"
    });

    window.gtag("js", new Date());

    window.gtag("config", GA_ID, {
      allow_google_signals: false,
      allow_ad_personalization_signals: false
    });

    const script = document.createElement("script");

    script.async = true;
    script.src =
      "https://www.googletagmanager.com/gtag/js?id=" +
      GA_ID;

    document.head.appendChild(script);
  }


  /* META PIXEL */

  function loadMarketing() {
    if (document.body.dataset.noTracking === "true") return;
    if (marketingLoaded) return;

    marketingLoaded = true;

    if (!window.fbq) {
      const fbq = function () {
        if (fbq.callMethod) {
          fbq.callMethod.apply(fbq, arguments);
        } else {
          fbq.queue.push(arguments);
        }
      };

      window.fbq = fbq;
      window._fbq = fbq;

      fbq.push = fbq;
      fbq.loaded = true;
      fbq.version = "2.0";
      fbq.queue = [];

      const script = document.createElement("script");

      script.async = true;
      script.src =
        "https://connect.facebook.net/en_US/fbevents.js";

      document.head.appendChild(script);
    }

    window.fbq("consent", "grant");
    window.fbq("init", META_PIXEL_ID);
    window.fbq("track", "PageView");
  }


  /* GOOGLE TÉRKÉP */

  function updateMaps(allowed) {
    const frames = document.querySelectorAll(
      "iframe[data-redzsi-map-src]"
    );

    frames.forEach(function (frame) {
      if (allowed) {
        if (!frame.hasAttribute("src")) {
          frame.setAttribute(
            "src",
            frame.dataset.redzsiMapSrc
          );
        }

        frame.hidden = false;

      } else {
        frame.hidden = true;
        frame.removeAttribute("src");
      }
    });

    document.querySelectorAll(
      ".redzsi-map-notice"
    ).forEach(function (notice) {
      notice.hidden = allowed;
    });
  }


  /* SAJÁT DOMAINEN TÁROLT KÖVETŐSÜTIK TÖRLÉSE */

  function deleteTrackingCookies(category) {
    const names = document.cookie
      .split(";")
      .map(function (cookie) {
        return cookie.trim().split("=")[0];
      });

    const domains = [
  "",
  location.hostname,
  "redzsirentszeged.hu",
  ".redzsirentszeged.hu"
];

if (location.hostname.endsWith(".github.dev")) {
  domains.push(".github.dev");
}

    names.forEach(function (name) {
      const analyticsCookie =
        name === "_ga" ||
        name.startsWith("_ga_") ||
        name === "_gid" ||
        name.startsWith("_gat");

      const marketingCookie =
        name === "_fbp" ||
        name === "_fbc";

      const shouldDelete =
        (category === "analytics" && analyticsCookie) ||
        (category === "marketing" && marketingCookie);

      if (!shouldDelete) return;

      domains.forEach(function (domain) {
        document.cookie =
          name +
          "=; Max-Age=0; Path=/" +
          (domain ? "; Domain=" + domain : "");
      });
    });
  }


  /* HOZZÁJÁRULÁS ALKALMAZÁSA */

  function applyConsent(consent) {
    const settings = consent || DEFAULT_CONSENT;

    window["ga-disable-" + GA_ID] =
      !settings.analytics;

    if (settings.analytics) {
      loadAnalytics();
    } else {
      deleteTrackingCookies("analytics");
    }

    if (settings.marketing) {
      loadMarketing();
    } else {
      deleteTrackingCookies("marketing");
    }

    updateMaps(settings.maps);
  }


  /* SÜTIKEZELŐ ABLAK LÉTREHOZÁSA */

  function createBanner() {
    const banner = document.createElement("section");

    banner.id = "redzsi-cookie-banner";
    banner.className = "redzsi-cookie";
    banner.hidden = true;

    banner.setAttribute("role", "region");
    banner.setAttribute(
      "aria-labelledby",
      "redzsi-cookie-title"
    );

    banner.innerHTML = `
      <h2
        id="redzsi-cookie-title"
        class="redzsi-cookie__title">
        Sütibeállítások
      </h2>

      <p class="redzsi-cookie__intro">
        Weboldalunk sütiket használ a megfelelő működés,
        a látogatottság elemzése és a marketingtevékenység
        támogatása érdekében. Ön dönthet arról, mely
        sütik használatát és külső tartalmak betöltését
        engedélyezi.
      </p>

      <div class="redzsi-cookie__actions">

        <button
          type="button"
          class="redzsi-cookie__button"
          id="redzsi-cookie-accept">
          Összes elfogadása
        </button>

        <button
          type="button"
          class="redzsi-cookie__button"
          id="redzsi-cookie-reject">
          Összes elutasítása
        </button>

      </div>

      <button
        type="button"
        class="redzsi-cookie__button
               redzsi-cookie__button--settings"
        id="redzsi-cookie-settings-button"
        aria-expanded="false"
        aria-controls="redzsi-cookie-settings">
        Egyéni beállítások
      </button>

      <div
        class="redzsi-cookie__settings"
        id="redzsi-cookie-settings"
        hidden>

        <label class="redzsi-cookie__category">

          <input type="checkbox" checked disabled>

          <span class="redzsi-cookie__category-content">

            <span class="redzsi-cookie__category-title">
              Szükséges sütik
            </span>

            <span class="redzsi-cookie__category-description">
              A sütibeállítások megjegyzését biztosítják.
            </span>

            <span class="redzsi-cookie__always-active">
              Mindig aktív
            </span>

          </span>

        </label>

        <label class="redzsi-cookie__category">

          <input
            type="checkbox"
            id="redzsi-cookie-analytics">

          <span class="redzsi-cookie__category-content">

            <span class="redzsi-cookie__category-title">
              Statisztikai sütik
            </span>

            <span class="redzsi-cookie__category-description">
              Segítenek megérteni, hogyan használják
              a látogatók a weboldalt. (Google Analytics)
            </span>

          </span>

        </label>

        <label class="redzsi-cookie__category">

          <input
            type="checkbox"
            id="redzsi-cookie-marketing">

          <span class="redzsi-cookie__category-content">

            <span class="redzsi-cookie__category-title">
              Marketingcélú sütik
            </span>

            <span class="redzsi-cookie__category-description">
              Segítik a hirdetések személyre szabását
              és eredményességük mérését. (Meta Pixel)
            </span>

          </span>

        </label>

        <label class="redzsi-cookie__category">

          <input
            type="checkbox"
            id="redzsi-cookie-maps">

          <span class="redzsi-cookie__category-content">

            <span class="redzsi-cookie__category-title">
              Külső tartalmak
            </span>

            <span class="redzsi-cookie__category-description">
              Lehetővé teszik az interaktív térkép
              megjelenítését. (Google Térkép)
            </span>

          </span>

        </label>

        <button
          type="button"
          class="redzsi-cookie__button
                 redzsi-cookie__button--save"
          id="redzsi-cookie-save">
          Beállítások mentése
        </button>

      </div>

      <p class="redzsi-cookie__privacy">
        <a
          href="sutik.html"
          target="_blank"
          rel="noopener noreferrer">
          Adatkezelési és sütikezelési tájékoztató
        </a>
      </p>

      <p id="redzsi-cookie-status"
         role="status"
         hidden></p>
    `;

    document.body.appendChild(banner);
  }


  /* SÜTIKEZELŐ MEGNYITÁSA */

  function openBanner(expanded = false) {
    const settings =
      currentConsent || DEFAULT_CONSENT;

    document.getElementById(
      "redzsi-cookie-analytics"
    ).checked = settings.analytics;

    document.getElementById(
      "redzsi-cookie-marketing"
    ).checked = settings.marketing;

    document.getElementById(
      "redzsi-cookie-maps"
    ).checked = settings.maps;

    document.getElementById(
      "redzsi-cookie-settings"
    ).hidden = !expanded;

    document.getElementById(
      "redzsi-cookie-settings-button"
    ).setAttribute(
      "aria-expanded",
      String(expanded)
    );

    document.getElementById(
      "redzsi-cookie-status"
    ).hidden = true;

    document.getElementById(
      "redzsi-cookie-banner"
    ).hidden = false;

    document.getElementById(
      "redzsi-cookie-accept"
    ).focus();
  }


  /* DÖNTÉS VÉGLEGESÍTÉSE */

  function finishConsent(settings) {
    const previous =
      currentConsent || DEFAULT_CONSENT;

    const revokeAnalytics =
      previous.analytics && !settings.analytics;

    const revokeMarketing =
      previous.marketing && !settings.marketing;

    const saved = saveConsent(settings);

    if (revokeAnalytics) {
      window["ga-disable-" + GA_ID] = true;

      if (window.gtag) {
        window.gtag("consent", "update", {
          analytics_storage: "denied"
        });
      }

      deleteTrackingCookies("analytics");
    }

    if (revokeMarketing) {
      if (window.fbq) {
        window.fbq("consent", "revoke");
      }

      deleteTrackingCookies("marketing");
    }

    if (!saved) {
      currentConsent = null;

      try {
        localStorage.removeItem(STORAGE_KEY);
      } catch (error) {
        // A böngésző nem engedi a tárolást.
      }

      window["ga-disable-" + GA_ID] = true;

      if (window.fbq) {
        window.fbq("consent", "revoke");
      }

      applyConsent(DEFAULT_CONSENT);

      const status = document.getElementById(
        "redzsi-cookie-status"
      );

      status.textContent =
        "A böngésző nem engedélyezi a beállítások " +
        "mentését. Az opcionális szolgáltatások " +
        "letiltva maradnak.";

      status.hidden = false;

      return;
    }

    currentConsent = saved;

    if (revokeAnalytics || revokeMarketing) {
      location.reload();
      return;
    }

    applyConsent(currentConsent);

    document.getElementById(
      "redzsi-cookie-banner"
    ).hidden = true;
  }


  /* GOMBOK MŰKÖDÉSE */

  function bindButtons() {
    document.getElementById(
      "redzsi-cookie-accept"
    ).addEventListener("click", function () {
      finishConsent({
        analytics: true,
        marketing: true,
        maps: true
      });
    });

    document.getElementById(
      "redzsi-cookie-reject"
    ).addEventListener("click", function () {
      finishConsent(DEFAULT_CONSENT);
    });

    document.getElementById(
      "redzsi-cookie-settings-button"
    ).addEventListener("click", function () {
      const panel = document.getElementById(
        "redzsi-cookie-settings"
      );

      panel.hidden = !panel.hidden;

      this.setAttribute(
        "aria-expanded",
        String(!panel.hidden)
      );
    });

    document.getElementById(
      "redzsi-cookie-save"
    ).addEventListener("click", function () {
      finishConsent({
        analytics: document.getElementById(
          "redzsi-cookie-analytics"
        ).checked,

        marketing: document.getElementById(
          "redzsi-cookie-marketing"
        ).checked,

        maps: document.getElementById(
          "redzsi-cookie-maps"
        ).checked
      });
    });

    document.addEventListener(
      "click",
      function (event) {
        const button = event.target.closest(
          ".redzsi-cookie-reopen"
        );

        if (button) {
          event.preventDefault();
          openBanner(false);
        }
      }
    );
  }


  /* SÜTIBEÁLLÍTÁSOK A LÁBLÉCBEN */

  function createFooterButton() {
    const footer = document.querySelector(
      ".footer-links"
    ) || document.querySelector(
      ".footer .container"
    );

    if (!footer) return;

    if (footer.querySelector(
      ".redzsi-cookie-reopen"
    )) return;

    const button = document.createElement("button");

    button.type = "button";
    button.className = "redzsi-cookie-reopen";
    button.textContent = "Sütibeállítások";

    footer.appendChild(button);
  }


  /* MÁS BÖNGÉSZŐFÜLÖN MÓDOSÍTOTT BEÁLLÍTÁSOK */

  window.addEventListener(
    "storage",
    function (event) {
      if (
        event.key === STORAGE_KEY ||
        event.key === null
      ) {
        location.reload();
      }
    }
  );


  /* INDÍTÁS */

  function init() {
    currentConsent = readConsent();

    createBanner();
    bindButtons();
    createFooterButton();

    applyConsent(currentConsent);

    if (
      !currentConsent &&
      document.body.dataset.noTracking !== "true"
    ) {
      openBanner(false);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener(
      "DOMContentLoaded",
      init
    );
  } else {
    init();
  }

})();