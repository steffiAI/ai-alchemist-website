document.documentElement.classList.add("js");
var calm = false;

// Email links are built in the browser so the address is not in the page source for spam bots.
document.querySelectorAll("[data-u]").forEach(function (el) {
  var address = el.dataset.u + "@" + el.dataset.d;
  var subject = el.dataset.s ? "?subject=" + encodeURIComponent(el.dataset.s) : "";
  el.setAttribute("href", "mailto:" + address + subject);
  if (el.hasAttribute("data-show")) el.textContent = address;
});

var orbit = document.getElementById("orbit");

// The element symbols orbit the shield. Touching the shield lights it up;
// clicking it sends the symbols to the four corners, clicking again releases them.
var emblem = document.getElementById("emblem");
if (emblem && orbit) {
  var medals = orbit.querySelectorAll(".el");
  var corner = -Math.PI / 4;            // first symbol rests at the top right
  var phase = corner, settled = false, hovered = false, last = null;
  var speed = (Math.PI * 2) / (calm ? 80 : 22);

  function place() {
    var radius = orbit.clientWidth * 0.47;
    medals.forEach(function (m, i) {
      var a = phase + (i * Math.PI) / 2;
      m.style.transform = "translate(" + (Math.cos(a) * radius).toFixed(1) + "px," + (Math.sin(a) * radius).toFixed(1) + "px)";
    });
  }
  function nearestCorner() {
    return corner + Math.round((phase - corner) / (Math.PI / 2)) * (Math.PI / 2);
  }
  function tick(now) {
    var dt = last === null ? 0 : Math.min((now - last) / 1000, 0.1);
    last = now;
    if (settled) phase += (nearestCorner() - phase) * Math.min(1, dt * 6);
    else phase += speed * dt;
    place();
    requestAnimationFrame(tick);
  }
  function light() { orbit.classList.toggle("lit", settled || hovered); }

  emblem.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") { hovered = true; light(); } });
  emblem.addEventListener("pointerleave", function () { hovered = false; light(); });
  emblem.addEventListener("click", function () {
    settled = !settled;
    emblem.setAttribute("aria-pressed", String(settled));
    light();
    if (settled) burst();
  });
  place();
  requestAnimationFrame(tick);
}

function burst(host, count, reachFactor) {
  host = host || orbit; count = count || 14; reachFactor = reachFactor || 1;
  if (!host || !host.animate) return;
  for (var i = 0; i < count; i++) {
    var spark = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    spark.setAttribute("viewBox", "0 0 48 48");
    spark.setAttribute("class", "burst");
    spark.innerHTML = '<path fill="currentColor" d="M24 4C25 17 31 23 44 24C31 25 25 31 24 44C23 31 17 25 4 24C17 23 23 17 24 4Z"/>';
    host.appendChild(spark);
    var angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
    var reach = host.clientWidth * reachFactor * (0.38 + Math.random() * 0.22);
    var move = spark.animate([
      { transform: "translate(0,0) scale(0.4)", opacity: 1 },
      { transform: "translate(" + Math.cos(angle) * reach + "px," + Math.sin(angle) * reach + "px) scale(1.5) rotate(90deg)", opacity: 0 }
    ], { duration: 900 + Math.random() * 500, easing: "cubic-bezier(.2,.7,.3,1)" });
    move.onfinish = (function (node) { return function () { node.remove(); }; })(spark);
  }
}

// The 3-second test: first a wall of text, then a poster with one clear message.
var start = document.getElementById("test-start");
if (start) {
  var stage = document.getElementById("test-stage");
  var poster = document.getElementById("mini-poster");
  var fill = document.getElementById("test-fill");
  var msg = document.getElementById("test-msg");
  var round = 0;
  start.addEventListener("click", function () {
    var good = round % 2 === 1;
    stage.hidden = false;
    start.disabled = true;
    poster.classList.toggle("good", good);
    poster.classList.remove("gone");
    msg.textContent = "Read this poster.";
    fill.style.transition = "none";
    fill.style.transform = "scaleX(0)";
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        fill.style.transition = "transform 3s linear";
        fill.style.transform = "scaleX(1)";
      });
    });
    setTimeout(function () {
      poster.classList.add("gone");
      msg.textContent = good
        ? "Three seconds, and you got the message. That is what you build in the workshop."
        : "Three seconds. What did you take away? Exactly. Now try a better poster.";
      start.textContent = good ? "Start over" : "Show me a better poster";
      start.disabled = false;
      round++;
    }, 3000);
  });
}

