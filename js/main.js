/* Field Force Media — main.js */

// Nav scroll behavior
const nav = document.querySelector('.nav');
const onScroll = () => {
  nav?.classList.toggle('scrolled', window.scrollY > 40);
};
window.addEventListener('scroll', onScroll, { passive: true });
onScroll();

// Reveal on scroll
const reveals = document.querySelectorAll('.reveal');
if (reveals.length) {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        e.target.classList.add('visible');
        observer.unobserve(e.target);
      }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
  reveals.forEach(el => observer.observe(el));
}

// Mobile nav toggle
const toggle = document.getElementById('navToggle');
const mobileMenu = document.getElementById('mobileMenu');
toggle?.addEventListener('click', () => {
  mobileMenu?.classList.toggle('open');
  const spans = toggle.querySelectorAll('span');
  if (mobileMenu?.classList.contains('open')) {
    spans[0].style.transform = 'translateY(6.5px) rotate(45deg)';
    spans[1].style.opacity = '0';
    spans[2].style.transform = 'translateY(-6.5px) rotate(-45deg)';
  } else {
    spans[0].style.transform = '';
    spans[1].style.opacity = '';
    spans[2].style.transform = '';
  }
});

// ---- Video testimonials — 3D coverflow carousel ----
(() => {
  const track = document.getElementById('vtcTrack');
  if (!track) return;

  const cards = Array.from(track.querySelectorAll('.vtc-card'));
  const dotsWrap = document.getElementById('vtcDots');
  const prevBtn = document.getElementById('vtcPrev');
  const nextBtn = document.getElementById('vtcNext');
  const total = cards.length;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const wrap = track.closest('.vtc-wrap');

  if (total <= 1) {
    track.classList.add('is-solo');
    wrap && wrap.classList.add('vtc-flat');
    wirePlay();
    return;
  }

  // With only two testimonials, show them side by side — no coverflow needed.
  if (total === 2) {
    track.classList.add('is-pair');
    wrap && wrap.classList.add('vtc-flat');
    wirePlay();
    return;
  }

  let current = 0;
  let timer = null;
  const DELAY = 7000;

  function posClass(i) {
    const diff = ((i - current) % total + total) % total;
    const d = diff > total / 2 ? diff - total : diff;
    if (d === 0) return 'pos-active';
    if (d === -1) return 'pos-prev';
    if (d === 1) return 'pos-next';
    if (d === -2) return 'pos-far-prev';
    if (d === 2) return 'pos-far-next';
    return 'pos-hidden';
  }

  function render() {
    cards.forEach((card, i) => {
      card.className = 'vtc-card ' + posClass(i);
      const vid = card.querySelector('video');
      if (!card.classList.contains('pos-active') && vid && !vid.paused) {
        vid.pause();
      }
      if (!card.classList.contains('is-playing')) {
        // keep is-playing only while its own video is actually playing
      }
    });
    if (dotsWrap) {
      Array.from(dotsWrap.children).forEach((dot, i) =>
        dot.classList.toggle('active', i === current));
    }
  }

  function goTo(i, userAction) {
    current = ((i % total) + total) % total;
    render();
    if (userAction) restart();
  }

  function start() {
    if (reduceMotion) return;
    clearInterval(timer);
    timer = setInterval(() => {
      // don't advance while a video is playing
      const playing = cards.some(c => {
        const v = c.querySelector('video');
        return v && !v.paused && !v.ended;
      });
      if (!playing) goTo(current + 1, false);
    }, DELAY);
  }
  function stop() { clearInterval(timer); }
  function restart() { stop(); start(); }

  // dots
  if (dotsWrap) {
    cards.forEach((_, i) => {
      const dot = document.createElement('button');
      dot.className = 'vtc-dot' + (i === 0 ? ' active' : '');
      dot.type = 'button';
      dot.setAttribute('aria-label', 'Go to testimonial ' + (i + 1));
      dot.addEventListener('click', () => goTo(i, true));
      dotsWrap.appendChild(dot);
    });
  }

  prevBtn?.addEventListener('click', () => goTo(current - 1, true));
  nextBtn?.addEventListener('click', () => goTo(current + 1, true));

  // click a side card to bring it forward (active card handled by wirePlay)
  cards.forEach((card, i) => {
    card.addEventListener('click', (e) => {
      if (card.classList.contains('pos-active')) return;
      if (e.target.closest('.vtc-media')) return;
      goTo(i, true);
    });
  });

  track.parentElement.addEventListener('mouseenter', stop);
  track.parentElement.addEventListener('mouseleave', start);

  wirePlay();
  goTo(0, false);
  start();

  function wirePlay() {
    cards.forEach(card => {
      const vid = card.querySelector('video');
      const media = card.querySelector('.vtc-media');
      if (!vid || !media) return;

      const startPlayback = (e) => {
        // once native controls are showing, they own every click
        if (vid.controls) return;
        if (e) e.stopPropagation();
        cards.forEach(c => {
          const v = c.querySelector('video');
          if (v && v !== vid) { v.pause(); c.classList.remove('is-playing'); }
        });
        vid.controls = true;
        const attempt = vid.play();
        if (attempt && attempt.catch) {
          attempt.catch(() => { vid.load(); vid.play().catch(() => {}); });
        }
      };

      // the whole poster area is the play target, not just the small button
      media.addEventListener('click', startPlayback);

      vid.addEventListener('play', () => card.classList.add('is-playing'));
      vid.addEventListener('pause', () => card.classList.remove('is-playing'));
      vid.addEventListener('ended', () => card.classList.remove('is-playing'));
    });
  }
})();

