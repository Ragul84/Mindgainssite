/* MindGains liquid glow. A direct port of the Daily Dose card animation in the MindGains app
   (mind2026 app/(tabs)/home.tsx, LIQUID_CANVAS_HTML): the same two sine/cosine waves, the same gradient stops and alphas,
   the same speed (t += 0.016 per frame), the same CSS (blur 10px, saturate 190%, opacity .9) and the same 75px band that
   fades to white at the bottom. Only the plumbing differs: one shared animation loop for every .mg-liquid on the page,
   paused while the band is offscreen or the tab is hidden, and a single still frame under prefers-reduced-motion. */
(function () {
  var boxes = document.querySelectorAll('.mg-liquid');
  if (!boxes.length) return;
  var still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var items = [], running = false;

  function resize(s) {
    s.w = s.canvas.width = s.box.clientWidth || 360;
    s.h = s.canvas.height = s.box.clientHeight || 80;
  }
  // ---- verbatim from LIQUID_CANVAS_HTML draw(), with ctx/w/h/t held per band ----
  function draw(s) {
    var ctx = s.ctx, w = s.w, h = s.h;
    ctx.clearRect(0, 0, w, h);
    s.t += 0.016;
    var t = s.t;

    // Wave 1: MindGains Teal -> Emerald -> Sky Cyan -> Indigo
    var g1 = ctx.createLinearGradient(0, 0, w, 0);
    g1.addColorStop(0, 'rgba(15, 118, 110, 0.88)');    /* Deep Teal */
    g1.addColorStop(0.35, 'rgba(123, 227, 176, 0.85)'); /* Emerald */
    g1.addColorStop(0.70, 'rgba(56, 189, 248, 0.80)');  /* Sky Cyan */
    g1.addColorStop(1, 'rgba(99, 102, 241, 0.78)');    /* Indigo */

    ctx.beginPath();
    ctx.moveTo(0, 0);
    for (var x = 0; x <= w; x += 4) {
      var y = Math.sin(x * 0.008 + t) * 18 + Math.cos(x * 0.015 - t * 0.85) * 12 + 32;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(w, 0);
    ctx.closePath();
    ctx.fillStyle = g1;
    ctx.fill();

    // Wave 2: Counter-flowing Indigo -> Sky Cyan -> Emerald -> Teal
    var g2 = ctx.createLinearGradient(w, 0, 0, 0);
    g2.addColorStop(0, 'rgba(99, 102, 241, 0.75)');
    g2.addColorStop(0.35, 'rgba(56, 189, 248, 0.78)');
    g2.addColorStop(0.70, 'rgba(123, 227, 176, 0.82)');
    g2.addColorStop(1, 'rgba(15, 118, 110, 0.85)');

    ctx.beginPath();
    ctx.moveTo(0, 0);
    for (var x2 = 0; x2 <= w; x2 += 4) {
      var y2 = Math.cos(x2 * 0.010 - t * 0.95) * 16 + Math.sin(x2 * 0.018 + t * 0.75) * 10 + 26;
      ctx.lineTo(x2, y2);
    }
    ctx.lineTo(w, 0);
    ctx.closePath();
    ctx.fillStyle = g2;
    ctx.fill();
  }
  // ---- end of verbatim section ----

  function tick() {
    var any = false;
    for (var i = 0; i < items.length; i++) if (items[i].vis) { draw(items[i]); any = true; }
    if (any && !document.hidden) requestAnimationFrame(tick); else running = false;
  }
  function start() { if (!running && !still) { running = true; requestAnimationFrame(tick); } }

  Array.prototype.forEach.call(boxes, function (box) {
    var canvas = box.querySelector('canvas');
    if (!canvas || !canvas.getContext) return;
    var s = { box: box, canvas: canvas, ctx: canvas.getContext('2d'), w: 0, h: 0, t: still ? 1.5 : 0, vis: false };
    resize(s);
    box.classList.add('on');
    items.push(s);
    if (still) draw(s);
    if ('ResizeObserver' in window) new ResizeObserver(function () { resize(s); if (still || !s.vis) draw(s); }).observe(box);
  });
  if ('IntersectionObserver' in window && !still) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { for (var i = 0; i < items.length; i++) if (items[i].box === e.target) items[i].vis = e.isIntersecting; });
      start();
    });
    items.forEach(function (s) { io.observe(s.box); });
  } else items.forEach(function (s) { s.vis = true; });
  document.addEventListener('visibilitychange', start);
  start();
})();