// The top logo flips and throws sparks when it is clicked or tapped.
var brand = document.getElementById("brand");
if (brand) {
  brand.addEventListener("click", function () {
    brand.classList.remove("zap");
    void brand.offsetWidth;
    brand.classList.add("zap");
    burst(brand.querySelector(".brand-mark"), 8, 2.6);
    setTimeout(function () { brand.classList.remove("zap"); }, 1200);
  });
}

// Numbers count up when they scroll into view.
function countUp(el) {
  var to = parseFloat(el.dataset.to), dec = parseInt(el.dataset.dec || "0", 10);
  var pre = el.dataset.pre || "", suf = el.dataset.suf || "", t0 = null;
  function show(v) {
    el.textContent = pre + (dec ? v.toFixed(dec) : Math.round(v).toLocaleString("en-US")) + suf;
  }
  if (calm) return show(to);
  function step(now) {
    if (t0 === null) t0 = now;
    var k = Math.min((now - t0) / 1400, 1);
    show(to * (1 - Math.pow(1 - k, 3)));
    if (k < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}

// Cards turn from lead to gold, bars grow and numbers count up as they scroll into view.
var groups = document.querySelectorAll(".reveal-group, .reveal-bars, [data-to]");
function wake(node) {
  node.classList.add("in");
  if (node.hasAttribute("data-to")) countUp(node);
}
if ("IntersectionObserver" in window) {
  var watcher = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) { wake(entry.target); watcher.unobserve(entry.target); }
    });
  }, { threshold: 0.15 });
  groups.forEach(function (g) { watcher.observe(g); });
} else {
  groups.forEach(wake);
}

// Tap buttons: one choice per question, or several where the question allows it.
function press(btn, on) { btn.setAttribute("aria-pressed", String(on)); }
document.querySelectorAll(".q").forEach(function (q) {
  q.addEventListener("click", function (e) {
    var btn = e.target.closest("button");
    if (!btn) return;
    if (q.hasAttribute("data-multi")) return press(btn, btn.getAttribute("aria-pressed") !== "true");
    q.querySelectorAll("button").forEach(function (b) { press(b, b === btn); });
  });
});
function pick(question, label) {
  document.querySelectorAll('.q[data-q="' + question + '"] button').forEach(function (b) {
    if (b.textContent === label) press(b, true);
  });
}
document.querySelectorAll("[data-pick]").forEach(function (a) {
  a.addEventListener("click", function () { pick("Interested in", a.dataset.pick); });
});

// "I'm from" in the hero tailors the page and fills in the first answer.
var leads = {
  uni: ["Workshops for your PhD students, postdocs and PIs, and tools built for your bench.", "University or institute"],
  pharma: ["AI training for your team, automated workflows, and AI that stays on your own computers.", "Company"],
  solo: ["Job applications with AI, a LinkedIn profile that stands out, and 1:1 sessions.", "Just me"]
};
var aud = document.getElementById("aud"), heroLead = document.getElementById("hero-lead");
if (aud) {
  var general = heroLead.textContent;
  aud.addEventListener("click", function (e) {
    var btn = e.target.closest("button");
    if (!btn) return;
    var off = btn.getAttribute("aria-pressed") === "true";
    aud.querySelectorAll("button").forEach(function (b) { press(b, b === btn && !off); });
    if (off) { delete document.body.dataset.aud; heroLead.textContent = general; return; }
    document.body.dataset.aud = btn.dataset.aud;
    heroLead.textContent = leads[btn.dataset.aud][0];
    document.querySelectorAll('.q[data-q="From"] button').forEach(function (b) { press(b, b.textContent === leads[btn.dataset.aud][1]); });
  });
}

