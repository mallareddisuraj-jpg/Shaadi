(() => {
  /* The site opens straight on the names: the garden settles in (the slow zoom and the words writing in), then rests. */
  (() => {
    const hero = document.getElementById("hero"); if (!hero) return;
    hero.classList.add("is-waiting");
    requestAnimationFrame(() => requestAnimationFrame(() => {
      hero.classList.replace("is-waiting", "is-landing");
      setTimeout(() => hero.classList.replace("is-landing", "is-home"), 6000);
    }));
  })();

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Lanterns ---------- */
  let seed = 7;
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  document.querySelectorAll(".lanterns").forEach((field) => {
    const count = Number(field.dataset.count || 8);
    for (let i = 0; i < count; i++) {
      const l = document.createElement("span");
      l.className = "lantern";
      const depth = rand();                         // 0 = far, 1 = near
      const w = Math.round(14 + depth * 26);
      l.style.setProperty("--w", `${w}px`);
      l.style.setProperty("--o", (0.45 + depth * 0.55).toFixed(2));
      l.style.setProperty("--b", depth < 0.35 ? "2px" : "0px");
      l.style.setProperty("--d", `${(7 - depth * 3).toFixed(1)}s`);
      l.style.setProperty("--delay", `${(-rand() * 6).toFixed(1)}s`);
      l.style.setProperty("--dx", `${Math.round((rand() - 0.5) * 24)}px`);
      l.style.left = `${(i + 0.15 + rand() * 0.7) * (100 / count)}%`;
      l.style.top = `${4 + rand() * 78}%`;
      field.appendChild(l);
    }
  });

  /* ---------- Parallax ---------- */
  const layers = [...document.querySelectorAll("[data-speed]")];
  let ticking = false;
  const parallax = () => {
    const vh = window.innerHeight;
    for (const el of layers) {
      const host = el.parentElement.getBoundingClientRect();
      if (host.bottom < -vh || host.top > vh * 2) continue;
      const speed = Number(el.dataset.speed);
      const offset = (host.top + host.height / 2 - vh / 2) * (1 - speed);
      el.style.transform = `translate3d(0, ${offset.toFixed(1)}px, 0)`;
    }
    ticking = false;
  };
  if (!reduceMotion) {
    // (no scroll listener: nothing on the page uses data-speed any more)
  }

  /* ---------- Reveal on scroll ---------- */
  const groups = new Map();
  document.querySelectorAll(".reveal").forEach((el) => {
    const parent = el.parentElement;
    const i = groups.get(parent) || 0;
    groups.set(parent, i + 1);
    el.style.setProperty("--rd", `${Math.min(i * 0.12, 0.8)}s`);
  });
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
  }, { threshold: 0.15 });
  document.querySelectorAll(".reveal").forEach((el) => io.observe(el));


  /* ---------- Music: the couple's song (assets/music/song.mp3), the whole track on repeat, kept soft ----------
     The file is already trimmed to start at 0:24, where the violin comes in, turned down, and faded at both ends so the repeat is seamless.
     It streams, so it starts quickly. Phones only allow sound after a tap, so it starts on the guest's first tap
     anywhere on the page (a scroll alone doesn't count, by the browsers' rules), or on the music button. */
  const btn = document.getElementById("music");
  const song = new Audio("assets/music/song.mp3?v=3");
  song.loop = true; song.preload = "auto"; song.setAttribute("playsinline", ""); song.volume = 1;
  let on = false, wantPlay = false;
  const setPlaying = (v) => {
    on = v; btn.classList.toggle("is-playing", v);
    btn.setAttribute("aria-pressed", String(v)); btn.setAttribute("aria-label", v ? "Pause music" : "Play music");
  };
  song.addEventListener("playing", () => setPlaying(true));
  song.addEventListener("pause", () => { if (!wantPlay) setPlaying(false); });
  // music is ON by default: the button shows the playing state from the start, and the song starts the moment the browser
  // allows it. Phones only allow sound after the guest touches the page, so every early touch, tap or key press tries again
  // until it works; a guest who turns it off with the button stays off.
  wantPlay = true; setPlaying(true);
  let userOff = false;
  const tryPlay = () => { if (userOff) return; const p = song.play(); if (p && p.then) p.then(stopTrying, () => {}); };
  const events = ["touchstart", "touchend", "pointerdown", "pointerup", "click", "keydown", "scroll", "wheel"];
  const nudge = (e) => { if (e && e.target && e.target.closest && e.target.closest("#music")) return; tryPlay(); };
  function stopTrying() { events.forEach((t) => document.removeEventListener(t, nudge, { capture: true })); window.removeEventListener("scroll", nudge); }
  events.forEach((t) => document.addEventListener(t, nudge, { capture: true, passive: true }));
  window.addEventListener("scroll", nudge, { passive: true });
  tryPlay();   // desktop browsers often allow it straight away
  btn.addEventListener("click", (e) => {
    e.stopPropagation();
    if (on && !song.paused) { userOff = true; wantPlay = false; song.pause(); setPlaying(false); }
    else if (on && song.paused) { userOff = false; tryPlay(); }      // shown as on but not yet allowed: this tap starts it
    else { userOff = false; wantPlay = true; setPlaying(true); tryPlay(); }
  });
  // quiet when the guest switches away, back on when they return (unless they turned it off)
  document.addEventListener("visibilitychange", () => { if (document.hidden) { if (!song.paused) song.pause(); } else if (!userOff && wantPlay) tryPlay(); });

  /* ---------- Main scene: layers part at different speeds as the page scrolls ---------- */
  const hero = document.getElementById("hero");
  const flies = document.getElementById("flies");
  if (hero && !reduceMotion) {
    const depth = { back: .22, ripples: .2, boat: .18, bank: .1, umbrella: .1, tassels: .1, couple: .1, feet: .1, trunks: .08, "fronds-r": -.14,
      "fronds-l": -.14, "canopy-l": -.1, bells: -.2, vine: -.06, "banana-r": -.05, ferns: -.02, teal: -.1, plumeria: -.1 };
    const parts = [...hero.querySelectorAll(".ly")].map((el) => [el, depth[el.className.split("ly--")[1]] || 0]).filter((x) => x[1]);
    let queued = false;
    const part = () => {
      queued = false;
      const y = window.scrollY, away = y > hero.offsetHeight;
      hero.classList.toggle("is-away", away);
      if (!away) for (const [el, d] of parts) el.style.transform = `translate3d(0, ${(y * d).toFixed(1)}px, 0)`;
    };
    // The garden no longer moves its layers against the scroll: that ran script on every frame and held the phone
    // back from scrolling at its full refresh rate. It scrolls as one picture now; its animations pause once off screen.
    for (let i = 0; i < 20; i++) {
      const petal = i > 13, el = document.createElement(petal ? "b" : "i"), u = (n) => (Math.random() - .5) * n;
      el.style.cssText = `left:${Math.random() * 100}%;${petal ? "" : `top:${Math.random() * 100}%;`}--t:${(petal ? 13 : 6) + Math.random() * 8}s;--d:${-Math.random() * 18}s;--x:${u(petal ? 240 : 150)}px;--y:${u(150)}px`;
      flies.appendChild(el);
    }
  }

  /* ---------- Event scenes: --p runs 0 to 1 as each passes the screen ---------- */
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const span = (p, a, b) => { const t = clamp((p - a) / (b - a)); return t * t * (3 - 2 * t); };
  const scenes = [...document.querySelectorAll("[data-p]")];
  const scroll2 = () => {
    const vh = window.innerHeight;
    for (const el of scenes) {
      const r = el.getBoundingClientRect();
      if (r.bottom < -vh || r.top > vh * 2) continue;
      const p = clamp((vh - r.top) / vh);   // 1 once its top reaches the top of the screen
      el.style.setProperty("--p", p.toFixed(4));
    }
  };
  // (the old --p scroll values are no longer used by anything)

  /* ---------- Add to calendar: one entry for both days. iPhones and iPads get the Apple Calendar file, everyone else Google ---------- */
  {
    const btn = document.getElementById("calBtn"), ua = navigator.userAgent;
    const apple = !/Android/.test(ua) && (/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1));
    if (btn && apple) { btn.href = "assets/harini-suraj-wedding.ics"; btn.removeAttribute("target"); }
  }

  /* ---------- RSVP: the reply goes into the family's Google Sheet ----------
     SHEET_URL is the web-app address of the Apps Script in tools/rsvp-sheet.gs (see HANDOFF.md). Until it is set,
     the form still thanks the guest but sends nothing. */
  {
    const SHEET_URL = "https://script.google.com/macros/s/AKfycbwoQ7jvkJMXV-lJMCpPGitM_T0vQlr83a7Bl-v23bFYup1s9qXiyTVNFna3xdFXAdjy/exec";
    const form = document.getElementById("rsvpForm");
    if (form) {
      const travel = document.getElementById("rsvpTravel");
      const total = document.getElementById("rsvpTotal"), done = document.getElementById("rsvpDone"), err = document.getElementById("rsvpErr");
      const count = { adults: 1, kids: 0 };
      const pick = (sel, v) => { const o = form.querySelector(`select[name="${sel}"] option[value="${v}"]`); return o ? o.textContent : ""; };
      const dayLabel = (v) => (v ? pick("departure_date", v) + " 2027" : "");
      const timeLabel = (v) => { if (!v) return ""; const [h, m] = v.split(":").map(Number); return `${((h + 11) % 12) + 1}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`; };
      const when = (d, t) => [d ? pick("arrival_date", d) + " 2027" : "", timeLabel(t)].filter(Boolean).join(" · ");
      const showTotal = () => { const n = count.adults + count.kids; if (total) total.textContent = `${n} ${n === 1 ? "guest" : "guests"} in all`; };
      form.querySelectorAll(".stepper").forEach((st) => {
        const key = st.dataset.for, out = st.querySelector("output");
        st.addEventListener("click", (e) => {
          const b = e.target.closest("button"); if (!b) return;
          count[key] = Math.max(key === "adults" ? 1 : 0, Math.min(20, count[key] + Number(b.dataset.step)));
          out.textContent = count[key]; showTotal();
        });
      });
      form.addEventListener("change", (e) => {
        if (e.target.name === "booked") travel.hidden = e.target.value !== "Yes";
      });
      form.addEventListener("submit", async (e) => {
        e.preventDefault(); err.hidden = true;
        const fd = new FormData(form);
        const name = (fd.get("name") || "").trim(), phone = (fd.get("phone") || "").trim();
        if (!name || !phone) { err.textContent = "Please add your name and phone number."; err.hidden = false; return; }
        const row = { submitted: new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" }), name, phone, adults: count.adults, children: count.kids,
          total: count.adults + count.kids, travel_booked: fd.get("booked") || "" };
        if (fd.get("booked") === "Yes") Object.assign(row, { mode: (fd.get("mode") || "") + (fd.get("mode") === "Train" && fd.get("station") ? " · " + (fd.get("station") === "Other" ? ((fd.get("station_other") || "").trim() || "Other") : fd.get("station")) : ""), arrival_time: when(fd.get("arrival_date"), fd.get("arrival_time")),
          departure_date: dayLabel(fd.get("departure_date")), departure_time: timeLabel(fd.get("departure_time")) });
        const btn = form.querySelector('button[type="submit"]'); btn.disabled = true; btn.textContent = "Sending…";
        try {
          if (SHEET_URL) await fetch(SHEET_URL, { method: "POST", mode: "no-cors", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(row) });
          done.hidden = false; btn.textContent = "Reply sent";
          done.textContent = `Thank you, ${name.split(" ")[0]}! We can’t wait to see you.`;
        } catch (x) {
          btn.disabled = false; btn.textContent = "Send";
          err.textContent = "That didn’t go through. Please check your connection and try again."; err.hidden = false;
        }
      });
    }
  }

  /* ---------- Event scenes: --q for depth and the arrival zoom, and the opening's flapping birds in the day skies ---------- */
  {
    const evs = [...document.querySelectorAll(".evx, .card-pg")];
    const birds = document.querySelector(".hero .birds");
    if (birds) document.querySelectorAll("[data-birds]").forEach((slot) => slot.appendChild(birds.cloneNode(true)));
    let busy = false;
    const draw = () => {
      busy = false;
      const vh = innerHeight;
      for (const el of evs) {
        const r = el.getBoundingClientRect();
        if (r.bottom < -vh * .2 || r.top > vh * 1.2) continue;
        const q = Math.max(-.5, Math.min(.5, (r.top + r.height / 2 - vh / 2) / -(vh + r.height) ));
        // set straight on the two things that use it (the scene's zoom and the words' fade), not on the whole section,
        // so the browser restyles two elements per frame instead of every piece of the scene
        const art = el._art || (el._art = el.querySelector(".evx__art")), txt = el._txt || (el._txt = el.querySelector(".evx__text"));
        if (art) art.style.setProperty("--q", q.toFixed(3));
        if (txt) txt.style.setProperty("--v", Math.max(0, Math.min(1, 1 - (Math.abs(q) - .1) * 4.5)).toFixed(3));
      }
    };
    // No per-frame zoom or fade on scroll any more, so scrolling is left entirely to the phone's compositor
    // (that is what lets it run at 90/120 Hz). The words still appear as each screen comes in, via the reveal classes.
    void draw;
  }

  /* Browsers only allow sound after a tap, so the music starts with the guest's first tap anywhere */

  /* ---------- From the garden to the invitation: the banana leaves close in over the scene and become the arch's backdrop ----------
     Scroll-driven. p runs 0 (on the scene) to 1 (arch in view). The leaves come in from the edges, the back ones first and the
     nearest last so they overlap, until they cover the screen at p ≈ .6, with the garden fading out behind them.
     The closing leaves (#gather) sit above the garden. Once they cover the screen, an identical copy inside the invitation's grove
     takes over, so the arch frame can sit on top of them; that copy then scrolls up with the arch as you move on. */
  (() => {
    const hero = document.getElementById("hero"), inv = document.querySelector(".inv--arch"), gather = document.getElementById("gather");
    const grove = inv && inv.closest(".grove");
    if (!hero || !inv) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let back = null;
    if (gather && grove && !still) { back = gather.cloneNode(true); back.id = "gatherBack"; back.className = "gather gather--back"; grove.prepend(back); }
    const parse = (el) => ({ el, r: parseFloat(el.style.getPropertyValue("--r")), sx: parseFloat(el.style.getPropertyValue("--sx")),
      sy: parseFloat(el.style.getPropertyValue("--sy")), o: parseFloat(el.style.getPropertyValue("--o")) || 0 });
    const leaves = gather ? [...gather.querySelectorAll(".gl")].map(parse) : [];
    if (back) back.querySelectorAll(".gl").forEach((el) => { el.style.transform = `rotate(${el.style.getPropertyValue("--r")})`; });
    const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
    // Flat now: the banana leaves are a still backdrop for the invitation, laid out exactly as they used to settle,
    // and the page simply scrolls from the garden to the invitation. No closing animation, no pinning, no fading.
    if (back) { back.style.visibility = "visible"; back.style.transform = "none"; }
    hero.style.setProperty("--fade-out", "1"); inv.style.setProperty("--fade-in", "1");

    // Opening: the same banana leaves that used to close over the garden start closed over it, and open outwards,
    // the reverse of that animation: the nearest leaves lift away first, the back ones last, revealing the garden and the names.
    const place = (p) => {
      for (const l of leaves) {
        const start = .02 + (4 - l.o) * .03, k = 1 - ss(start, start + .3, p);   // k: 1 = off at the edge, 0 = in place
        l.el.style.transform = `translate3d(${(l.sx * 105 * k).toFixed(2)}vmax, ${(l.sy * 60 * k).toFixed(2)}vmax, 0) rotate(${(l.r + l.sx * 26 * k).toFixed(2)}deg) scale(${(1 + .3 * k).toFixed(3)})`;
      }
    };
    const finish = () => { if (gather) gather.style.display = "none"; hero.classList.remove("is-opening"); };
    if (!gather || !leaves.length || still) { finish(); return; }
    gather.style.display = ""; gather.style.visibility = "visible"; place(1);   // closed: every leaf in place
    const go = () => {
      if (go.done) return; go.done = true;
      // Run by the browser's own animation engine (CSS transitions), not frame-by-frame script, so the leaves glide
      // smoothly even while the phone is still busy drawing the garden behind them. Each leaf drifts off its own edge
      // over 3.2 s with a soft ease; the nearest set off first and the back ones up to 0.9 s later.
      const DUR = 3.2, SPREAD = .9;
      gather.getBoundingClientRect();   // make sure the closed positions are painted before the move starts
      for (const l of leaves) {
        const delay = (4 - Math.min(4, l.o)) / 4 * SPREAD;
        l.el.style.transition = `transform ${DUR}s cubic-bezier(.45,0,.35,1) ${delay.toFixed(2)}s`;
        l.el.style.transform = `translate3d(${(l.sx * 80).toFixed(2)}vmax, ${(l.sy * 46).toFixed(2)}vmax, 0) rotate(${(l.r + l.sx * 20).toFixed(2)}deg) scale(1.22)`;
      }
      setTimeout(() => hero.classList.remove("is-opening"), (DUR * .55 + SPREAD * .5) * 1000);   // names as the middle clears
      setTimeout(finish, (DUR + SPREAD) * 1000 + 100);
    };
    const imgs = [...document.querySelectorAll("#hero img, #gather img")].filter((i) => !i.complete);
    Promise.all(imgs.map((i) => new Promise((r) => { i.addEventListener("load", r, { once: true }); i.addEventListener("error", r, { once: true }); })))
      .then(() => setTimeout(go, 80));
    setTimeout(go, 1500);   // never wait longer than this on a slow connection
  })();

  /* ---------- The arch's Pichwai border: one vine repeat every 24 units along the arch's edge, facing inward ---------- */
  (() => {
    const path = document.getElementById("iaShape"), vine = document.getElementById("iaVine");
    if (!path || !vine || !path.getTotalLength) return;
    const NS = "http://www.w3.org/2000/svg", L = path.getTotalLength(), n = Math.round(L / 24), step = L / n, inset = 9.5;
    const at = (s) => path.getPointAtLength(((s % L) + L) % L);
    const dir = (s) => { const a = at(s - .6), b = at(s + .6); return Math.atan2(b.y - a.y, b.x - a.x); };
    // which side is inside: test a point just off the edge against the shape (by the shoelace sign of the outline)
    let area = 0; for (let k = 0; k < 120; k++) { const p = at(k * L / 120), q = at((k + 1) * L / 120); area += p.x * q.y - q.x * p.y; }
    const side = area > 0 ? 1 : -1;
    for (let i = 0; i < n; i++) {
      const s = i * step + step / 2, a0 = dir(s - 9), a1 = dir(s + 9);
      let turn = Math.abs(a1 - a0); if (turn > Math.PI) turn = 2 * Math.PI - turn;
      if (turn > 0.75) continue;                                     // leave the sharp points and steps of the arch bare
      const p = at(s), a = dir(s), nx = -Math.sin(a) * side, ny = Math.cos(a) * side;
      const u = document.createElementNS(NS, "use");
      u.setAttribute("href", "#iaUnit");
      u.setAttribute("transform", `translate(${(p.x + nx * inset).toFixed(2)} ${(p.y + ny * inset).toFixed(2)}) rotate(${(a * 180 / Math.PI).toFixed(1)}) scale(1 ${side})`);
      u.style.setProperty("--i", i);
      vine.appendChild(u);
    }
  })();
})();

