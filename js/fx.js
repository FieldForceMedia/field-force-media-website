/* Field Force Media: cookie choice + small interactions.
   Every effect is desktop-pointer only and off for people who ask for reduced motion. */
(function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var fx = finePointer && !reduce;

  /* ---- Cookie choice ----
     The page head sets Google's consent defaults before analytics loads (see the gtag block).
     This banner records the visitor's choice and updates consent. Decline is as easy as accept. */
  var KEY = 'ffm-consent';
  var saved = null;
  try { saved = localStorage.getItem(KEY); } catch (e) {}
  if (!saved) {
    var bar = document.createElement('div');
    bar.className = 'cookie-bar';
    bar.setAttribute('role', 'region');
    bar.setAttribute('aria-label', 'Cookie choice');
    bar.innerHTML =
      '<p>We use cookies to measure our ads. The site works either way. ' +
      '<a href="/privacy.html">Privacy policy</a></p>' +
      '<div class="cookie-btns"><button type="button" data-c="denied">Decline</button>' +
      '<button type="button" data-c="granted">Accept</button></div>';
    bar.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-c]');
      if (!b) return;
      var v = b.dataset.c;
      try { localStorage.setItem(KEY, v); } catch (err) {}
      if (typeof gtag === 'function') {
        gtag('consent', 'update', { analytics_storage: v, ad_storage: v, ad_user_data: v, ad_personalization: v });
      }
      bar.classList.add('out');
      setTimeout(function () { bar.remove(); }, reduce ? 0 : 250);
    });
    document.body.appendChild(bar);
  }

  /* ---- Contact form: "Sending..." while it submits, so nobody double-taps. ---- */
  document.querySelectorAll('form[action*="ffm-forms"]').forEach(function (f) {
    var btn = f.querySelector('[type="submit"]');
    if (!btn) return;
    var label = btn.textContent;
    f.addEventListener('submit', function () { btn.disabled = true; btn.textContent = 'Sending...'; });
    window.addEventListener('pageshow', function () { btn.disabled = false; btn.textContent = label; });
  });

  /* ---- Lead event for ?sent=1 lives in contact.html only (2026-12-09: this second copy
     double-counted every form lead in GA4). ---- */

  /* ---- Sticky "Book a call" bar on phones, after the first screen. Not on the contact page. ---- */
  if (!/(contact|free-look)(\.html)?$/.test(location.pathname)) {
    var sticky;
    if (document.body.dataset.stickyHref) {
      /* A page can point the bar somewhere else (the ads landing page scrolls to its own calendar). */
      sticky = document.createElement('a');
      sticky.className = 'sticky-cta';
      sticky.href = document.body.dataset.stickyHref;
      sticky.textContent = document.body.dataset.stickyText || 'Book a free strategy call';
    } else {
      /* Two ways in: call/text right now, or book a time (2026-12-09, needs approval). */
      sticky = document.createElement('div');
      sticky.className = 'sticky-cta sticky-split';
      sticky.innerHTML = '<a class="sticky-call" href="tel:+13855433158" aria-label="Call or text Field Force Media at (385) 543-3158">'
        + '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07A19.5 19.5 0 013.42 9a19.79 19.79 0 01-3.07-8.67A2 2 0 012.32 2h3a2 2 0 012 1.72c.127.96.361 1.903.7 2.81a2 2 0 01-.45 2.11L6.91 9.91a16 16 0 006 6l1.27-1.27a2 2 0 012.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0122 16.92z"/></svg>Call or text</a>'
        + '<a class="sticky-book" href="/contact.html">Book a free call</a>';
    }
    document.body.appendChild(sticky);
    document.body.classList.add('has-sticky');
    var showSticky = function () { sticky.classList.toggle('on', window.scrollY > window.innerHeight * 0.8); };
    window.addEventListener('scroll', showSticky, { passive: true });
    showSticky();
  }

  /* ---- GoHighLevel chat bubble (loaded at the end of every page) ----
     On phones it would sit on the sticky "Book a call" bar, so lift it above the bar.
     The bubble lives in the widget's shadow DOM, so the style goes in there. */
  if (document.body.classList.contains('has-sticky')) {
    var tries = 0;
    var liftChat = setInterval(function () {
      var cw = document.querySelector('chat-widget');
      var root = cw && cw.shadowRoot;
      if (root && root.querySelector('#lc_text-widget--btn')) {
        var css = '@media (max-width: 759px) { #lc_text-widget, #lc_text-widget--btn { bottom: 72px !important; } }';
        try {
          var sheet = new CSSStyleSheet();
          sheet.replaceSync(css);
          root.adoptedStyleSheets = root.adoptedStyleSheets.concat(sheet); /* survives the widget re-rendering */
        } catch (e) {
          var st = document.createElement('style');
          st.textContent = css;
          root.appendChild(st);
        }
        clearInterval(liftChat);
      } else if (++tries > 60) { clearInterval(liftChat); }
    }, 500);
  }

  if (!fx) return;

  /* ---- Magnetic primary button: leans up to 6px toward the pointer. Only on [data-magnetic]. ---- */
  document.querySelectorAll('[data-magnetic]').forEach(function (el) {
    var MAX = 6;
    el.addEventListener('pointermove', function (e) {
      var r = el.getBoundingClientRect();
      var x = (e.clientX - (r.left + r.width / 2)) / (r.width / 2);
      var y = (e.clientY - (r.top + r.height / 2)) / (r.height / 2);
      el.style.translate = (x * MAX).toFixed(1) + 'px ' + (y * MAX).toFixed(1) + 'px';
    });
    el.addEventListener('pointerleave', function () { el.style.translate = ''; });
  });

  /* ---- Context cursor: a small label next to the normal cursor, only over [data-cursor] targets. ---- */
  var targets = document.querySelectorAll('[data-cursor]');
  if (targets.length) {
    var tag = document.createElement('div');
    tag.className = 'ctx-cursor';
    tag.setAttribute('aria-hidden', 'true');
    document.body.appendChild(tag);
    var raf = 0, px = 0, py = 0;
    var place = function () { raf = 0; tag.style.transform = 'translate(' + px + 'px,' + py + 'px)'; };
    targets.forEach(function (t) {
      t.addEventListener('pointerenter', function () { tag.textContent = t.dataset.cursor; tag.classList.add('on'); });
      t.addEventListener('pointerleave', function () { tag.classList.remove('on'); });
    });
    window.addEventListener('pointermove', function (e) {
      px = e.clientX + 18; py = e.clientY + 18;
      if (!raf) raf = requestAnimationFrame(place);
    }, { passive: true });
  }

  /* ---- Light parallax on one element ([data-parallax]); moves at most ~8% of its own height. ---- */
  var px0 = document.querySelector('[data-parallax]');
  if (px0) {
    var ticking = false;
    var update = function () {
      ticking = false;
      var r = px0.getBoundingClientRect();
      var vh = window.innerHeight;
      if (r.bottom < 0 || r.top > vh) return;
      var p = (r.top + r.height / 2 - vh / 2) / vh; /* -0.5..0.5 around the middle of the screen */
      px0.style.translate = '0 ' + (p * r.height * -0.08).toFixed(1) + 'px';
    };
    window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
    update();
  }
})();
