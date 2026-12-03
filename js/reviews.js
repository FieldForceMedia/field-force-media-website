/* Google reviews wheel: the middle card forward, neighbours set back and dimmed.
   Turns every 6s on desktop while on screen (never on phones); stops for good once someone uses it (arrows, dots, swipe, tap a side card).
   Reduced motion: no auto-turn. */
(function () {
  var flow = document.getElementById('rvFlow');
  if (!flow) return;
  var stage = document.getElementById('rvStage');
  var cards = Array.prototype.slice.call(stage.querySelectorAll('.rv-card'));
  var n = cards.length;
  if (n < 3) return;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var dots = document.getElementById('rvDots');
  /* phones: no auto-turn (people lose their place when a slide moves on its own); desktop turns slowly */
  var cur = 0, timer = null, auto = !reduce && window.matchMedia('(min-width: 900px)').matches, onScreen = false;

  flow.classList.add('is-wheel');
  stage.setAttribute('aria-live', 'off');

  cards.forEach(function (c, i) {
    c.setAttribute('role', 'group');
    c.setAttribute('aria-roledescription', 'review');
    c.setAttribute('aria-label', (i + 1) + ' of ' + n);
    var d = document.createElement('button');
    d.type = 'button';
    d.setAttribute('aria-label', 'Show review ' + (i + 1));
    d.addEventListener('click', function () { stop(); go(i); });
    dots.appendChild(d);
    c.addEventListener('click', function () { if (i !== cur) { stop(); go(i); } });
  });
  var dotEls = Array.prototype.slice.call(dots.children);

  /* "Read more" only on reviews that don't fit in 4 lines; opens the full review in the card */
  function addMore() {
    cards.forEach(function (c) {
      var p = c.querySelector('blockquote p'), b = c.querySelector('.rv-more');
      if (b || c.classList.contains('is-open')) return;
      if (p.scrollHeight <= p.clientHeight + 2) return;
      b = document.createElement('button');
      b.type = 'button'; b.className = 'rv-more'; b.textContent = 'Read more'; b.setAttribute('aria-expanded', 'false');
      b.addEventListener('click', function (e) {
        e.stopPropagation(); stop();
        var open = c.classList.toggle('is-open');
        b.textContent = open ? 'Show less' : 'Read more';
        b.setAttribute('aria-expanded', open ? 'true' : 'false');
      });
      c.appendChild(b);
    });
    /* every card the same height (short reviews get the space the "Read more" line takes) */
    cards.forEach(function (c) { c.style.minHeight = ''; });
    var h = 0;
    cards.forEach(function (c) { if (!c.classList.contains('is-open')) h = Math.max(h, c.offsetHeight); });
    cards.forEach(function (c) { c.style.minHeight = h + 'px'; });
  }
  window.addEventListener('resize', function () { addMore(); });

  function pos(i) {
    var d = (i - cur + n) % n;
    if (d > n / 2) d -= n;
    return d === 0 ? 'p0' : d === 1 ? 'n1' : d === -1 ? 'm1' : d === 2 ? 'n2' : d === -2 ? 'm2' : '';
  }
  function go(i) {
    cur = (i + n) % n;
    cards.forEach(function (c, j) {
      c.classList.remove('p0', 'n1', 'm1', 'n2', 'm2');
      var p = pos(j);
      if (p) c.classList.add(p);
      c.setAttribute('aria-hidden', j === cur ? 'false' : 'true');
    });
    dotEls.forEach(function (d, j) { d.setAttribute('aria-current', j === cur ? 'true' : 'false'); });
  }
  function stop() { auto = false; clearInterval(timer); timer = null; }
  function run() {
    clearInterval(timer); timer = null;
    if (auto && onScreen && !document.hidden) timer = setInterval(function () { go(cur + 1); }, 6000);
  }

  document.getElementById('rvPrev').addEventListener('click', function () { stop(); go(cur - 1); });
  document.getElementById('rvNext').addEventListener('click', function () { stop(); go(cur + 1); });
  flow.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowLeft') { stop(); go(cur - 1); }
    if (e.key === 'ArrowRight') { stop(); go(cur + 1); }
  });

  /* swipe */
  var x0 = null, y0 = 0;
  stage.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
  stage.addEventListener('touchend', function (e) {
    if (x0 === null) return;
    var dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) { stop(); go(cur + (dx < 0 ? 1 : -1)); }
    x0 = null;
  }, { passive: true });

  /* hover pauses the turn on desktop so a review can be read */
  flow.addEventListener('mouseenter', function () { clearInterval(timer); timer = null; });
  flow.addEventListener('mouseleave', run);
  document.addEventListener('visibilitychange', run);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (es) { onScreen = es[0].isIntersecting; run(); }, { threshold: 0.35 }).observe(flow);
  } else { onScreen = true; run(); }

  go(0);
  addMore();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(addMore);
})();
