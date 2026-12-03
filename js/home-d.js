/* Field Force home: motion layer. Featured-site showcase (laptop + phone on desktop, one phone on
   mobile), "How it works" draw-in, and scroll entrances. Everything is skipped for reduced motion. */
(function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var desk = window.matchMedia('(min-width: 1024px)').matches;

  /* ---- Featured site: pick a thumbnail, or let it rotate. Each site scrolls the way our story
     highlights do: glide to the next section, hold so it can be read, glide on. ---- */
  var sd = document.getElementById('showD');
  if (sd) {
    var ts = Array.prototype.slice.call(sd.querySelectorAll('.sd-t'));
    var stage = sd.querySelector('.sd-stage');
    var el = function (c) { return sd.querySelector(c); };
    var dImg = el('.sd-img'), mImg = el('.sd-mimg'), dScr = el('.sd-screen'), mScr = el('.sd-mscreen');
    /* full-page captures scroll; reduced-motion visitors get the first screen only. Phones never load the laptop image. */
    var SUF = reduce ? ['-d', '-m'] : ['-dfull', '-mfull'];
    var src = function (k, i) { return 'images/work/' + k + SUF[i] + '.jpg'; };
    var parts = desk ? [0, 1] : [1];
    var idx = 0, token = 0, anims = [], showMs = 0, cycle = 0, auto = true, visible = false, started = false;
    var cache = {};
    var load = function (k) {
      if (!cache[k]) {
        cache[k] = Promise.all(parts.map(function (i) {
          var im = new Image(); im.src = src(k, i);
          return im.decode ? im.decode().catch(function () {}) : new Promise(function (r) { im.onload = im.onerror = r; });
        }));
      }
      return cache[k];
    };
    var bars = function (i, v) { ts.forEach(function (t, j) { var bar = t.querySelector('.sd-bar'); bar.style.transform = j === i ? 'scaleX(' + v + ')' : ''; }); };

    /* Section-by-section scroll. Each thumbnail carries data-stops: [desktop top, phone top] of the same
       section in each capture, so the laptop and the phone always land on the same section together. */
    var HOLD = 800, START = 250, END = 1000, BACK = 1200;
    var scroll = function () {
      anims.forEach(function (an) { an.cancel(); }); anims = []; showMs = 0;
      if (reduce) return;
      var dDist = Math.max(0, dImg.offsetHeight - dScr.clientHeight), mDist = Math.max(0, mImg.offsetHeight - mScr.clientHeight);
      var dS = dImg.offsetWidth / 1440, mS = mImg.offsetWidth / 390;
      var raw = [];
      try { raw = JSON.parse(ts[idx].dataset.stops || '[]'); } catch (e) {}
      var leadScr = desk ? dScr.clientHeight : mScr.clientHeight, pts = [[0, 0]];
      raw.forEach(function (p) {
        var d = Math.min(dDist, p[0] * dS), m = Math.min(mDist, p[1] * mS), last = pts[pts.length - 1];
        if ((desk ? d - last[0] : m - last[1]) > leadScr * 0.35) pts.push([d, m]);
      });
      if (pts.length < 2) pts.push([dDist, mDist]); /* no section data: top to bottom */
      /* timeline: glides take longer for longer jumps, short holds in between */
      var t = START, times = [[0, 0], [START, 0]];
      for (var i = 1; i < pts.length; i++) {
        var jump = desk ? pts[i][0] - pts[i - 1][0] : pts[i][1] - pts[i - 1][1];
        t += Math.max(650, Math.min(1300, 450 + jump * 0.9)); times.push([t, i, 'glide']);
        t += i < pts.length - 1 ? HOLD : END; times.push([t, i]);
      }
      var T = t + BACK; times.push([T, 0, 'glide']);
      var frames = function (col) {
        return times.map(function (tm, j) {
          var next = times[j + 1];
          return { transform: 'translateY(' + (-pts[tm[1]][col]).toFixed(1) + 'px)', offset: tm[0] / T, easing: next && next[2] ? 'cubic-bezier(.45,0,.2,1)' : 'linear' };
        });
      };
      [[dImg, dScr, 0], [mImg, mScr, 1]].forEach(function (p) {
        if (!p[1].clientHeight) return; /* hidden on this screen size */
        var an = p[0].animate(frames(p[2]), { duration: T, iterations: Infinity });
        if (!visible || document.hidden) an.pause();
        anims.push(an);
      });
      cycle = T; showMs = T - BACK; /* move on after the last section has been shown */
    };

    var pick = function (i, user) {
      if (user) auto = false;
      idx = i; var b = ts[i], k = b.dataset.k, mine = ++token;
      ts.forEach(function (o, j) { o.classList.toggle('on', j === i); o.setAttribute('aria-pressed', j === i ? 'true' : 'false'); });
      bars(i, auto ? 0 : 1);
      if (user && !desk) { var tr = ts[i].parentNode; tr.scrollTo({ left: ts[i].offsetLeft - 20, behavior: 'smooth' }); }
      load(k).then(function () {
        if (mine !== token) return; /* a newer pick won */
        var need = parts.length, ready = 0, go = function () {
          if (++ready < need || mine !== token) return;
          el('.sd-url').textContent = b.dataset.dom || '';
          el('.sd-n').textContent = String(i + 1);
          el('.sd-name').textContent = b.dataset.name; el('.sd-where').textContent = b.dataset.where; el('.sd-desc').textContent = b.dataset.desc;
          var lk = el('.sd-link');
          if (b.dataset.dom) { lk.hidden = false; lk.href = 'https://' + b.dataset.dom; lk.textContent = 'Visit ' + b.dataset.dom; } else { lk.hidden = true; }
          if (!reduce) { stage.classList.remove('sd-swap'); void stage.offsetWidth; stage.classList.add('sd-swap'); }
          scroll();
          load(ts[(i + 1) % ts.length].dataset.k); /* get the next one ready */
        };
        parts.forEach(function (pi) {
          var im = pi ? mImg : dImg, want = src(k, pi);
          if (im.getAttribute('src') === want && im.complete) { go(); return; }
          im.onload = go; im.src = want;
        });
        dImg.alt = b.dataset.name + ' website on a laptop';
      });
    };

    /* One clock: the scroll animation drives the progress bar and moves on when a site has been shown. */
    var tick = function () {
      /* on screen = always moving (guards against a pause that raced the first load) */
      if (!document.hidden) anims.forEach(function (an) { if (an.playState === 'paused') an.play(); });
      if (auto && anims[0] && showMs) {
        var prog = Math.min(1, ((anims[0].currentTime || 0) % cycle) / showMs);
        bars(idx, prog);
        if (prog >= 1) { showMs = 0; pick((idx + 1) % ts.length); }
      }
      if (visible) requestAnimationFrame(tick);
    };
    var setPlay = function () { anims.forEach(function (an) { if (!visible || document.hidden) an.pause(); else an.play(); }); };

    ts.forEach(function (b, i) {
      b.addEventListener('click', function () { pick(i, true); });
      b.addEventListener('mouseenter', function () { load(b.dataset.k); });
    });
    document.addEventListener('visibilitychange', setPlay);
    if ('IntersectionObserver' in window) {
      /* load the first site well before it scrolls into view, so it is already moving when it appears */
      var pre = new IntersectionObserver(function (es) { if (es[0].isIntersecting && !started) { started = true; pick(0); pre.disconnect(); } }, { rootMargin: '900px 0px' });
      pre.observe(sd);
      new IntersectionObserver(function (es) {
        es.forEach(function (e) {
          var was = visible; visible = e.isIntersecting;
          if (visible && !started) { started = true; pick(0); }
          setPlay();
          if (visible && !was) requestAnimationFrame(tick);
        });
      }, { threshold: 0 }).observe(stage);
    } else { pick(0); }
  }

  /* ---- How it works: plays once when it comes into view (1 -> 2 -> 3, then the button) ---- */
  var how = document.getElementById('how');
  if (how && !reduce && 'IntersectionObserver' in window && how.getBoundingClientRect().top > window.innerHeight * 0.7) {
    how.classList.add('anim');
    var hio = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { how.classList.add('play'); hio.disconnect(); } });
    }, { threshold: desk ? 0.45 : 0.25 });
    hio.observe(how);
  }

  /* ---- Entrances: headings and blocks rise once as they come into view ---- */
  if (!reduce && 'IntersectionObserver' in window) {
    var groups = desk
      ? [['.hsec .lp-h', 0], ['.lp-lede', 80], ['.do-list li', 90], ['.do-trades', 0], ['.sites-lede', 80], ['.show-d', 120],
         ['.rcard', 110], ['.faq-help', 120], ['.faq3 .faq-item', 60], ['.cta3 .h2-title', 0], ['.cta3 p, .cta3 .hb', 90]]
      : [['.hsec .lp-h', 0], ['.do-list li', 70], ['.sites-lede', 60], ['.show-d', 80], ['.faq-help', 60], ['.faq3 .faq-item', 50], ['.cta3 .h2-title', 0]];
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });
    groups.forEach(function (g) {
      document.querySelectorAll(g[0]).forEach(function (n, i) {
        if (n.closest('#how')) return; /* How it works animates itself */
        if (n.getBoundingClientRect().top < window.innerHeight * 0.9) return; /* already on screen: leave it */
        n.classList.add('d-rv'); n.style.setProperty('--d', (i * g[1]) + 'ms'); io.observe(n);
      });
    });
  }
})();