// ---- Count-up number animations ----
(() => {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const SELECTOR = '.metric-val[data-count], .cs-stat-val, .cd-stat-val, .proof-stat-val';
  const els = document.querySelectorAll(SELECTOR);
  if (!els.length) return;

  function parse(el) {
    // a trailing <span> (small unit like "/mo" or "wks") is preserved verbatim
    const kids = Array.from(el.children);
    const tailSpan = kids.length === 1 && kids[0].tagName === 'SPAN' ? kids[0].outerHTML : '';
    if (!tailSpan && kids.length) return null; // unexpected markup — leave it alone

    if (el.dataset.count != null) {
      return {
        target: parseFloat(el.dataset.count),
        prefix: el.dataset.prefix || '',
        suffix: el.dataset.suffix || '',
        tail: '',
        decimal: el.dataset.decimal === 'true' || String(el.dataset.count).includes('.'),
      };
    }
    const lead = (tailSpan ? (el.childNodes[0] ? el.childNodes[0].textContent : '') : el.textContent).trim();
    const m = lead.match(/^(\D*?)(\d[\d,]*(?:\.\d+)?)(.*)$/);
    if (!m) return null;
    return {
      target: parseFloat(m[2].replace(/,/g, '')),
      prefix: m[1],
      suffix: m[3],
      tail: tailSpan,
      decimal: m[2].includes('.'),
    };
  }

  function run(el, cfg) {
    const start = performance.now();
    const dur = 1400;
    const fmt = (v) => cfg.decimal ? v.toFixed(1) : Math.round(v).toLocaleString();
    const write = (v) => {
      const s = cfg.prefix + fmt(v) + cfg.suffix;
      if (cfg.tail) el.innerHTML = s + cfg.tail;
      else el.textContent = s;
    };
    function tick(now) {
      const p = Math.min((now - start) / dur, 1);
      write((1 - Math.pow(1 - p, 3)) * cfg.target);
      if (p < 1) requestAnimationFrame(tick);
      else write(cfg.target);
    }
    requestAnimationFrame(tick);
  }

  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      io.unobserve(e.target);
      const cfg = parse(e.target);
      if (cfg) run(e.target, cfg);
    });
  }, { threshold: 0.6 });

  els.forEach((el) => {
    if (reduce || !parse(el)) return;
    io.observe(el);
  });
})();

/* Lead tracking (2026-11-24): count call, text and email taps in GA4. */
(function () {
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href^="tel:"], a[href^="sms:"], a[href^="mailto:"]');
    if (!a || typeof gtag !== 'function') return;
    var h = a.getAttribute('href');
    var name = h.indexOf('tel:') === 0 ? 'phone_call_click' : h.indexOf('sms:') === 0 ? 'text_click' : 'email_click';
    gtag('event', name, { link_url: h, page_location: location.href });
  });
})();

/* Conversion tracking (2026-12-09):
   - book_call_click: any tap on a link to the booking page (header, hero, sticky bar, footer).
   - GoHighLevel calendar: the booking widget posts ["msgsndr-booking-complete", {...}] to this page
     when someone books (seen in the widget's own code). Count it as a lead once per page view. */
(function () {
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a || typeof gtag !== 'function') return;
    var h = a.getAttribute('href') || '';
    if (!/(^|\/)contact(\.html)?([?#].*)?$/.test(h)) return;
    var where = a.classList.contains('sticky-cta') ? 'sticky_bar' : a.closest('nav, .nav, .mobile-menu') ? 'nav' : a.closest('header, .hero3, .hero') ? 'hero' : a.closest('footer') ? 'footer' : 'page';
    gtag('event', 'book_call_click', { cta_location: where, link_text: (a.textContent || '').trim().slice(0, 60), page_location: location.href });
  });
  var booked = false;
  window.addEventListener('message', function (e) {
    if (booked || !/leadconnectorhq\.com|msgsndr\.com|gohighlevel\.com/.test(e.origin || '')) return;
    var d = e.data;
    if (!(Array.isArray(d) && d[0] === 'msgsndr-booking-complete')) return;
    booked = true;
    if (typeof gtag !== 'function') return;
    gtag('event', 'generate_lead', { form: 'calendar', method: 'calendar_booking' });
    gtag('event', 'calendar_booking', { page_location: location.href });
  });
})();
