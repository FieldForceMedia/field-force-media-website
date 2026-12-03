/* Field Force home: desktop layer (>= 1024px). Hero site stack, featured-site showcase,
   pinned "How it works" and scroll entrances. Phones never run any of this. */
(function () {
  var desk = window.matchMedia('(min-width: 1024px)');
  if (!desk.matches) return;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var SITES = {
    island: { name: 'Island Scape North Shore', dom: 'islandscapeoahu.com' },
    slate: { name: 'Slate Window Washing', dom: 'slatewindowwashing.com' },
    pacific: { name: 'Pacific Breeze Window Cleaning', dom: 'pacificbreezewindowcleaning.com' },
    rrp: { name: 'Red Rock Palms', dom: 'redrockpalms.com' }
  };

  /* ---- Hero: laptop + phone that cycle through sites we built (images load on desktop only) ---- */
  var hero = document.querySelector('.hero-sites');
  if (hero) {
    var keys = hero.dataset.sites.split(',');
    var bScr = hero.querySelector('.hs-browser .hs-screen'), pScr = hero.querySelector('.hs-phone .hs-screen');
    var url = hero.querySelector('.hs-url'), nm = hero.querySelector('.hs-name');
    var mk = function (wrap, k, kind, i) {
      var im = new Image();
      im.alt = ''; im.decoding = 'async';
      if (i > 0) im.loading = 'lazy';
      im.src = 'images/work/' + k + '-' + kind + '.jpg';
      wrap.appendChild(im); return im;
    };
    var bImgs = keys.map(function (k, i) { return mk(bScr, k, 'd', i); });
    var pImgs = keys.map(function (k, i) { return mk(pScr, k, 'm', i); });
    var cur = 0;
    var show = function (i) {
      bImgs.forEach(function (im, j) { im.classList.toggle('on', j === i); });
      pImgs.forEach(function (im, j) { im.classList.toggle('on', j === i); });
      var s = SITES[keys[i]] || {};
      url.textContent = s.dom || ''; nm.textContent = s.name || '';
    };
    show(0);
    if (!reduce) setInterval(function () { if (!document.hidden) { cur = (cur + 1) % keys.length; show(cur); } }, 4200);
  }

  /* ---- Featured site: pick a thumbnail, or let it rotate (pauses on hover and off-screen) ---- */
  var sd = document.getElementById('showD');
  if (sd) {
    var ts = Array.prototype.slice.call(sd.querySelectorAll('.sd-t'));
    var stage = sd.querySelector('.sd-stage');
    var el = function (c) { return sd.querySelector(c); };
    var idx = 0, timer = null, hovering = false, visible = false, MS = 6500;
    sd.style.setProperty('--sd-ms', MS + 'ms');
    var pick = function (i, user) {
      idx = i; var b = ts[i], k = b.dataset.k;
      ts.forEach(function (o, j) { o.classList.toggle('on', j === i); o.setAttribute('aria-pressed', j === i ? 'true' : 'false'); });
      el('.sd-img').src = 'images/work/' + k + '-d.jpg'; el('.sd-img').alt = b.dataset.name + ' website on a laptop';
      el('.sd-mimg').src = 'images/work/' + k + '-m.jpg';
      el('.sd-url').textContent = b.dataset.dom || '';
      el('.sd-n').textContent = String(i + 1);
      el('.sd-name').textContent = b.dataset.name; el('.sd-where').textContent = b.dataset.where; el('.sd-desc').textContent = b.dataset.desc;
      var lk = el('.sd-link');
      if (b.dataset.dom) { lk.hidden = false; lk.href = 'https://' + b.dataset.dom; lk.textContent = 'Visit ' + b.dataset.dom; } else { lk.hidden = true; }
      if (!reduce) { stage.classList.remove('sd-swap'); void stage.offsetWidth; stage.classList.add('sd-swap'); }
      /* restart the progress bar on the new thumbnail */
      sd.classList.remove('auto'); void sd.offsetWidth; if (!reduce && !user) sd.classList.add('auto');
      if (user) { stopAuto(); }
      else schedule();
    };
    var schedule = function () { clearTimeout(timer); if (reduce) return; timer = setTimeout(function () { if (visible && !hovering && !document.hidden) pick((idx + 1) % ts.length); else schedule(); }, MS); };
    var stopAuto = function () { clearTimeout(timer); timer = null; sd.classList.remove('auto'); };
    ts.forEach(function (b, i) { b.addEventListener('click', function () { pick(i, true); }); });
    sd.addEventListener('mouseenter', function () { hovering = true; sd.classList.add('paused'); });
    sd.addEventListener('mouseleave', function () { hovering = false; sd.classList.remove('paused'); });
    if ('IntersectionObserver' in window && !reduce) {
      new IntersectionObserver(function (es) {
        es.forEach(function (e) {
          visible = e.isIntersecting;
          if (visible && !timer && !sd.dataset.picked) { sd.classList.add('auto'); schedule(); }
        });
      }, { threshold: 0.35 }).observe(sd);
    }
    ts.forEach(function (b) { b.addEventListener('click', function () { sd.dataset.picked = '1'; }); });
  }

  /* ---- How it works: the section pins and the line draws 1 -> 2 -> 3 as you scroll ---- */
  var how = document.getElementById('how');
  if (how) {
    var steps = how.querySelectorAll('.how li');
    if (reduce || !(window.CSS && CSS.supports('overflow', 'clip'))) { steps.forEach(function (li) { li.classList.add('lit'); }); }
    else {
      how.classList.add('pin');
      var ticking = false;
      var update = function () {
        ticking = false;
        var r = how.getBoundingClientRect(), run = r.height - window.innerHeight;
        var p = run > 0 ? Math.min(1, Math.max(0, -r.top / run)) : 1;
        var line = Math.min(1, p / 0.85);
        how.style.setProperty('--p', line.toFixed(4));
        /* each step lights when the line reaches the start of its column */
        steps.forEach(function (li, i) { li.classList.toggle('lit', i === 0 ? r.top < window.innerHeight * 0.5 : line >= (li.offsetLeft / li.parentNode.offsetWidth)); });
        how.classList.toggle('done', line >= 1);
      };
      window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
      window.addEventListener('resize', update);
      update();
    }
  }

  /* ---- Entrances: headings, service list, results cards, questions ---- */
  if (!reduce && 'IntersectionObserver' in window) {
    var groups = [
      ['.hsec .lp-h', 0], ['.lp-lede', 80], ['.do-list li', 90], ['.do-trades', 0], ['.sites h3', 0], ['.show-d', 120],
      ['.rcard', 110], ['.faq-help', 120], ['.faq3 .faq-item', 60], ['.cta3 .h2-title', 0], ['.cta3 p, .cta3 .hb', 90]
    ];
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });
    groups.forEach(function (g) {
      document.querySelectorAll(g[0]).forEach(function (n, i) {
        if (n.closest('#how')) return; /* the pinned section animates itself */
        if (n.getBoundingClientRect().top < window.innerHeight * 0.9) return; /* already on screen: leave it */
        n.classList.add('d-rv'); n.style.setProperty('--d', (i * g[1]) + 'ms'); io.observe(n);
      });
    });
  }
})();
