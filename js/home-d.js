/* Field Force home: desktop layer (>= 1024px). Featured-site showcase,
   "How it works" draw-in and scroll entrances. Phones never run any of this. */
(function () {
  var desk = window.matchMedia('(min-width: 1024px)');
  if (!desk.matches) return;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---- Featured site: pick a thumbnail, or let it rotate (pauses on hover and off-screen) ---- */
  var sd = document.getElementById('showD');
  if (sd) {
    var ts = Array.prototype.slice.call(sd.querySelectorAll('.sd-t'));
    var stage = sd.querySelector('.sd-stage');
    var el = function (c) { return sd.querySelector(c); };
    var dImg = el('.sd-img'), mImg = el('.sd-mimg'), dScr = el('.sd-screen'), mScr = el('.sd-mscreen');
    /* full-page captures scroll; reduced-motion visitors get the first screen only */
    var SUF = reduce ? ['-d', '-m'] : ['-dfull', '-mfull'];
    var src = function (k, i) { return 'images/work/' + k + SUF[i] + '.jpg'; };
    var idx = 0, token = 0, anims = [], showMs = 0, auto = true, hovering = false, visible = false, started = false;
    var cache = {};
    var load = function (k) {
      if (!cache[k]) {
        cache[k] = Promise.all([0, 1].map(function (i) {
          var im = new Image(); im.src = src(k, i);
          return im.decode ? im.decode().catch(function () {}) : new Promise(function (r) { im.onload = im.onerror = r; });
        }));
      }
      return cache[k];
    };
    var bars = function (i, v) { ts.forEach(function (t, j) { var bar = t.querySelector('.sd-bar'); bar.style.transform = j === i ? 'scaleX(' + v + ')' : ''; }); };

    /* Down slowly, hold at the bottom, glide back up, repeat. Laptop and phone share one clock. */
    var scroll = function () {
      anims.forEach(function (an) { an.cancel(); }); anims = [];
      if (reduce) return;
      var dDist = Math.max(0, dImg.offsetHeight - dScr.clientHeight), mDist = Math.max(0, mImg.offsetHeight - mScr.clientHeight);
      var down = Math.min(26000, Math.max(10000, dDist / 130 * 1000)); /* steady, about 130px a second */
      var T = down / 0.76;
      var frames = function (dist) { return [
        { transform: 'translateY(0)', offset: 0 }, { transform: 'translateY(0)', offset: 0.04 },
        { transform: 'translateY(' + (-dist) + 'px)', offset: 0.80 },
        { transform: 'translateY(' + (-dist) + 'px)', offset: 0.86, easing: 'ease-in-out' }, { transform: 'translateY(0)', offset: 1 }
      ]; };
      [[dImg, dDist], [mImg, mDist]].forEach(function (p) {
        var an = p[0].animate(frames(p[1]), { duration: T, iterations: Infinity, easing: 'linear' });
        if (hovering || !visible) an.pause();
        anims.push(an);
      });
      showMs = T * 0.86; /* move on once it has reached the bottom and held */
    };

    var pick = function (i, user) {
      if (user) { auto = false; }
      idx = i; var b = ts[i], k = b.dataset.k, mine = ++token;
      ts.forEach(function (o, j) { o.classList.toggle('on', j === i); o.setAttribute('aria-pressed', j === i ? 'true' : 'false'); });
      bars(i, auto ? 0 : 1);
      load(k).then(function () {
        if (mine !== token) return; /* a newer pick won */
        var ready = 0, go = function () {
          if (++ready < 2 || mine !== token) return;
          el('.sd-url').textContent = b.dataset.dom || '';
          el('.sd-n').textContent = String(i + 1);
          el('.sd-name').textContent = b.dataset.name; el('.sd-where').textContent = b.dataset.where; el('.sd-desc').textContent = b.dataset.desc;
          var lk = el('.sd-link');
          if (b.dataset.dom) { lk.hidden = false; lk.href = 'https://' + b.dataset.dom; lk.textContent = 'Visit ' + b.dataset.dom; } else { lk.hidden = true; }
          if (!reduce) { stage.classList.remove('sd-swap'); void stage.offsetWidth; stage.classList.add('sd-swap'); }
          scroll();
          load(ts[(i + 1) % ts.length].dataset.k); /* get the next one ready */
        };
        [[dImg, 0], [mImg, 1]].forEach(function (p) {
          var want = src(k, p[1]);
          if (p[0].getAttribute('src') === want && p[0].complete) { go(); return; }
          p[0].onload = go; p[0].src = want;
        });
        dImg.alt = b.dataset.name + ' website on a laptop';
      });
    };

    /* One clock: the scroll animation. Drives the progress bar and moves on when a site has been shown. */
    var tick = function () {
      if (auto && anims[0] && showMs) {
        var t = (anims[0].currentTime || 0) % (showMs / 0.86);
        var prog = Math.min(1, t / showMs);
        bars(idx, prog);
        if (prog >= 1) { showMs = 0; pick((idx + 1) % ts.length); }
      }
      if (visible) requestAnimationFrame(tick);
    };
    var setPlay = function () { anims.forEach(function (an) { if (hovering || !visible || document.hidden) an.pause(); else an.play(); }); };

    ts.forEach(function (b, i) {
      b.addEventListener('click', function () { pick(i, true); });
      b.addEventListener('mouseenter', function () { load(b.dataset.k); });
    });
    stage.addEventListener('mouseenter', function () { hovering = true; setPlay(); });
    stage.addEventListener('mouseleave', function () { hovering = false; setPlay(); });
    document.addEventListener('visibilitychange', setPlay);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) {
        es.forEach(function (e) {
          var was = visible; visible = e.isIntersecting;
          if (visible && !started) { started = true; pick(0); }
          setPlay();
          if (visible && !was) requestAnimationFrame(tick);
        });
      }, { threshold: 0.25 }).observe(sd);
    }
  }

  /* ---- How it works: plays once when it comes into view (line draws 1 -> 2 -> 3, then the button) ---- */
  var how = document.getElementById('how');
  if (how && !reduce && 'IntersectionObserver' in window && how.getBoundingClientRect().top > window.innerHeight * 0.7) {
    how.classList.add('anim');
    var hio = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { how.classList.add('play'); hio.disconnect(); } });
    }, { threshold: 0.45 });
    hio.observe(how);
  }

  /* ---- Entrances: headings, service list, results cards, questions ---- */
  if (!reduce && 'IntersectionObserver' in window) {
    var groups = [
      ['.hsec .lp-h', 0], ['.lp-lede', 80], ['.do-list li', 90], ['.do-trades', 0], ['.sites-lede', 80], ['.show-d', 120],
      ['.rcard', 110], ['.faq-help', 120], ['.faq3 .faq-item', 60], ['.cta3 .h2-title', 0], ['.cta3 p, .cta3 .hb', 90]
    ];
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
