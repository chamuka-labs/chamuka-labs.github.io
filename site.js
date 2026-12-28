/* Chamuka Labs. The mark has ten bars and the page has ten projects.
   Each project's bar leaves the small mark in the corner, becomes the rule above its name,
   then sets. The six tools finish the mark while their section is pinned.
   Without script, or with reduced motion, site.css shows the finished page instead. */
(function () {
  "use strict";
  var root = document.documentElement, $ = function (s, e) { return (e || document).querySelector(s); };
  var all = function (s, e) { return Array.prototype.slice.call((e || document).querySelectorAll(s)); };

  /* Theme */
  var btn = $(".theme-toggle"), meta = $('meta[name="theme-color"]');
  function theme(t, save) {
    root.setAttribute("data-theme", t);
    meta.content = t === "dark" ? "#231F20" : "#F9F9F9";
    btn.textContent = t === "dark" ? "Light" : "Dark";
    btn.setAttribute("aria-label", "Switch to " + (t === "dark" ? "light" : "dark") + " theme");
    if (save) try { localStorage.setItem("chamuka-theme", t); } catch (e) {}
  }
  theme(root.getAttribute("data-theme"));
  btn.hidden = false;
  btn.addEventListener("click", function () { theme(root.getAttribute("data-theme") === "dark" ? "light" : "dark", true); });

  var stage = $(".stage");
  if (!stage || !root.classList.contains("live")) { root.classList.remove("live"); return; }

  /* Helpers */
  var clamp = function (v) { return v < 0 ? 0 : v > 1 ? 1 : v; };
  var span = function (v, a, b) { return clamp((v - a) / (b - a)); };
  var mix = function (a, b, t) { return a + (b - a) * t; };
  var ease = function (t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
  var out = function (t) { return 1 - Math.pow(1 - t, 3); };
  var IW = 102.363, IH = 98.591;

  /* Measure each bar once: centre, angle and length in mark units. */
  var solids = all(".bars path", stage), ghosts = all(".ghosts path", stage);
  var bars = solids.map(function (el, i) {
    var n = 48, L = el.getTotalLength(), pts = [], x = 0, y = 0, k, p;
    for (k = 0; k < n; k++) { p = el.getPointAtLength(L * k / n); pts.push(p); x += p.x / n; y += p.y / n; }
    /* The angle is that of the longest straight edge, so a rule sits dead level. */
    var ang = 0, best = 0, at = null, lo = 1e9, hi = -1e9;
    el.getAttribute("d").replace(/([MLC])([^MLCZ]*)/g, function (_, cmd, nums) {
      var v = nums.match(/-?[\d.]+/g).map(Number), to = v.slice(-2);
      if (cmd === "L") { var w = Math.hypot(to[0] - at[0], to[1] - at[1]); if (w > best) { best = w; ang = Math.atan2(to[1] - at[1], to[0] - at[0]); } }
      at = to; return "";
    });
    pts.forEach(function (q) { var d = (q.x - x) * Math.cos(ang) + (q.y - y) * Math.sin(ang); lo = Math.min(lo, d); hi = Math.max(hi, d); });
    x += Math.cos(ang) * (lo + hi) / 2; y += Math.sin(ang) * (lo + hi) / 2;
    return { el: el, ghost: ghosts[i], x: x, y: y, ang: ang, len: hi - lo };
  });

  var vw, vh, small, hero = $(".hero"), heroMark = $(".hero-mark"), slots = all(".slot");
  var dockEl = $(".dock"), dockBars = all(".dock path");
  var tools = $(".tools"), toolsMark = $(".tools-mark"), items = all(".tools li"), icon = $(".lockup-icon"), lockup = $(".lockup");
  var drawit = $(".drawit figure"), lens = $(".lens"), steps = all(".steps span"), way = $(".waypoint"), wayFrame = $(".waypoint .frame"), wayImg = $(".waypoint img");

  /* Eased values. Targets come from scroll; these follow, so a mouse wheel does not judder. */
  var now = {}, moving = false, start = null, on = -1;
  function follow(key, target) {
    if (!(key in now)) now[key] = target;
    var d = target - now[key];
    if (Math.abs(d) < 0.0008) now[key] = target; else { now[key] += d * 0.16; moving = true; }
    return now[key];
  }
  function box(r) { return { x: r.left, y: r.top, s: r.width / IW }; }
  function blend(a, b, t) { return { x: mix(a.x, b.x, t), y: mix(a.y, b.y, t), s: mix(a.s, b.s, t) }; }
  function put(el, b, x, y, s, ang) {
    var c = Math.cos(ang) * s, d = Math.sin(ang) * s;
    el.setAttribute("transform", "matrix(" + [c, d, -d, c, x - c * b.x + d * b.y, y - d * b.x - c * b.y].map(function (v) { return v.toFixed(3); }).join(" ") + ")");
  }

  function frame(t) {
    moving = false;
    if (start === null) start = t;
    var y = window.scrollY, i, r;
    var intro = Math.min((t - start) / 1300, 1); if (intro < 1) moving = true;

    /* Where the whole mark is: hero, corner, tools, close. */
    var gather = follow("gather", span(y, vh * 0.04, hero.offsetHeight * 0.86));
    var tr = tools.getBoundingClientRect(), run = tr.height - vh, tp = -tr.top / run;
    var grow = follow("grow", span(tr.top, vh * 0.75, 0));
    var cr = lockup.getBoundingClientRect();
    var land = follow("land", span(cr.top, vh * 0.98, vh * 0.42));
    var plate = vw <= 1340, dockW = plate ? 46 : 84, pad = plate ? 26 : 28;
    var dock = { x: vw - pad - dockW, y: vh - pad - dockW * IH / IW, s: dockW / IW };
    var heroBox = box(heroMark.getBoundingClientRect());
    var m = blend(heroBox, dock, ease(gather));
    m = blend(m, box(toolsMark.getBoundingClientRect()), ease(grow));
    if (!small || grow > 0) { /* the tools mark is centred in its cell */
      var h = toolsMark.getBoundingClientRect();
      var want = small ? Math.min(h.width, vh * 0.42) : Math.min(h.width, vh * 0.62), c = { s: want / IW };
      c.x = h.left + (h.width - want) / 2; c.y = small ? 84 : (vh - want * IH / IW) / 2 + 20;
      if (tr.top > 0) c.y += tr.top; if (tr.bottom < vh) c.y += tr.bottom - vh;
      m = blend(blend(heroBox, dock, ease(gather)), c, ease(grow));
    }
    m = blend(m, box(icon.getBoundingClientRect()), ease(land));
    var cx = m.x + IW * m.s / 2, cy = m.y + IH * m.s / 2;
    var docked = gather > 0.98 && grow < 0.02;
    stage.classList.toggle("docked", docked);
    dockEl.classList.toggle("show", docked);

    var loose = 1 - ease(gather), step = Math.floor(span(tp, 0.1, 0.88) * 6 + 0.0001); step = Math.min(step, 5);

    bars.forEach(function (b, n) {
      /* Seated position */
      var sx = m.x + b.x * m.s, sy = m.y + b.y * m.s, s = m.s, ang = 0, op = 1;
      put(b.ghost, b, sx, sy, s, 0);
      b.ghost.style.opacity = (1 - loose) * (land > 0.5 ? 0 : 1);

      /* Hero: the mark pulled apart, drawn in on load */
      if (loose > 0) {
        var enter = out(clamp((intro * 1300 - n * 45) / 850)), pull = 0.42 * loose + (1 - enter) * 2.2;
        sx += (sx - cx) * pull; sy += (sy - cy) * pull;
        ang += (n % 2 ? 1 : -1) * (0.1 + 0.03 * n) * loose + (1 - enter) * (n % 2 ? 0.7 : -0.7);
        op = enter;
      }

      if (n < 4) {
        /* Experiments: corner to rule above the name, then back, set */
        r = slots[n].getBoundingClientRect();
        var lift = follow("lift" + n, span(r.top, vh * 1.02, vh * 0.62)), back = follow("back" + n, span(r.top, vh * 0.16, -vh * 0.16));
        /* The bar travels in an L, along the bottom and up, then along the top and down, to stay clear of the text. */
        var a = ease(span(lift, 0.25, 1)) * (1 - ease(span(back, 0, 0.6)));
        var ay = ease(span(lift, 0, 0.7)) * (1 - ease(span(back, 0.4, 1)));
        if (lift > 0 && back < 1) {
          var turn = -b.ang; if (turn > Math.PI / 2) turn -= Math.PI; if (turn < -Math.PI / 2) turn += Math.PI;
          sx = mix(sx, r.left + r.width / 2, a); sy = mix(sy, Math.max(r.top + r.height / 2, 110 * back), ay);
          s = mix(s, r.width / b.len, a); ang = mix(ang, turn, a);
        }
        dockBars[n].classList.toggle("set", back > 0.97);
        op *= Math.max(loose, clamp(lift * 6));
        if (a > 0 && a < 1) op *= 1 - 0.45 * Math.sin(Math.PI * a);
        if (gather < 1 && lift === 0) op = Math.max(op * loose, 0);
      } else {
        /* Tools: each bar drops in while its name is showing */
        var k = n - 4, a0 = 0.1 + k * 0.13, drop = follow("drop" + n, span(tp, a0, a0 + 0.075));
        var d = 1 - out(drop);
        if (gather > 0 || tp > 0) {
          if (drop > 0 || tp > 0) { sy -= d * vh * 0.9; sx += d * vw * 0.06 * (k % 2 ? 1 : -1); ang += d * 0.9 * (k % 2 ? 1 : -1); }
          op = Math.max(op * loose, clamp(drop * 5));
        }
      }
      b.el.style.opacity = op;
      b.el.style.visibility = op < 0.004 ? "hidden" : "visible";
      put(b.el, b, sx, sy, s, ang);
    });

    if (step !== on && tp > -0.2) { on = step; items.forEach(function (li, q) { li.classList.toggle("on", q === on); }); }

    /* Pictures */
    r = drawit.getBoundingClientRect();
    drawit.style.setProperty("--p", ease(follow("draw", span(r.top, vh * 0.86, vh * 0.16))).toFixed(4));
    r = lens.getBoundingClientRect();
    lens.style.setProperty("--p", ease(follow("lens", span(r.top + r.height / 2, vh * 1.02, vh * 0.5))).toFixed(4));
    steps.forEach(function (el, q) {
      r = el.getBoundingClientRect();
      el.style.setProperty("--lit", mix(0.16, 1, follow("lit" + q, span(r.top, vh * 0.8, vh * 0.55))).toFixed(3));
    });
    if (!small) {
      r = way.getBoundingClientRect();
      var over = wayImg.offsetHeight - wayFrame.offsetHeight;
      wayImg.style.setProperty("--pan", (-over * follow("pan", span(-r.top, vh * 0.12, r.height - vh * 1.05))).toFixed(1));
    }
    lockup.style.setProperty("--w", ease(follow("word", span(cr.top, vh * 0.62, vh * 0.34))).toFixed(4));

    if (moving) requestAnimationFrame(frame); else ticking = false;
  }

  var ticking = false;
  function wake() { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }
  function size() {
    vw = root.clientWidth; vh = window.innerHeight; small = vw <= 860;
    stage.setAttribute("viewBox", "0 0 " + vw + " " + vh); stage.style.width = vw + "px"; stage.style.height = vh + "px";
    wake();
  }
  window.addEventListener("scroll", wake, { passive: true });
  window.addEventListener("resize", size);
  window.addEventListener("load", wake);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(wake);

  /* The corner mark is a map: press a bar to go to its project. Keyboard users have the page's own links. */
  function go(e) {
    var n = solids.indexOf(e.target); if (n < 0) n = ghosts.indexOf(e.target); if (n < 0) return;
    if (n < 4) document.getElementById(solids[n].getAttribute("data-for")).scrollIntoView();
    else toTool(n - 4);
  }
  function toTool(k) {
    var top = tools.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: top + (tools.offsetHeight - vh) * (0.1 + k * 0.13 + 0.1), behavior: "smooth" });
  }
  stage.addEventListener("click", go);
  /* Tabbing to a tool that is not showing scrolls to it. */
  items.forEach(function (li, k) { li.addEventListener("focusin", function () { if (k !== on) toTool(k); }); });
  function hash() { var k = items.findIndex(function (li) { return "#" + li.id === location.hash; }); if (k >= 0) toTool(k); }
  window.addEventListener("hashchange", hash);
  size(); hash();
})();