/* Exact stamp perforations: half-holes evenly spaced along every edge, sized to the card's real width and height */
(() => {
  const R = 6, PITCH = 18;
  const hole = (x, y) => `M${(x - R).toFixed(2)} ${y.toFixed(2)}a${R} ${R} 0 1 0 ${2 * R} 0a${R} ${R} 0 1 0 ${-2 * R} 0`;
  const perf = (box, target) => {
    const w = box.offsetWidth, h = box.offsetHeight; if (!w || !h) return;
    const nx = Math.max(3, Math.round(w / PITCH)), ny = Math.max(3, Math.round(h / PITCH)), sx = w / nx, sy = h / ny;
    let d = `M0 0H${w}V${h}H0Z`;
    for (let i = 0; i < nx; i++) { const x = (i + .5) * sx; d += hole(x, 0) + hole(x, h); }
    for (let j = 0; j < ny; j++) { const y = (j + .5) * sy; d += hole(0, y) + hole(w, y); }
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><path fill-rule="evenodd" d="${d}"/></svg>`;
    target.style.setProperty('--perf', `url("data:image/svg+xml,${encodeURIComponent(svg)}")`);
  };
  const pairs = [...document.querySelectorAll('.ia')].map(b => [b, b.querySelector('.ia__paper')]).filter(p => p[1])
    .concat([...document.querySelectorAll('.pcard')].map(b => [b, b]));
  const ro = new ResizeObserver(es => es.forEach(e => { const p = pairs.find(q => q[0] === e.target); if (p) perf(p[0], p[1]); }));
  pairs.forEach(([b, t]) => { perf(b, t); ro.observe(b); });
})();

/* Mars walks across the footer through the meadow: in from one side, sometimes a pause to look around, out the other,
   then a different wait each time. While he walks, the meadow band and the tall foreground grass slide the other way
   at different speeds, like a camera following him, which gives the field its depth. */
(() => {
  const wrap = document.querySelector('.fwalk'), cat = wrap && wrap.querySelector('.fwalk__cat');
  if (!cat) return;
  const mid = wrap.querySelector('.fwalk__mid'), front = wrap.querySelector('.fwalk__front');
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { cat.style.transform = 'translateX(40%)'; return; }
  const wait = ms => new Promise(r => setTimeout(r, ms)), rnd = (a, b) => a + Math.random() * (b - a);
  const SPEED = 46, KM = .25, KF = .9; // cat px/s on screen; meadow and foreground drift as a share of that
  let dir = 1, pm = 0, pf = 0;
  const leg = (x0, x1) => {
    const ms = Math.abs(x1 - x0) / SPEED * 1000, d = x1 - x0;
    const m0 = pm, f0 = pf; pm -= d * KM; pf -= d * KF;
    mid.animate([{ backgroundPositionX: m0 + 'px' }, { backgroundPositionX: pm + 'px' }], { duration: ms, easing: 'linear', fill: 'forwards' });
    front.animate([{ backgroundPositionX: f0 + 'px' }, { backgroundPositionX: pf + 'px' }], { duration: ms, easing: 'linear', fill: 'forwards' });
    return cat.animate([{ transform: `translateX(${x0}px)` }, { transform: `translateX(${x1}px)` }], { duration: ms, easing: 'linear', fill: 'forwards' }).finished;
  };
  async function walk() {
    const W = wrap.clientWidth, cw = cat.offsetWidth, from = dir > 0 ? -cw - 10 : W + 10, to = dir > 0 ? W + 10 : -cw - 10;
    cat.classList.toggle('is-left', dir < 0);
    cat.classList.add('is-walking');
    if (Math.random() < .5) {
      const at = (W - cw) * rnd(.3, .6), m = dir > 0 ? at : W - cw - at;
      await leg(from, m);
      cat.classList.remove('is-walking'); cat.classList.add('is-looking');
      await wait(rnd(1800, 3200)); cat.classList.remove('is-looking'); cat.classList.add('is-walking');
      await leg(m, to);
    } else await leg(from, to);
    cat.classList.remove('is-walking');
    dir = Math.random() < .7 ? -dir : dir;
    setTimeout(walk, rnd(2500, 8000));
  }
  const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); setTimeout(walk, 600); } });
  io.observe(wrap);
})();

/* ---------- Performance: animations in screens that are off screen are paused, so the phone only works on what is visible ---------- */
(() => {
  const secs = document.querySelectorAll(".hero, .grove, .evx, .card-pg, .close");
  if (!("IntersectionObserver" in window)) return;
  const io = new IntersectionObserver((es) => es.forEach((e) => e.target.classList.toggle("is-off", !e.isIntersecting)), { rootMargin: "25% 0px" });
  secs.forEach((s) => io.observe(s));
})();

/* ---------- Memory: screens far from view hand their pictures back ----------
   Phones (iPhones especially) close a page that holds too many large pictures in memory at once, which showed up as
   "Can't open this page" after a few minutes of scrolling. Each screen's pictures are now only kept while that screen
   is within about a screen and a half of view; further away they are swapped for an empty placeholder, and put back
   before the screen comes into sight. */
(() => {
  if (!("IntersectionObserver" in window)) return;
  // Only iPhones and iPads need this (they close pages that hold too many pictures). Android phones have room to keep
  // every picture ready, and re-loading pictures on the way back up is what made scrolling back hitch there.
  const ua = navigator.userAgent, ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  if (!ios) return;
  const BLANK = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";
  const secs = document.querySelectorAll(".hero, .evx, .card-pg, .close");
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    const imgs = e.target.querySelectorAll("img");
    if (e.isIntersecting) {
      // decode off the main thread first, then swap in, so a screen coming back doesn't stall the scroll
      imgs.forEach((im) => { const src = im.dataset.keep; if (!src) return; delete im.dataset.keep;
        const pre = new Image(); pre.decoding = "async"; pre.src = src;
        (pre.decode ? pre.decode() : Promise.resolve()).catch(() => {}).then(() => { im.src = src; }); });
    } else {
      imgs.forEach((im) => { const src = im.getAttribute("src"); if (src && !src.startsWith("data:")) { im.dataset.keep = src; im.src = BLANK; } });
    }
  }), { rootMargin: "220% 0px" });
  secs.forEach((s) => io.observe(s));
})();


/* soft seam at the top of each event screen, in the colour of the screen above (replaces a costly mask) */
document.querySelectorAll(".evx").forEach((sec) => {
  const i = document.createElement("i"); i.className = "evx__seam"; i.setAttribute("aria-hidden", "true"); sec.appendChild(i);
  const j = document.createElement("i"); j.className = "evx__seamb"; j.setAttribute("aria-hidden", "true"); sec.appendChild(j);   // and a fade at the bottom into the next screen's colour
});

/* Trees and plants drawn against the screen's left or right edge end at that edge, so swaying them inward showed
   their cut side. They now sway only outward and back, so the cut edge always stays off screen. */
document.querySelectorAll(".el--leaf").forEach((el) => {
  const l = parseFloat(el.style.left), w = parseFloat(el.style.width), h = parseFloat(el.style.height);
  if (h < 40) return;
  if (l <= .5) el.classList.add("el--edgeL"); else if (l + w >= 99.5) el.classList.add("el--edgeR");
});

/* ---------- Android and desktop: once the page has settled, quietly load and decode every picture in the background,
   one at a time, so no screen has to prepare its pictures while you are scrolling into it ---------- */
(() => {
  const ua = navigator.userAgent, ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  if (ios) return;
  const idle = window.requestIdleCallback || ((f) => setTimeout(f, 60));
  const warm = () => {
    const imgs = [...document.querySelectorAll('img[loading="lazy"]')];
    const next = () => {
      const im = imgs.shift(); if (!im) return;
      im.loading = "eager";
      const go = () => (im.decode ? im.decode().catch(() => {}) : Promise.resolve()).then(() => idle(next));
      im.complete ? go() : im.addEventListener("load", go, { once: true }) || im.addEventListener("error", () => idle(next), { once: true });
    };
    idle(next);
  };
  if (document.readyState === "complete") setTimeout(warm, 2500); else addEventListener("load", () => setTimeout(warm, 2500), { once: true });
})();

/* ---------- Diagnostics: add ?fps to the address to see the frame rate while scrolling (for testing on phones) ---------- */
(() => {
  if (!/[?&]fps\b/.test(location.search)) return;
  const box = document.createElement("div");
  box.style.cssText = "position:fixed;left:8px;bottom:8px;z-index:99999;font:600 13px/1.35 system-ui,sans-serif;color:#fff;background:rgba(0,0,0,.72);padding:6px 9px;border-radius:8px;pointer-events:none;white-space:pre";
  document.body.appendChild(box);
  let frames = 0, last = performance.now(), worst = 0, prev = last, low = Infinity, hz = 0;
  const secs = [...document.querySelectorAll("section[id], .hero")];
  const where = () => { const y = innerHeight / 2; const s = secs.find((e) => { const r = e.getBoundingClientRect(); return r.top <= y && r.bottom >= y; }); return s ? (s.id || "hero") : "-"; };
  const tick = (t) => {
    frames++; worst = Math.max(worst, t - prev); prev = t;
    if (t - last >= 500) {
      const fps = Math.round(frames * 1000 / (t - last)); hz = Math.max(hz, fps); low = Math.min(low, fps);
      box.textContent = `${fps} fps  (screen max seen ${hz})\nlowest ${low} · worst frame ${Math.round(worst)} ms\nscreen: ${where()}`;
      frames = 0; last = t; worst = 0;
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
})();

/* RSVP: the station dropdown appears only when the guest chooses Train, and a box to type the station appears for "Other".
   The station is saved with the travel mode (for example "Train · Yelahanka (YNK)"), and the arrival date and time are saved
   together in the arrival_time column, so the sheet needs no new column. Time lists are half-hourly, written out here. */
(() => {
  const form = document.getElementById("rsvpForm"), box = document.getElementById("rsvpStation"), other = document.getElementById("rsvpStationOther");
  if (!form || !box) return;
  const fmt = (m) => { const h = Math.floor(m / 60), mm = m % 60, h12 = ((h + 11) % 12) + 1; return `${h12}:${mm ? "30" : "00"} ${h < 12 ? "AM" : "PM"}`; };
  /* Time boxes: hour, minutes and AM/PM in one small field. Guests type the numbers, or scroll / swipe up and down on a part
     to change it (minutes move in 5s), and tap AM/PM to switch. It starts from a faint 4:00 PM hint, so nothing is saved
     until the guest touches it; the chosen time goes into the hidden input as 24-hour "HH:MM". */
  form.querySelectorAll(".tbox").forEach((tb) => {
    const h = tb.querySelector(".tbox__h"), m = tb.querySelector(".tbox__m"), ap = tb.querySelector(".tbox__ap"), out = tb.querySelector('input[type="hidden"]');
    const st = { h: 4, m: 0, pm: true, set: false };
    const draw = () => {
      tb.classList.toggle("is-set", st.set);
      if (st.set) { h.value = String(st.h); m.value = String(st.m).padStart(2, "0"); }
      ap.textContent = st.pm ? "PM" : "AM";
      out.value = st.set ? `${String((st.h % 12) + (st.pm ? 12 : 0)).padStart(2, "0")}:${String(st.m).padStart(2, "0")}` : "";
    };
    const touch = () => { st.set = true; };
    const bump = (part, d) => {
      touch();
      if (part === "h") st.h = ((st.h - 1 + d + 120) % 12) + 1;
      else if (part === "m") st.m = (Math.round(st.m / 5) * 5 + d * 5 + 600) % 60;
      else st.pm = !st.pm;
      draw();
    };
    [[h, "h"], [m, "m"], [ap, "ap"]].forEach(([el, part]) => {
      el.addEventListener("wheel", (e) => { e.preventDefault(); bump(part, e.deltaY < 0 ? 1 : -1); }, { passive: false });
      let y0 = null, moved = false;
      el.addEventListener("touchstart", (e) => { y0 = e.touches[0].clientY; moved = false; }, { passive: true });
      el.addEventListener("touchmove", (e) => {
        if (y0 === null) return; const dy = e.touches[0].clientY - y0;
        if (Math.abs(dy) >= 16) { e.preventDefault(); bump(part, dy < 0 ? 1 : -1); y0 = e.touches[0].clientY; moved = true; }
      }, { passive: false });
      el.addEventListener("touchend", (e) => { if (moved) e.preventDefault(); y0 = null; });
      el.addEventListener("keydown", (e) => { if (e.key === "ArrowUp" || e.key === "ArrowDown") { e.preventDefault(); bump(part, e.key === "ArrowUp" ? 1 : -1); } });
    });
    ap.addEventListener("click", () => { if (!st.set) { touch(); draw(); return; } bump("ap", 1); });
    h.addEventListener("input", () => {
      h.value = h.value.replace(/\D/g, "").slice(0, 2); if (!h.value) return;
      let n = Number(h.value); if (n > 12) { n = Number(h.value.slice(-1)) || 12; }
      if (n === 0) return; st.h = n; touch(); out.value = ""; draw();
      if (h.value.length === 2 || n > 1) m.focus();
    });
    m.addEventListener("input", () => {
      m.value = m.value.replace(/\D/g, "").slice(0, 2); if (!m.value) return;
      const n = Math.min(59, Number(m.value)); st.m = n; touch();
      tb.classList.add("is-set"); h.value = String(st.h); ap.textContent = st.pm ? "PM" : "AM";
      out.value = `${String((st.h % 12) + (st.pm ? 12 : 0)).padStart(2, "0")}:${String(n).padStart(2, "0")}`;
    });
    m.addEventListener("blur", () => { if (st.set) draw(); });
    [h, m].forEach((el) => el.addEventListener("focus", () => el.select()));
    form.addEventListener("reset", () => setTimeout(() => { st.h = 4; st.m = 0; st.pm = true; st.set = false; h.value = m.value = ""; draw(); }));
    draw();
  });
  const sel = box.querySelector("select");
  const sync = () => { const m = form.querySelector('input[name="mode"]:checked'); const train = !!m && m.value === "Train"; box.hidden = !train;
    if (!train) sel.value = ""; other.hidden = !(train && sel.value === "Other"); };
  const tint = () => form.querySelectorAll("select").forEach((s) => s.classList.toggle("is-empty", !s.value));
  form.addEventListener("change", (e) => { if (e.target.name === "mode" || e.target.name === "station") sync(); tint(); });
  form.addEventListener("reset", () => setTimeout(() => { sync(); tint(); }));
  tint();
})();