// The inquiry is written in the browser and leaves through the visitor's own mail app.
var build = document.getElementById("build");
if (build) {
  build.addEventListener("click", function () {
    var lines = ["Hello Stefanie,", "", "I would like to ask about working with The AI Alchemist.", ""];
    document.querySelectorAll(".q").forEach(function (q) {
      var chosen = Array.prototype.filter.call(q.querySelectorAll("button"), function (b) { return b.getAttribute("aria-pressed") === "true"; })
        .map(function (b) { return b.textContent; });
      if (q.dataset.q === "When") {
        var from = document.getElementById("d-from").value, to = document.getElementById("d-to").value;
        var span = document.getElementById("cal-sum").textContent;
        if (from) chosen = [to ? span : nice(from)].concat(chosen);
      }
      if (chosen.length) lines.push(q.dataset.q + ": " + chosen.join(", "));
    });
    var who = document.getElementById("who").value.trim();
    lines.push("", "Best regards", who);
    var text = lines.join("\n").trim();
    document.getElementById("inquiry").textContent = text;
    document.getElementById("mail-go").setAttribute("href", "mailto:hello2026" + "@" + "ai-alchemist.de?subject=" + encodeURIComponent("Inquiry: The AI Alchemist") + "&body=" + encodeURIComponent(text));
    document.getElementById("result").hidden = false;
    document.getElementById("mail-hint").hidden = true;
  });
  // If no mail app takes over, say so and leave the text on the clipboard.
  document.getElementById("mail-go").addEventListener("click", function () {
    var hint = document.getElementById("mail-hint"), left = false;
    function away() { left = true; }
    window.addEventListener("blur", away, { once: true });
    document.addEventListener("visibilitychange", away, { once: true });
    try { navigator.clipboard.writeText(document.getElementById("inquiry").textContent).catch(function () {}); } catch (err) {}
    setTimeout(function () { if (!left) hint.hidden = false; }, 1500);
  });
  document.getElementById("copy").addEventListener("click", function () {
    var btn = this, text = document.getElementById("inquiry").textContent;
    function done(ok) { btn.textContent = ok ? "Copied" : "Select the text to copy"; }
    try { navigator.clipboard.writeText(text).then(function () { done(true); }, function () { done(false); }); }
    catch (err) { done(false); }
  });
}

// The inquiry builder shows one question at a time and moves on after each tap.
var builder = document.getElementById("builder");
if (builder) {
  var steps = builder.querySelectorAll(".step"), at = 0;
  var back = document.getElementById("back"), count = document.getElementById("count");
  function go(n) {
    at = Math.max(0, Math.min(n, steps.length - 1));
    builder.classList.remove("done");
    document.getElementById("result").hidden = true;
    steps.forEach(function (st, i) { st.classList.toggle("on", i === at); });
    back.hidden = at === 0;
    count.textContent = (at + 1) + " of " + steps.length;
    document.getElementById("bar").style.width = ((at + 1) / steps.length * 100) + "%";
  }
  steps.forEach(function (st, i) {
    var q = st.querySelector(".q");
    if (q && !q.hasAttribute("data-multi") && !st.querySelector(".next")) q.addEventListener("click", function (e) {
      if (e.target.closest("button")) setTimeout(function () { go(i + 1); }, 220);
    });
    var next = st.querySelector(".next");
    if (next) next.addEventListener("click", function () { go(i + 1); });
  });
  back.addEventListener("click", function () { go(at - 1); });
  build.addEventListener("click", function () { builder.classList.add("done"); document.getElementById("bar").style.width = "100%"; });
  document.querySelectorAll("[data-pick]").forEach(function (a) { a.addEventListener("click", function () { go(0); }); });
  go(0);
}

