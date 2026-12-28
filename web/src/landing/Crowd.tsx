"use client";

/* The crowd on the landing page. A person walks by with a question, Iffy throws them a universe, and they get it.
   Adapted from the Reachable hero supplied for this project (Open Peeps crowd, CC0, by Pablo Stanley). */
import { useEffect, useRef } from "react";
import { animate } from "motion";
import { IffyMark } from "../agent/IffyMark";

const PEEPS = Object.values(import.meta.glob("../assets/peeps/*.svg", { eager: true, query: "?url", import: "default" })) as string[];

export type Reach = { tag: string; tc: "caution" | "route" | "plain"; signal: string; lab: string; line: string; rtag: string; rc: "caution" | "route" | "plain"; reply: string };

const DATA: Reach[] = [
  { tag: "Economics", tc: "caution", signal: "Why not just print more money?", lab: "Building", line: "Coins, shops and prices…", rtag: "Finding", rc: "route", reply: "Prices rise and cancel it out" },
  { tag: "History", tc: "route", signal: "How did one shot start a world war?", lab: "Building", line: "Nine countries, eleven alliances…", rtag: "Finding", rc: "plain", reply: "Cutting one alliance contains it" },
  { tag: "Ecology", tc: "caution", signal: "What if we got rid of all the wolves?", lab: "Building", line: "A meadow, rabbits, no wolves…", rtag: "Finding", rc: "caution", reply: "Rabbits strip the meadow bare" },
  { tag: "Philosophy", tc: "plain", signal: "Why would two friends betray each other?", lab: "Building", line: "Two cells, two choices…", rtag: "Finding", rc: "route", reply: "Trust wins if they meet again" },
];

const CSS = `
.rch{--ac:43,36,255;--panel:var(--card);position:relative;flex:1;min-height:0;width:100%;overflow:hidden}
.rch .fx{position:absolute;z-index:3;left:0;top:0;width:100%;height:100%;pointer-events:none}
.rch .beacon{position:absolute;z-index:5;left:50%;top:14px;width:84px;height:84px;margin-left:-42px}
.rch .btile{width:100%;height:100%}
.rch .compose{position:absolute;z-index:5;left:50%;top:104px;pointer-events:none}
.rch .cen{position:absolute;left:0;top:0;transform:translateX(-50%);width:max-content}
.rch .cbox{display:flex;align-items:center;gap:8px;height:30px;padding:0 13px 0 5px;border-radius:999px;background:rgba(255,255,255,.92);border:1px solid rgba(11,13,23,.08);box-shadow:0 14px 30px -14px rgba(11,13,23,.4);font-size:13px;white-space:nowrap;transform:scale(0);transform-origin:50% 0}
.rch .cbox .lab{height:20px;padding:0 8px;border-radius:999px;background:#e4e6ff;color:var(--night);font:500 11px/20px "Spline Sans Mono",ui-monospace,monospace}
.rch .caret{width:1.5px;height:14px;margin-left:-6px;background:rgb(var(--ac));animation:rch-blink 1s steps(1) infinite}
@keyframes rch-blink{50%{opacity:0}}
.rch .crowd{position:absolute;z-index:2;left:0;right:0;top:0;bottom:0;pointer-events:none}
.rch .pw{position:absolute;left:0}
.rch .pe{width:100%;height:100%;will-change:transform;transform-origin:50% 88%}
.rch .hp{position:relative;width:100%;height:100%}
.rch .pw img{display:block;width:100%;height:100%;transition:filter .45s,transform .5s cubic-bezier(.3,1.6,.5,1)}
.rch .ok{position:absolute;left:64%;top:8%;width:24px;height:24px;border-radius:50%;background:rgb(var(--ac));box-shadow:0 0 0 2.5px #fff,0 6px 12px -4px rgba(var(--ac),.6);display:grid;place-items:center;transform:scale(0);transition:transform .45s cubic-bezier(.3,1.7,.5,1)}
.rch .ok svg{width:13px;height:13px}
.rch .pw.done .ok{transform:scale(1)}
.rch .tip{position:absolute;z-index:4;left:0;top:0;pointer-events:none;will-change:transform}
.rch .tip .cen{top:auto;bottom:0}
@media(max-width:700px){.rch .tip .tbox{max-width:calc(100vw - 20px);height:auto;min-height:36px;white-space:normal}}
.rch .tbox{position:relative;display:flex;align-items:center;gap:8px;height:36px;padding:0 13px 0 7px;border-radius:12px;background:var(--panel);border:1px solid rgba(11,13,23,.08);box-shadow:0 18px 40px -16px rgba(11,13,23,.42),0 2px 6px -2px rgba(11,13,23,.12);font-size:13px;font-weight:600;white-space:nowrap;transform:scale(0);transform-origin:50% 100%}
.rch .tbox::after{content:"";position:absolute;left:50%;bottom:-5px;width:9px;height:9px;margin-left:-5px;background:var(--panel);border-right:1px solid rgba(11,13,23,.08);border-bottom:1px solid rgba(11,13,23,.08);transform:rotate(45deg)}
.rch .tbox.reply{font-weight:500}
.rch .tg{display:inline-flex;align-items:center;height:22px;padding:0 7px;border-radius:6px;font-size:12px;font-weight:500}
.rch .tg.caution{color:#17128c;background:#f3e8dd}
.rch .tg.route{color:#1a1f3d;background:#e4e6ff}
.rch .tg.plain{color:rgb(52,55,73);background:rgb(243,232,221)}
@media (prefers-reduced-motion:reduce){.rch *{animation:none!important;transition:none!important}}
`;

