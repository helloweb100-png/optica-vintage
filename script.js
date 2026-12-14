/* ==========================================================================
   Óptica Vintage · script.js (vanilla, sin librerías)
   ========================================================================== */

/* Número de WhatsApp del negocio (única constante). Si queda vacía, los botones de WhatsApp se ocultan. */
const WHATSAPP_NUMBER = "528119287586";

(function () {
  "use strict";

  const root = document.documentElement;
  const $ = (s, c) => (c || document).querySelector(s);
  const $$ = (s, c) => Array.from((c || document).querySelectorAll(s));
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const easeIO = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(hover:hover) and (pointer:fine)").matches;
  const vh = () => window.innerHeight;
  const vw = () => window.innerWidth;

  /* ---------- WhatsApp ---------- */
  const waUrl = (msg) => "https://wa.me/" + WHATSAPP_NUMBER + "?text=" + encodeURIComponent(msg);
  if (!WHATSAPP_NUMBER) {
    root.classList.add("no-wa");
    const fb = $("#formBtn");
    if (fb) fb.hidden = true;
  } else {
    $$("[data-wa]").forEach((a) => {
      a.href = waUrl(a.getAttribute("data-msg") || "Hola, quiero agendar una cita en Óptica Vintage.");
      a.target = "_blank";
      a.rel = "noopener";
    });
  }

  /* ---------- Cargador "Calibrando tu vista" ---------- */
  const loader = $("#loader");
  const countEl = $("#loaderCount");
  const steps = ["20/200", "20/100", "20/70", "20/50", "20/40", "20/30", "20/20"];
  let si = 0;
  const siv = setInterval(() => {
    si++;
    if (si < steps.length) { if (countEl) countEl.textContent = steps[si]; } else clearInterval(siv);
  }, 210);
  setTimeout(() => { if (loader) loader.classList.add("closing"); }, 1600);
  setTimeout(() => { root.classList.add("ready"); }, 1750);
  setTimeout(() => {
    if (loader) loader.remove();
    root.classList.remove("is-loading");
    root.classList.add("ready");
  }, 2300);

  /* ---------- Revelados (IntersectionObserver + respaldo por geometría) ---------- */
  const revealSel = "[data-reveal], #giant";
  function show(el) {
    if (el.classList.contains("is-in")) return;
    el.classList.add("is-in");
    $$("[data-count]", el).forEach(countUp);
  }
  function countUp(b) {
    if (b.dataset.done) return;
    b.dataset.done = "1";
    const target = parseInt(b.getAttribute("data-count"), 10);
    if (reduced) { b.textContent = target.toLocaleString("en-US"); return; }
    const t0 = performance.now();
    const dur = 1400;
    (function step(now) {
      const k = clamp((now - t0) / dur, 0, 1);
      b.textContent = Math.round(target * (1 - Math.pow(1 - k, 3))).toLocaleString("en-US");
      if (k < 1) requestAnimationFrame(step); else b.textContent = target.toLocaleString("en-US");
    })(t0);
  }
  function revealInView() {
    const h = vh();
    $$(revealSel).forEach((el) => {
      if (el.classList.contains("is-in")) return;
      const r = el.getBoundingClientRect();
      if (r.top < h * 0.95 && r.bottom > 0) show(el);
    });
  }
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) { show(e.target); io.unobserve(e.target); } });
    }, { threshold: 0.12, rootMargin: "0px 0px -8% 0px" });
    $$(revealSel).forEach((el) => io.observe(el));
  }
  setTimeout(revealInView, 2000);
  setTimeout(revealInView, 5000);
  setTimeout(() => $$(revealSel).forEach(show), 9000); // red de seguridad final: nada se queda oculto

  /* ---------- Manifiesto: partir palabras ---------- */
  const manText = $("#manText");
  let words = [];
  if (manText && !reduced) {
    (function split(node) {
      Array.from(node.childNodes).forEach((n) => {
        if (n.nodeType === 3) {
          const parts = n.textContent.split(/(\s+)/);
          const frag = document.createDocumentFragment();
          parts.forEach((p) => {
            if (!p) return;
            if (/^\s+$/.test(p)) frag.appendChild(document.createTextNode(" "));
            else { const s = document.createElement("span"); s.className = "w"; s.textContent = p; frag.appendChild(s); words.push(s); }
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1 && !n.classList.contains("ul")) {
          split(n);
        }
      });
    })(manText);
  }

  /* ---------- Scrub: progreso de secciones fijadas ---------- */
  const scrubs = $$("[data-scrub]");
  const track = $("#track");
  const colSec = $("#coleccion");
  const rulerN = $("#rulerN");
  const steps5 = $$(".step");
  const dialNum = $("#dialNum");
  let lastScrollY = window.scrollY, vel = 0, skew = 0;
  if (!reduced) root.classList.add("scrub-on");

  function sizeH() {
    if (!colSec || !track || reduced) return;
    const maxX = Math.max(0, track.scrollWidth - vw());
    colSec.style.height = maxX + vh() + "px";
    colSec._maxX = maxX;
  }

  function updateScrub() {
    if (reduced) return;
    const h = vh();
    scrubs.forEach((sec) => {
      const r = sec.getBoundingClientRect();
      if (r.bottom < -h * 0.5 || r.top > h * 1.5) return;
      const total = r.height - h;
      const p = total > 0 ? clamp(-r.top / total, 0, 1) : clamp((h - r.top) / (r.height + h), 0, 1);
      sec.style.setProperty("--p", p.toFixed(4));
      sec.style.setProperty("--e", easeIO(p).toFixed(4));
      if (sec.id === "manifiesto") {
        const pp = clamp(p / 0.9, 0, 1);
        const n = words.length || 1;
        words.forEach((w, i) => {
          const start = (i / n) * (1 - 0.15);
          w.style.setProperty("--k", clamp((pp - start) / 0.15, 0, 1).toFixed(3));
        });
        const cta = $("#manCta");
        if (cta) cta.classList.toggle("on", p > 0.9);
      } else if (sec.id === "lema") {
        sec.classList.toggle("is-full", p > 0.9);
      } else if (sec.id === "coleccion" && track) {
        const maxX = sec._maxX || 0;
        track.style.setProperty("--tx", (-p * maxX).toFixed(1) + "px");
        track.style.setProperty("--sk", skew.toFixed(2) + "deg");
        if (rulerN) rulerN.textContent = "0" + (Math.min(4, Math.floor(p * 5)) + 1) + "/05";
      } else if (sec.id === "proceso") {
        let best = 0, bd = 1e9;
        steps5.forEach((s, i) => {
          const sr = s.getBoundingClientRect();
          const d = Math.abs(sr.top + sr.height / 2 - h * 0.55);
          if (d < bd) { bd = d; best = i; }
        });
        steps5.forEach((s, i) => s.classList.toggle("is-active", i === best));
        if (dialNum) dialNum.textContent = "0" + (best + 1);
      }
    });
  }

  /* ---------- Scroll general (rAF) ---------- */
  const header = $("#header");
  const progress = $("#progress");
  const mq = $("#marquee");
  let mqAnim = null, mqRate = 1, mqDir = 1;
  let ticking = false;

  function onScroll() {
    const y = window.scrollY;
    const dy = y - lastScrollY;
    lastScrollY = y;
    vel = lerp(vel, dy, 0.3);
    skew = clamp(vel * 0.12, -2, 2);
    if (dy !== 0) mqDir = dy > 0 ? 1 : -1;
    if (header) header.classList.toggle("is-compact", y > 40);
    const max = document.documentElement.scrollHeight - vh();
    if (progress) progress.style.transform = "scaleX(" + (max > 0 ? clamp(y / max, 0, 1) : 0).toFixed(4) + ")";
    updateScrub();
    revealInView();
    spy();
  }
  function req() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => { ticking = false; onScroll(); });
  }
  window.addEventListener("scroll", req, { passive: true });
  window.addEventListener("resize", () => { sizeH(); req(); if (typeof sizeLens === "function") sizeLens(); }, { passive: true });
  window.addEventListener("load", () => { sizeH(); req(); });
  sizeH();
  setTimeout(() => { sizeH(); req(); }, 1200);
  /* onScroll inicial: se ejecuta al final del script, cuando todas las constantes ya existen */
  setTimeout(() => { sizeLens(); onScroll(); }, 0);

  /* Marquesina: velocidad y sentido según el scroll */
  function mqLoop() {
    if (!mqAnim && mq && mq.getAnimations) mqAnim = mq.getAnimations()[0] || null;
    if (mqAnim) {
      const target = mqDir * (1 + Math.min(Math.abs(vel) * 0.35, 8));
      mqRate = lerp(mqRate, target, 0.06);
      mqAnim.playbackRate = mqRate || 0.01;
      vel *= 0.92;
    }
    requestAnimationFrame(mqLoop);
  }
  if (!reduced) requestAnimationFrame(mqLoop);

  /* ---------- Menú y navegación ---------- */
  const burger = $("#burger");
  const menu = $("#menu");
  function setMenu(open) {
    if (!burger || !menu) return;
    burger.setAttribute("aria-expanded", open ? "true" : "false");
    burger.setAttribute("aria-label", open ? "Cerrar menú" : "Abrir menú");
    menu.classList.toggle("is-open", open);
    menu.setAttribute("aria-hidden", open ? "false" : "true");
    root.style.overflow = open ? "hidden" : "";
  }
  if (burger) {
    burger.addEventListener("click", () => setMenu(burger.getAttribute("aria-expanded") !== "true"));
    $$("a", menu).forEach((a) => a.addEventListener("click", () => setMenu(false)));
    window.addEventListener("keydown", (e) => { if (e.key === "Escape") setMenu(false); });
  }

  const nav = $(".nav");
  const ind = $("#navInd");
  const navLinks = nav ? $$("a", nav) : [];
  const spyIds = ["coleccion", "clip-on", "proceso", "ofertas", "cita"];
  let activeLink = null;
  function moveInd(a) {
    if (!ind || !a) { if (ind) ind.style.opacity = 0; return; }
    ind.style.opacity = 1;
    ind.style.width = a.offsetWidth - 28 + "px";
    ind.style.transform = "translateX(" + (a.offsetLeft + 14) + "px)";
  }
  function spy() {
    if (!navLinks.length) return;
    const h = vh();
    let found = null;
    spyIds.forEach((id, i) => {
      const s = document.getElementById(id);
      if (!s) return;
      const r = s.getBoundingClientRect();
      if (r.top <= h * 0.4 && r.bottom > h * 0.4) found = navLinks[i];
    });
    if (found !== activeLink) { activeLink = found; moveInd(found); }
  }
  navLinks.forEach((a) => {
    a.addEventListener("mouseenter", () => moveInd(a));
    a.addEventListener("focus", () => moveInd(a));
  });
  if (nav) nav.addEventListener("mouseleave", () => moveInd(activeLink));

  /* ---------- Botones: el círculo coral crece desde el cursor ---------- */
  $$(".btn").forEach((b) => {
    const set = (e) => {
      const r = b.getBoundingClientRect();
      b.style.setProperty("--mx", e.clientX - r.left + "px");
      b.style.setProperty("--my", e.clientY - r.top + "px");
    };
    b.addEventListener("pointerenter", set);
    b.addEventListener("pointerleave", set);
  });

  /* ---------- Hero: palabra que cambia (focus pull) ---------- */
  const swap = $("#swap");
  if (swap && !reduced) {
    const sp = $$("span", swap);
    let cur = 0;
    setInterval(() => {
      sp[cur].classList.remove("on");
      sp[cur].setAttribute("aria-hidden", "true");
      cur = (cur + 1) % sp.length;
      sp[cur].classList.add("on");
    }, 3200);
  }

  /* ---------- Hero: lente de enfoque ---------- */
  const stageEl = $("#heroStage");
  const arc = $("#arc");
  let sw = 300, sh = 300, lensX = 0.5, lensY = 0.45, tX = 0.5, tY = 0.45, lastMove = -1e9, heroVisible = true;
  function sizeLens() {
    if (!arc) return;
    const r = arc.getBoundingClientRect();
    sw = r.width || 300; sh = r.height || 300;
  }
  function writeLens() {
    if (!stageEl) return;
    const lr = sw * 0.3;
    stageEl.style.setProperty("--lx", (lensX * sw).toFixed(1) + "px");
    stageEl.style.setProperty("--ly", (lensY * sh).toFixed(1) + "px");
    stageEl.style.setProperty("--lr", lr.toFixed(1) + "px");
    stageEl.style.setProperty("--lm", (lr / 1.14).toFixed(1) + "px");
  }
  sizeLens();
  writeLens();
  if (arc) {
    const heroEl = $("#inicio");
    if ("IntersectionObserver" in window && heroEl) {
      new IntersectionObserver((en) => { heroVisible = en[0].isIntersecting; }).observe(heroEl);
    }
    arc.addEventListener("pointermove", (e) => {
      const r = arc.getBoundingClientRect();
      tX = clamp((e.clientX - r.left) / r.width, 0.05, 0.95);
      tY = clamp((e.clientY - r.top) / r.height, 0.05, 0.95);
      lastMove = performance.now();
    });
    if (!reduced) {
      (function lensLoop(now) {
        if (heroVisible) {
          const idle = now - lastMove > 2500;
          const ox = 0.5 + 0.28 * Math.sin(now * 0.00045);
          const oy = 0.45 + 0.24 * Math.sin(now * 0.00063 + 1);
          const gx = idle ? ox : tX, gy = idle ? oy : tY;
          const k = idle ? 0.05 : 0.12;
          lensX = lerp(lensX, gx, k);
          lensY = lerp(lensY, gy, k);
          writeLens();
        }
        requestAnimationFrame(lensLoop);
      })(performance.now());
    }
  }

  /* Paralaje suave de siluetas con el puntero */
  const sils = $$(".sil");
  if (finePointer && !reduced && sils.length) {
    window.addEventListener("pointermove", (e) => {
      const nx = e.clientX / vw() - 0.5, ny = e.clientY / vh() - 0.5;
      sils.forEach((s, i) => { const d = (i + 1) * 14; s.style.translate = (nx * d).toFixed(1) + "px " + (ny * d).toFixed(1) + "px"; });
    }, { passive: true });
  }

  /* ---------- Clip-on: tintes y 3D ---------- */
  const clip = $("#clip-on");
  const tints = $$(".tint");
  let tintIdx = 0, tintAuto = true;
  function setTint(i) {
    tintIdx = i;
    tints.forEach((t, j) => { t.classList.toggle("is-on", j === i); t.setAttribute("aria-pressed", j === i ? "true" : "false"); });
    if (clip) clip.style.setProperty("--tint", tints[i].getAttribute("data-tint"));
  }
  tints.forEach((t, i) => t.addEventListener("click", () => { tintAuto = false; setTint(i); }));
  if (!reduced && tints.length) setInterval(() => { if (tintAuto) setTint((tintIdx + 1) % tints.length); }, 3000);

  if (finePointer && !reduced) {
    $$("[data-tilt]").forEach((fig) => {
      const inner = $(".tilt-in", fig);
      fig.addEventListener("pointermove", (e) => {
        const r = fig.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width - 0.5;
        const py = (e.clientY - r.top) / r.height - 0.5;
        inner.style.setProperty("--rx", (-py * 20).toFixed(2) + "deg");
        inner.style.setProperty("--ry", (px * 20).toFixed(2) + "deg");
        inner.style.setProperty("--gx", ((px + 0.5) * 100).toFixed(0) + "%");
        inner.style.setProperty("--gy", ((py + 0.5) * 100).toFixed(0) + "%");
      });
      fig.addEventListener("pointerleave", () => {
        inner.style.setProperty("--rx", "0deg");
        inner.style.setProperty("--ry", "0deg");
      });
    });
  }

  /* ---------- Comparador de la carta Snellen ---------- */
  const sn = $("#snellen");
  const snSharp = $("#snSharp");
  const snBlur = $("#snBlur");
  const range = $("#snRange");
  if (sn && snSharp && snBlur && range) {
    snBlur.innerHTML = snSharp.innerHTML;
    let userAt = -1e9;
    const setSplit = (v) => sn.style.setProperty("--split", v.toFixed(2) + "%");
    range.addEventListener("input", () => { userAt = performance.now(); setSplit(parseFloat(range.value)); });
    range.addEventListener("pointerdown", () => { userAt = performance.now(); });
    if (!reduced) {
      let vis = true;
      if ("IntersectionObserver" in window) new IntersectionObserver((en) => { vis = en[0].isIntersecting; }).observe(sn);
      (function osc(now) {
        if (vis && now - userAt > 4000) {
          const v = 50 + 25 * Math.sin(now * 0.0007);
          range.value = v.toFixed(1);
          setSplit(v);
        }
        requestAnimationFrame(osc);
      })(performance.now());
    } else {
      setSplit(50);
    }
  }

  /* ---------- Acordeón ---------- */
  $$("#acc .acc-item").forEach((item) => {
    const btn = $("button", item);
    btn.addEventListener("click", () => {
      const open = btn.getAttribute("aria-expanded") === "true";
      $$("#acc .acc-item").forEach((o) => { o.classList.remove("is-open"); $("button", o).setAttribute("aria-expanded", "false"); });
      if (!open) { item.classList.add("is-open"); btn.setAttribute("aria-expanded", "true"); }
    });
  });

  /* ---------- Cuenta regresiva de la oferta ---------- */
  const END = Date.parse("2026-12-31T23:59:59-06:00");
  const cdEls = { d: $("#cdD"), h: $("#cdH"), m: $("#cdM"), s: $("#cdS") };
  function setCd(el, v) {
    if (!el) return;
    const t = String(v).padStart(2, "0");
    if (el.textContent !== t) {
      el.textContent = t;
      if (!reduced) { el.classList.remove("tick"); void el.offsetWidth; el.classList.add("tick"); }
    }
  }
  let cdTimer = null;
  function tickCd() {
    const left = END - Date.now();
    if (left <= 0) {
      ["#tickets", "#countdown", "#ofNote"].forEach((s) => { const e = $(s); if (e) e.hidden = true; });
      const ended = $("#ended"); if (ended) { ended.hidden = false; ended.style.display = "flex"; }
      if (cdTimer) clearInterval(cdTimer);
      return;
    }
    const s = Math.floor(left / 1000);
    setCd(cdEls.d, Math.floor(s / 86400));
    setCd(cdEls.h, Math.floor((s % 86400) / 3600));
    setCd(cdEls.m, Math.floor((s % 3600) / 60));
    setCd(cdEls.s, s % 60);
  }
  tickCd();
  cdTimer = setInterval(tickCd, 1000);

  /* ---------- Partículas de luz cálida (canvas) ---------- */
  const cv = $("#sparks");
  if (cv && cv.getContext && !reduced) {
    const ctx = cv.getContext("2d");
    let W = 0, H = 0, vis = false;
    const parts = [];
    const resize = () => {
      const r = cv.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = r.width; H = r.height;
      cv.width = W * dpr; cv.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize, { passive: true });
    for (let i = 0; i < 40; i++) {
      parts.push({ x: Math.random(), y: Math.random(), r: 0.8 + Math.random() * 2.4, s: 0.00002 + Math.random() * 0.00006, p: Math.random() * 6.28, a: 0.25 + Math.random() * 0.5 });
    }
    if ("IntersectionObserver" in window) new IntersectionObserver((en) => { vis = en[0].isIntersecting; }).observe(cv);
    else vis = true;
    let last = performance.now();
    (function draw(now) {
      const dt = Math.min(now - last, 60); last = now;
      if (vis) {
        ctx.clearRect(0, 0, W, H);
        parts.forEach((p) => {
          p.y -= p.s * dt * 6;
          if (p.y < -0.05) { p.y = 1.05; p.x = Math.random(); }
          const x = (p.x + Math.sin(now * 0.0004 + p.p) * 0.02) * W;
          const y = p.y * H;
          const g = ctx.createRadialGradient(x, y, 0, x, y, p.r * 6);
          g.addColorStop(0, "rgba(247,201,150," + p.a + ")");
          g.addColorStop(1, "rgba(236,140,122,0)");
          ctx.fillStyle = g;
          ctx.beginPath(); ctx.arc(x, y, p.r * 6, 0, 6.283); ctx.fill();
        });
      }
      requestAnimationFrame(draw);
    })(last);
  }

  /* ---------- Formulario → WhatsApp ---------- */
  const form = $("#form");
  if (form) {
    const setErr = (input, msg) => {
      const f = input.closest(".field");
      f.classList.toggle("has-err", !!msg);
      const e = $(".err", f); if (e) e.textContent = msg || "";
      input.setAttribute("aria-invalid", msg ? "true" : "false");
    };
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const nombre = form.elements.nombre, interes = form.elements.interes;
      let ok = true;
      if (!nombre.value.trim()) { setErr(nombre, "Escribe tu nombre para reservar."); ok = false; } else setErr(nombre, "");
      if (!interes.value) { setErr(interes, "Elige qué te interesa."); ok = false; } else setErr(interes, "");
      if (!ok) { (nombre.value.trim() ? interes : nombre).focus(); return; }
      if (!WHATSAPP_NUMBER) return;
      const com = form.elements.comentario.value.trim();
      const msg = "Hola, soy " + nombre.value.trim() + ". Quiero agendar una cita en Óptica Vintage. Me interesa: " + interes.value +
        ". Día preferido: " + form.elements.dia.value + ". Horario: " + form.elements.horario.value + "." + (com ? " " + com : "");
      window.open(waUrl(msg), "_blank", "noopener");
    });
    ["input", "change"].forEach((ev) => form.addEventListener(ev, (e) => {
      if (e.target.closest(".field.has-err") && e.target.value) setErr(e.target, "");
    }));
  }

  /* ---------- Botón flotante: burbuja a los 6 s ---------- */
  const bubble = $("#waBubble");
  if (bubble && WHATSAPP_NUMBER) {
    setTimeout(() => { bubble.classList.add("show"); setTimeout(() => bubble.classList.remove("show"), 5000); }, 6000);
  }

  /* ---------- Cursor lente ---------- */
  if (finePointer && !reduced) {
    const ring = document.createElement("div"); ring.className = "cur-ring";
    const dot = document.createElement("div"); dot.className = "cur-dot";
    document.body.append(ring, dot);
    let mx = -100, my = -100, rx = -100, ry = -100;
    window.addEventListener("pointermove", (e) => {
      mx = e.clientX; my = e.clientY;
      dot.style.transform = "translate(" + mx + "px," + my + "px)";
      ring.classList.toggle("big", !!e.target.closest("a, button, [data-cursor], input, select, textarea"));
    }, { passive: true });
    (function loop() {
      rx = lerp(rx, mx, 0.16); ry = lerp(ry, my, 0.16);
      ring.style.transform = "translate(" + rx.toFixed(1) + "px," + ry.toFixed(1) + "px)";
      requestAnimationFrame(loop);
    })();
  }
})();