// Date range calendar: tap the first day, then the last day.
var months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
function nice(s) { var p = s.split("-"); return +p[2] + " " + months[+p[1] - 1].slice(0, 3) + " " + p[0]; }
var cal = document.getElementById("cal");
if (cal) {
  var dFrom = document.getElementById("d-from"), dTo = document.getElementById("d-to");
  var grid = document.getElementById("cal-grid"), calTitle = document.getElementById("cal-title"), calSum = document.getElementById("cal-sum");
  function iso(d) { return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
  var today = iso(new Date()), minDay = cal.dataset.min > today ? cal.dataset.min : today;
  var firstMonth = new Date(+minDay.slice(0, 4), +minDay.slice(5, 7) - 1, 1), shown = new Date(firstMonth);
  function draw() {
    calTitle.textContent = months[shown.getMonth()] + " " + shown.getFullYear();
    document.getElementById("cal-prev").disabled = shown <= firstMonth;
    grid.textContent = "";
    var lead = (shown.getDay() + 6) % 7, days = new Date(shown.getFullYear(), shown.getMonth() + 1, 0).getDate();
    for (var i = 0; i < lead; i++) grid.appendChild(document.createElement("span"));
    for (var d = 1; d <= days; d++) {
      var day = iso(new Date(shown.getFullYear(), shown.getMonth(), d)), b = document.createElement("button");
      b.type = "button"; b.textContent = d; b.dataset.day = day; b.disabled = day < minDay;
      var from = dFrom.value, to = dTo.value || from;
      if (from && day >= from && day <= to) b.className = day === from || day === to ? "edge" : "mid";
      grid.appendChild(b);
    }
    calSum.textContent = !dFrom.value ? "Tap the first and the last day that would suit you."
      : !dTo.value ? "From " + nice(dFrom.value) + ". Now tap the last day."
      : dFrom.value === dTo.value ? nice(dFrom.value) : nice(dFrom.value) + " to " + nice(dTo.value);
  }
  grid.addEventListener("click", function (e) {
    var day = e.target.dataset && e.target.dataset.day;
    if (!day) return;
    if (!dFrom.value || dTo.value || day < dFrom.value) { dFrom.value = day; dTo.value = ""; }
    else dTo.value = day;
    draw();
  });
  document.getElementById("cal-prev").addEventListener("click", function () { shown.setMonth(shown.getMonth() - 1); draw(); });
  document.getElementById("cal-next").addEventListener("click", function () { shown.setMonth(shown.getMonth() + 1); draw(); });
  draw();
}

// The last words of the contact heading dissolve in a puff of sparks.
var vanish = document.getElementById("vanish");
if (vanish) {
  vanish.addEventListener("pointerenter", function () { burst(vanish, 10, 0.9); });
  vanish.addEventListener("click", function () {
    vanish.classList.add("go");
    setTimeout(function () { vanish.classList.remove("go"); }, 2600);
  });
}

// The poster opens fitted to the screen. Two fingers zoom it; with a mouse, a click zooms.
var zoom = document.getElementById("zoom"), box = document.getElementById("lightbox");
if (zoom && box) {
  var big = document.getElementById("lb-img"), pane = box.querySelector(".lb-scroll"), hint = document.getElementById("lb-hint");
  var scale = 1, pinch = null, touched = 0;
  function base() { return Math.min(pane.clientWidth - 24, 900); }
  function setScale(next, cx, cy) {
    next = Math.max(1, Math.min(next, 5));
    var r = big.getBoundingClientRect();
    var fx = (cx - r.left) / r.width, fy = (cy - r.top) / r.height;
    scale = next;
    big.style.width = base() * scale + "px";
    pane.classList.toggle("zoomed", scale > 1.05);
    var p = pane.getBoundingClientRect();
    pane.scrollLeft = big.offsetLeft + fx * big.offsetWidth - (cx - p.left);
    pane.scrollTop = big.offsetTop + fy * big.offsetHeight - (cy - p.top);
  }
  function spread(t) { return Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY); }
  function shut() { box.hidden = true; }
  zoom.addEventListener("click", function () {
    if (!big.getAttribute("src")) big.setAttribute("src", big.dataset.src);
    box.hidden = false;
    scale = 1; big.style.width = base() + "px"; pane.classList.remove("zoomed");
    pane.scrollTop = 0; pane.scrollLeft = 0;
    hint.textContent = "ontouchstart" in window ? "Pinch to zoom" : "Click the poster to zoom";
  });
  pane.addEventListener("touchstart", function (e) {
    touched = Date.now();
    if (e.touches.length === 2) pinch = { d: spread(e.touches), s: scale };
  }, { passive: true });
  pane.addEventListener("touchmove", function (e) {
    if (e.touches.length !== 2 || !pinch) return;
    e.preventDefault();
    setScale(pinch.s * spread(e.touches) / pinch.d, (e.touches[0].clientX + e.touches[1].clientX) / 2, (e.touches[0].clientY + e.touches[1].clientY) / 2);
  }, { passive: false });
  pane.addEventListener("touchend", function (e) { touched = Date.now(); if (e.touches.length < 2) pinch = null; }, { passive: true });
  big.addEventListener("click", function (e) {
    if (Date.now() - touched < 700) return;
    setScale(scale > 1.05 ? 1 : 2.4, e.clientX, e.clientY);
  });
  document.getElementById("lb-close").addEventListener("click", shut);
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !box.hidden) shut(); });
}