/** `quiet` is just people walking by, without Iffy and the questions. */
export function Crowd({ data = DATA, quiet = false }: { data?: Reach[]; quiet?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = ref.current!;
    const $ = (s: string) => root.querySelector(s) as HTMLElement;
    const frozen = !!navigator.webdriver || matchMedia("(prefers-reduced-motion: reduce)").matches;
    const A: typeof animate | null = frozen ? null : animate;
    let seed = frozen ? 11 : (Math.random() * 1e9) | 0;
    const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const ease = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);

    const fx = $(".fx") as HTMLCanvasElement, g = fx.getContext("2d")!, dpr = Math.min(devicePixelRatio || 1, 2);
    let W = root.clientWidth, H = root.clientHeight, BH = H;
    let filled = 0; const size = () => { W = root.clientWidth; H = BH = root.clientHeight; fx.width = W * dpr; fx.height = H * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0); if (filled && Math.abs(W - filled) > 80) fill(); };
    size();
    const ro = new ResizeObserver(size);

    /* the accent comes from the theme, so the beams match the background */
    const AC = getComputedStyle(root).getPropertyValue("--ac").trim() || "43,36,255", COL = `rgb(${AC})`, al = (o: number) => `rgba(${AC},${o})`;
    const BY = 56, TOP = 0;

    /* the crowd: people without a question yet stay faded; farther away = lighter */
    const crowd = $(".crowd"), P: any[] = [];
    crowd.innerHTML = "";
    const fade = (p: any) => `blur(${Math.max(0, 0.9 - p.depth * 1.6).toFixed(2)}px) contrast(${(0.5 + 0.45 * p.depth).toFixed(2)}) brightness(${(1 / (0.75 + 0.22 * p.depth)).toFixed(2)})`;
    /* Rows of people. Everyone in a row walks the same way at the same pace, so no holes open up. The rows further back curve up at both sides, like seats round a stage, and leave the middle to Iffy. */
    const ROWS = quiet ? [0.2, 0.47, 0.74, 1] : [0, 0.17, 0.34, 0.52, 0.7, 0.86, 1], FIRST = quiet ? 46 : 36, LAST = quiet ? 86 : 84, BANK = quiet ? 0.1 : 0.17;
    let turn = (rnd() * PEEPS.length) | 0; const bag = PEEPS.map((p) => [rnd(), p] as const).sort((a, b) => a[0] - b[0]).map(([, p]) => p);
    function dressUp(p: any) {
      p.v = 1; p.lag = 0; p.state = "walk"; p.reached = false; p.el.className = "pw"; p.el.style.zIndex = p.z; p.img.src = bag[turn++ % bag.length]; p.img.style.filter = fade(p); p.img.style.transform = `scaleX(${p.dir})`;
    }
    function fill() {
      filled = W; P.length = 0; crowd.innerHTML = ""; for (const s of S) { s.p = null; s.box.style.transform = "scale(0)"; }
      const K = Math.min(1.3, Math.max(quiet ? 0.62 : 0.72, H / 560));
      ROWS.forEach((depth, r) => {
        const w = (112 + depth * 118) * K, step = ((w * (0.92 - 0.2 * depth)) / W) * 100, n = Math.ceil((100 + (w / W) * 130) / step), dir = r % 2 ? 1 : -1, speed = (3 + rnd() * 1.1) * Math.min(1, 1100 / W + 0.25);
        for (let i = 0; i < n; i++) {
          const el = document.createElement("div");
          el.innerHTML = '<div class="pe"><div class="hp"><img alt="" draggable="false" decoding="async"><i class="ok"><svg viewBox="0 0 24 24"><path fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" d="M5 12.5l4.5 4.5L19 7.5"/></svg></i></div></div>';
          crowd.appendChild(el);
          const p: any = { el, pe: el.firstChild, hp: el.firstChild!.firstChild, img: el.querySelector("img"), depth, t: FIRST + (LAST - FIRST) * depth + (rnd() - 0.5) * 2.4, w: w * (0.95 + rnd() * 0.1), z: 10 + r * 10 + (i % 3), dir, speed, span: n * step, x: 50 - (n * step) / 2 + (i + 0.5 + (rnd() - 0.5) * 0.3) * step, ph: rnd() * 6.283, f: 1.7 + rnd() * 0.5, bob: 0, up: 0, px: 0 };
          p.h = p.w * 1.35; p.px = (p.x / 100) * W; el.style.cssText = `top:${p.t.toFixed(2)}%;width:${p.w.toFixed(1)}px;height:${p.h.toFixed(1)}px`; dressUp(p); P.push(p);
        }
      });
    }
    const head = (p: any) => [p.px, TOP + (BH * p.t) / 100 - p.h / 2 + p.h * 0.3 + p.bob - p.up];

    /* three reaches can be in the air at once */
    const S: any[] = [0, 1, 2].map(() => {
      const tip = document.createElement("div"); tip.className = "tip"; tip.innerHTML = '<div class="cen"><div class="tbox"></div></div>'; root.appendChild(tip);
      return { tip, box: tip.querySelector(".tbox"), p: null };
    });
    fill(); ro.observe(root);
    const btile = $(".btile"), cbox = $(".cbox"), clab = $(".cbox .lab"), ctxt = $(".cbox .txt");
    let comp: any = null;
    const pop = (el: HTMLElement, on: boolean) => {
      if (A) A(el, { scale: on ? [0, 1] : [1, 0], opacity: on ? [0, 1] : [1, 0] }, on ? { type: "spring", stiffness: 420, damping: 22 } : { duration: 0.2 });
      else { el.style.transform = `scale(${on ? 1 : 0})`; el.style.opacity = on ? "1" : "0"; }
    };
    const flip = (s: any) => {
      const d = s.d, set = () => { s.box.className = "tbox reply"; s.box.innerHTML = `<span class="tg ${d.rc}">${d.rtag}</span>“${d.reply}”`; };
      if (A) A(s.box, { rotateX: [0, 90] }, { duration: 0.14, ease: "easeIn" }).then(() => { set(); A(s.box, { rotateX: [-90, 0] }, { type: "spring", stiffness: 480, damping: 20 }); });
      else set();
    };
    const hop = (p: any) => { if (A) A(p.hp, { y: [0, -26, 0], scale: [1, 1.06, 1] }, { duration: 0.6, ease: [0.3, 0, 0.3, 1] }); };
    const bump = (k: number) => { if (A) A(btile, { scale: [1, k, 1] }, { duration: 0.45, ease: [0.3, 0, 0.2, 1] }); };

    let side = 1, di = 0, nextAt = 0.6;
    function pick() {
      const act = S.filter((s) => s.p).map((s) => s.p.px), cx = W / 2;
      const ok = (p: any) => {
        if (p.state !== "walk" || p.reached || p.depth < 0.35) return false;
        const f = p.px + ((p.dir * p.speed) / 100) * W * 2.4;
        return p.px > W * 0.13 && p.px < W * 0.87 && f > W * 0.1 && f < W * 0.9 && Math.abs(p.px - cx) > 120 && act.every((a) => Math.abs(a - p.px) > 400);
      };
      let c = P.filter(ok); const pref = c.filter((p) => (p.px - cx) * side > 0); if (pref.length) c = pref;
      if (!c.length) return null; side = -side; return c[(rnd() * c.length) | 0];
    }
    function start(now: number) {
      const s = S.find((s) => !s.p); if (!s) { nextAt = now + 0.2; return; }
      const p = pick(); if (!p) { nextAt = now + 0.3; return; }
      s.p = p; s.d = data[di++ % data.length]; s.t0 = now; s.st = 0; s.ly = 0; nextAt = now + 2.4;
      p.state = "locked"; p.el.style.zIndex = p.z + 5; /* in front of their own row, still behind the next */ p.img.style.filter = "none"; p.img.style.transform = `scaleX(${p.dir}) scale(1.07)`;
    }
    const planet = (x: number, y: number, rot: number, sc: number) => {
      g.save(); g.translate(x, y); g.rotate(rot * 0.4 - 0.35); g.scale(sc, sc); g.globalAlpha = 1; g.setLineDash([]); g.shadowColor = al(0.55); g.shadowBlur = 16; g.fillStyle = "#2b24ff"; g.beginPath(); g.arc(0, 0, 11, 0, 6.2832); g.fill(); g.shadowBlur = 0;
      g.fillStyle = "rgba(255,255,255,.55)"; g.beginPath(); g.arc(-4, -4, 2.6, 0, 6.2832); g.fill(); g.strokeStyle = "#1a1f3d"; g.lineWidth = 3; g.beginPath(); g.ellipse(0, 0, 19, 5.5, 0, -0.25, Math.PI + 0.25); g.stroke(); g.restore();
    };

    function drawReach(s: any, a: number, now: number, hx: number, hy: number) {
      const p = s.p, P0 = [W / 2, BY], P1 = [(P0[0] + hx) / 2, Math.min(BY, hy) - (26 + Math.abs(hx - P0[0]) * 0.07)];
      const B = (u: number) => { const v = 1 - u; return [v * v * P0[0] + 2 * v * u * P1[0] + u * u * hx, v * v * P0[1] + 2 * v * u * P1[1] + u * u * hy]; };
      const seg = (u0: number, u1: number, n: number) => { g.beginPath(); for (let i = 0; i <= n; i++) { const q = B(u0 + ((u1 - u0) * i) / n); i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]); } g.stroke(); };
      g.strokeStyle = COL; g.lineCap = "round";
      if (a < 3.75) { /* target ring locks onto the head */
        const R = p.w * 0.27, k = Math.min(1, a / 0.5), e = 1 - Math.pow(1 - k, 3);
        g.save(); g.translate(hx, hy); g.rotate(now * 1.2); g.globalAlpha = 0.9 * k; g.lineWidth = 2; g.setLineDash([R * 0.5, R * 0.285]); g.beginPath(); g.arc(0, 0, R * (2.2 - 1.2 * e), 0, 6.2832); g.stroke(); g.restore();
      }
      if (a < 6.2) { /* the thread: dashed while aiming, solid while the reply comes back */
        g.save(); g.lineWidth = 1.2;
        if (a < 3.75) { g.globalAlpha = 0.55; g.setLineDash([3, 6]); g.lineDashOffset = -now * 24; seg(0, Math.min(1, a / 0.6), 28); }
        else { g.globalAlpha = 0.35 * Math.min(1, (6.2 - a) / 0.4); seg(0, 1, 28); }
        g.restore();
      }
      if (a >= 2.9 && a < 3.75) { /* the universe is thrown along the arc */
        const u = ease((a - 2.9) / 0.85); g.save(); g.shadowColor = al(0.8); g.shadowBlur = 14;
        for (let i = 0; i < 14; i++) { const u1 = u - (0.46 * i) / 14, u0 = u - (0.46 * (i + 1)) / 14; if (u1 <= 0) break; const f = 1 - i / 14; g.globalAlpha = f * 0.22; g.lineWidth = 16 * f; seg(Math.max(0, u0), u1, 3); g.globalAlpha = f * 0.95; g.lineWidth = 6 * f + 1; seg(Math.max(0, u0), u1, 3); }
        g.restore(); const q = B(u), q2 = B(Math.min(1, u + 0.02)), dx = q2[0] - q[0];
        planet(q[0], q[1], Math.atan2(q2[1] - q[1], Math.abs(dx) || 1e-6) * (dx >= 0 ? 1 : -1) * 0.6, Math.min(1, (a - 2.9) / 0.15));
      }
      if (a >= 3.75 && a < 4.4) { /* it lands */
        const k = (a - 3.75) / 0.65, e = 1 - Math.pow(1 - k, 3); g.save(); g.globalAlpha = 1 - k; g.lineWidth = 2.5; g.beginPath(); g.arc(hx, hy, p.w * 0.2 + e * p.w * 0.32, 0, 6.2832); g.stroke(); g.lineWidth = 2;
        for (let i = 0; i < 10; i++) { const an = (i / 10) * 6.2832 + s.t0, r0 = p.w * 0.3 + e * p.w * 0.22, r1 = r0 + 12 * (1 - k); g.beginPath(); g.moveTo(hx + Math.cos(an) * r0, hy + Math.sin(an) * r0); g.lineTo(hx + Math.cos(an) * r1, hy + Math.sin(an) * r1); g.stroke(); }
        g.restore();
      }
      if (a >= 5.3 && a < 6) { /* the reply travels back to Iffy */
        const u = 1 - ease((a - 5.3) / 0.7); g.save();
        for (let i = 0; i < 8; i++) { const u0 = u + (0.22 * i) / 8, u1 = u + (0.22 * (i + 1)) / 8; if (u0 >= 1) break; g.globalAlpha = (1 - i / 8) * 0.7; g.lineWidth = 3 * (1 - i / 10); seg(u0, Math.min(1, u1), 3); }
        const q = B(u); g.globalAlpha = 1; g.shadowColor = al(0.8); g.shadowBlur = 12; g.fillStyle = COL; g.beginPath(); g.arc(q[0], q[1], 6, 0, 6.2832); g.fill(); g.shadowBlur = 0; g.fillStyle = "#fff"; g.beginPath(); g.arc(q[0], q[1], 2.4, 0, 6.2832); g.fill(); g.restore();
      }
    }

    let mx = 0, tmx = 0;
    const onMove = (e: PointerEvent) => { tmx = (e.clientX - root.getBoundingClientRect().left) / W - 0.5; };
    addEventListener("pointermove", onMove);
    function tick(now: number, dt: number, draw: boolean) {
      mx += (tmx - mx) * Math.min(1, dt * 4);
      for (const p of P) {
        const tv = p.state === "walk" ? (p.lag > 0.2 ? 1.7 : 1) : p.state === "locked" ? 0.45 : 0; p.v += (tv - p.v) * Math.min(1, dt * 5); p.lag += p.speed * (1 - p.v) * dt; /* whoever stopped catches up, so the row stays even */
        p.x += p.dir * p.speed * p.v * dt; if (Math.abs(p.x - 50) > p.span / 2 && p.state === "walk" && p.dir * (p.x - 50) > 0) { p.x -= p.dir * p.span; dressUp(p); }
        const s = Math.sin(now * Math.PI * p.f + p.ph); p.bob = -Math.abs(s) * (1.5 + 2.5 * p.depth) * p.v; p.px = (p.x / 100) * W - mx * p.depth * W * 0.02 + Math.sin(now * 0.3 + p.ph) * p.w * 0.07; const far = Math.min(1.2, Math.abs(p.px / W - 0.5) * 2); p.up = far * far * BH * BANK * (1 - p.depth);
        if (draw) p.pe.style.transform = `translate3d(${(p.px - p.w / 2).toFixed(1)}px,${(-p.h / 2 + p.bob - p.up).toFixed(1)}px,0) rotate(${(s * 0.7 * p.v).toFixed(2)}deg)`;
      }
      if (!quiet && now >= nextAt) start(now);
      if (draw) g.clearRect(0, 0, W, H);
      for (const s of S) {
        if (!s.p) continue; const a = now - s.t0, p = s.p, d = s.d;
        if (s.st < 1 && a >= 0.9) { s.st = 1; s.box.className = "tbox"; s.box.innerHTML = `<span class="tg ${d.tc}">${d.tag}</span>${d.signal}`; pop(s.box, true); }
        if (s.st < 2 && a >= 1.8) { s.st = 2; comp = { d, t0: now, n: -1 }; clab.textContent = d.lab; ctxt.textContent = ""; pop(cbox, true); }
        if (s.st < 3 && a >= 2.9) { s.st = 3; if (comp && comp.d === d) { pop(cbox, false); comp = null; } bump(1.16); }
        if (s.st < 4 && a >= 3.75) { s.st = 4; p.state = "read"; p.reached = true; p.img.style.filter = `drop-shadow(0 0 14px ${al(0.6)})`; hop(p); }
        if (s.st < 5 && a >= 4.45) { s.st = 5; flip(s); }
        if (s.st < 6 && a >= 6) { s.st = 6; bump(1.1); p.el.classList.add("done"); }
        if (s.st < 7 && a >= 6.7) { s.st = 7; pop(s.box, false); p.state = "walk"; p.el.style.zIndex = p.z; p.img.style.transform = `scaleX(${p.dir})`; p.img.style.filter = `drop-shadow(0 0 8px ${al(0.45)})`; }
        if (a >= 7.1) { s.p = null; continue; }
        if (draw) {
          const [hx, hy] = head(p); s.hx = hx; s.ty = hy - p.h * 0.21 - 14;
          let lift = 0; for (const o of S) if (o !== s && o.p && o.t0 < s.t0 && Math.abs(o.hx - hx) < 350 && Math.abs(o.ty - s.ty) < 46) lift = -46; /* two bubbles never sit on each other */
          s.ly += (lift - s.ly) * Math.min(1, dt * 8); const half = s.box.offsetWidth / 2 + 8, cx = half * 2 > W ? W / 2 : Math.max(half, Math.min(W - half, hx)); /* the whole bubble stays on the page */ s.tip.style.transform = `translate(${cx.toFixed(1)}px,${(s.ty + s.ly).toFixed(1)}px)`; drawReach(s, a, now, hx, hy);
        }
      }
      if (comp) { const L = comp.d.line, n = Math.ceil(Math.min(1, (now - comp.t0) / 0.8) * L.length); if (n !== comp.n) { comp.n = n; ctxt.textContent = L.slice(0, n); } }
    }

    let raf = 0, eye: IntersectionObserver | null = null;
    if (frozen) { /* screenshots and reduced motion: run until a universe is in the air, then hold that frame */
      let i = 0; for (; i < 1500; i++) { tick(i / 60, 1 / 60, false); if (quiet || (i > 420 && S.filter((s) => s.p).length > 1 && S.some((s) => s.p && i / 60 - s.t0 > 3.32 && i / 60 - s.t0 < 3.4))) break; }
      tick(i / 60, 0, true);
    } else {
      animate(btile, { scale: [0, 1] }, { type: "spring", stiffness: 300, damping: 16, delay: 0.6 });
      animate(crowd, { opacity: [0, 1] }, { duration: 0.9 });
      /* frames can come slowly in a busy tab: let the clock catch up so the loop stays in real time */
      let last = performance.now(), now = 0, seen = true; eye = new IntersectionObserver(([e]) => { seen = e.isIntersecting; }); eye.observe(root); /* rests while it's off screen */
      const loop = (ms: number) => { const dt = Math.min(0.25, Math.max(0, (ms - last) / 1000)); last = ms; if (seen) { now += dt; tick(now, dt, true); } raf = requestAnimationFrame(loop); };
      loop(last);
    }

    return () => {
      cancelAnimationFrame(raf); eye?.disconnect(); ro.disconnect(); removeEventListener("pointermove", onMove);
      S.forEach((s) => s.tip.remove()); crowd.innerHTML = "";
    };
  }, [data, quiet]);

  return (
    <div ref={ref} className="rch" aria-hidden="true">
      <style>{CSS}</style>
      <div className="crowd" />
      <canvas className="fx" />
      <div className="beacon" hidden={quiet}><div className="btile"><IffyMark /></div></div>
      <div className="compose" hidden={quiet}><div className="cen"><div className="cbox"><span className="lab" /><span className="txt" /><i className="caret" /></div></div></div>
    </div>
  );
}