// The interests are sorted by who is asking.
var order = {
  "Company": ["Consulting", "Local AI and cybersecurity", "A custom tool", "A website", "Presentations", "Smart AI for researchers", "Coding with AI", "Copy and visuals", "LinkedIn connections", "Poster in Minutes", "Job applications with AI", "Know your rights with AI"],
  "University or institute": ["Poster in Minutes", "Presentations", "Smart AI for researchers", "Coding with AI", "A website", "A custom tool", "Local AI and cybersecurity", "LinkedIn connections", "Job applications with AI", "Copy and visuals", "Know your rights with AI", "Consulting"],
  "School": ["Job applications with AI", "Know your rights with AI", "LinkedIn connections", "Coding with AI", "Smart AI for researchers", "Poster in Minutes", "Presentations", "A website", "Copy and visuals", "A custom tool", "Local AI and cybersecurity", "Consulting"],
  "Just me": ["Job applications with AI", "Know your rights with AI", "LinkedIn connections", "Copy and visuals", "Presentations", "A website", "Coding with AI", "Poster in Minutes", "Smart AI for researchers", "Local AI and cybersecurity", "A custom tool", "Consulting"]
};
function sortInterests() {
  var from = document.querySelector('.q[data-q="From"] button[aria-pressed="true"]');
  var list = document.querySelector('.q[data-q="Interested in"]');
  if (!from || !list || !order[from.textContent]) return;
  order[from.textContent].forEach(function (label) {
    Array.prototype.forEach.call(list.querySelectorAll("button"), function (b) { if (b.textContent === label) list.appendChild(b); });
  });
}
document.querySelectorAll('.q[data-q="From"], #aud').forEach(function (el) { el.addEventListener("click", function () { setTimeout(sortInterests, 0); }); });

// Each process card plays its element: earth shakes and crumbles, water rises, fire burns, air blows.
function rnd(a, b) { return a + Math.random() * (b - a); }
function speck(card, css, frames, opts) {
  var el = document.createElement("span");
  el.className = "fx";
  for (var k in css) el.style[k] = css[k];
  card.appendChild(el);
  el.animate(frames, opts).onfinish = function () { el.remove(); };
}
var play = {
  fire: function (card, w, h) {
    for (var i = 0; i < 26; i++) {
      var size = rnd(8, 22), x = rnd(0.08, 0.92) * w, drift = rnd(-24, 24);
      speck(card, { width: size + "px", height: size * 1.4 + "px", left: x + "px", bottom: "-20px", background: i % 3 ? "#F2D27A" : "#FFE9A8", filter: "blur(3px)" },
        [{ transform: "translate(0,0) scale(1)", opacity: 0.9 }, { transform: "translate(" + drift + "px," + -rnd(0.5, 1) * h + "px) scale(0.2)", opacity: 0 }],
        { duration: rnd(900, 1700), delay: rnd(0, 900), easing: "ease-out" });
    }
  },
  water: function (card, w, h) {
    var shapes = [
      "M0,200 L0,176 C46,173 72,160 124,152 C166,147 204,150 222,157 C234,162 242,167 248,171 C242,169 234,168 226,168 C202,168 182,174 172,179 C162,184 202,190 320,188 L320,200 Z",
      "M0,200 L0,142 C46,132 72,86 124,60 C166,42 206,52 222,76 C230,90 228,100 220,106 C222,98 218,88 206,84 C176,74 140,106 126,142 C116,170 176,188 320,178 L320,200 Z",
      "M0,200 L0,128 C46,118 72,62 124,40 C166,23 204,40 208,74 C210,96 191,106 178,97 C191,90 192,72 178,64 C150,52 122,92 112,132 C104,166 170,184 320,172 L320,200 Z",
      "M0,200 L0,152 C46,148 72,122 124,106 C166,96 210,106 232,130 C244,146 240,162 226,168 C234,158 230,144 214,140 C186,134 160,152 150,168 C142,182 190,192 320,188 L320,200 Z",
      "M0,200 L0,182 C46,180 72,176 124,174 C166,173 204,174 232,177 C246,179 256,181 262,183 C256,182 246,182 236,182 C210,182 190,184 180,186 C170,188 210,192 320,192 L320,200 Z"
    ].map(function (d) { return d.match(/-?\d+(\.\d+)?/g).map(function (v, idx) { return idx % 2 ? 200 - (200 - v) * 0.6 : +v; }); });
    var template = "M#,# L#,# C#,# #,# #,# C#,# #,# #,# C#,# #,# #,# C#,# #,# #,# C#,# #,# #,# C#,# #,# #,# L#,# Z";
    var stops = [0, 0.28, 0.55, 0.78, 1], curl = [0, 0.35, 1, 0.5, 0];
    var ns = "http://www.w3.org/2000/svg";
    var wave = document.createElement("span");
    wave.className = "wave";
    wave.innerHTML = '<svg viewBox="0 0 320 200" preserveAspectRatio="none"><path fill="rgba(242,210,122,0.2)" stroke="#F2D27A" stroke-width="2.5" stroke-linejoin="round"/><g fill="#FFE9A8"></g></svg>';
    card.appendChild(wave);
    var path = wave.querySelector("path"), foam = wave.querySelector("g"), dots = [];
    for (var i = 0; i < 7; i++) { var dot = document.createElementNS(ns, "circle"); foam.appendChild(dot); dots.push(dot); }
    var t0 = null, sprayed = false, total = 2100;
    function frame(now) {
      if (t0 === null) t0 = now;
      var t = Math.min((now - t0) / total, 1), k = 0;
      while (k < stops.length - 2 && t > stops[k + 1]) k++;
      var u = (t - stops[k]) / (stops[k + 1] - stops[k]);
      u = u * u * (3 - 2 * u);
      var from = shapes[k], to = shapes[k + 1], n = 0;
      var pts = from.map(function (v, idx) { return v + (to[idx] - v) * u; });
      var d = template.replace(/#/g, function () { return pts[n++].toFixed(1); });
      // long flat water behind and ahead, so the crest can roll across the whole card
      var back = pts[3].toFixed(1), front = pts[39].toFixed(1);
      d = d.replace(/^M[^C]+/, "M-900,200 L-900,190 L-150,190 C-70,190 -50," + back + " 0," + back + " ")
           .replace(/L[^L]+Z$/, "C365," + front + " 380,190 450,190 L1200,190 L1200,200 Z");
      path.setAttribute("d", d);
      // foam fingers hang on the lip of the wave while it curls
      var c = curl[k] + (curl[k + 1] - curl[k]) * u, lipX = pts[22], lipY = pts[23];
      dots.forEach(function (dot, i) {
        var ang = -0.9 + i * 0.5;
        dot.setAttribute("cx", (lipX + Math.cos(ang) * (10 + i * 2.2) * c).toFixed(1));
        dot.setAttribute("cy", (lipY + Math.sin(ang) * (10 + i * 2.2) * c - 2).toFixed(1));
        dot.setAttribute("r", ((i % 2 ? 3.2 : 4.6) * c).toFixed(1));
      });
      // the crest travels from off the left edge to off the right edge
      var waveW = wave.clientWidth, x = -0.8 * waveW + t * (w + 0.5 * waveW);
      wave.style.transform = "translateX(" + x.toFixed(1) + "px)";
      wave.style.opacity = t < 0.06 ? String(t / 0.06) : t > 0.9 ? String((1 - t) / 0.1) : "1";
      if (!sprayed && t > 0.66) {
        sprayed = true;
        var sx = x + lipX / 320 * waveW, sy = lipY / 200 * h;
        for (var q = 0; q < 18; q++) {
          var size = rnd(3, 7);
          speck(card, { width: size + "px", height: size + "px", left: sx + rnd(-14, 14) + "px", top: sy + rnd(-8, 14) + "px", background: "#FFE9A8" },
            [{ transform: "translate(0,0)", opacity: 0.95 }, { transform: "translate(" + rnd(10, 70) + "px," + -rnd(20, 70) + "px)", opacity: 0.9, offset: 0.45 }, { transform: "translate(" + rnd(40, 130) + "px," + rnd(10, 60) + "px)", opacity: 0 }],
            { duration: rnd(800, 1300), delay: rnd(0, 250), easing: "ease-out" });
        }
      }
      if (t < 1) requestAnimationFrame(frame); else wave.remove();
    }
    requestAnimationFrame(frame);
  },
  earth: function (card, w, h) {
    for (var i = 0; i < 22; i++) {
      var size = rnd(4, 10);
      speck(card, { width: size + "px", height: size + "px", left: rnd(0.04, 0.96) * w + "px", top: "-12px", background: i % 2 ? "#F2D27A" : "#B8973F", borderRadius: "2px" },
        [{ transform: "translateY(0) rotate(0deg)", opacity: 1 }, { transform: "translateY(" + (h - rnd(0, 14)) + "px) rotate(" + rnd(-180, 180) + "deg)", opacity: 1, offset: 0.8 }, { transform: "translateY(" + h + "px) rotate(0deg)", opacity: 0 }],
        { duration: rnd(900, 1500), delay: rnd(0, 600), easing: "cubic-bezier(.5,0,1,.6)" });
    }
  },
  air: function (card, w, h) {
    for (var i = 0; i < 12; i++) {
      var len = rnd(40, 110), y = rnd(0.08, 0.92) * h, lift = rnd(-18, 18);
      speck(card, { width: len + "px", height: "2px", left: -len + "px", top: y + "px", background: "linear-gradient(90deg, transparent, #F2D27A)", borderRadius: "2px" },
        [{ transform: "translate(0,0)", opacity: 0 }, { opacity: 0.8, offset: 0.3 }, { transform: "translate(" + (w + len * 2) + "px," + lift + "px)", opacity: 0 }],
        { duration: rnd(700, 1300), delay: rnd(0, 1100), easing: "ease-in-out" });
    }
  }
};
document.querySelectorAll(".el-card").forEach(function (card) {
  function run() {
    if (card.classList.contains("play") || !card.animate) return;
    card.classList.add("play");
    play[card.dataset.el](card, card.clientWidth, card.clientHeight);
    setTimeout(function () { card.classList.remove("play"); }, 2200);
  }
  card.addEventListener("click", run);
  card.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); run(); } });
});

// highlight the section you are in
(function () {
  var nav = document.getElementById("main-nav");
  if (!nav) return;
  var links = [].slice.call(nav.querySelectorAll('a[href^="#"]'));
  var items = links.map(function (a) { return { a: a, el: document.getElementById(a.getAttribute("href").slice(1)) }; }).filter(function (i) { return i.el; });
  var ticking = false;
  function update() {
    ticking = false;
    var line = document.querySelector(".top").offsetHeight + 24, current = null;
    items.forEach(function (i) { if (i.el.getBoundingClientRect().top <= line) current = i; });
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) current = items[items.length - 1];
    items.forEach(function (i) { i.a.classList.toggle("active", i === current); });
  }
  window.addEventListener("scroll", function () { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
  update();
})();
