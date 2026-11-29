"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import './name-drop.css';


type Watchable<T> = { get(): T; on(event: "change", cb: (v: T) => void): () => void };

type Props = {
  first: string;
  last: string;
  ready: boolean;
  visible: boolean;
  y: Watchable<string>;
  opacity: Watchable<number>;
};

type Body = {
  el: HTMLElement;
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  rotTarget: number;
  y0: number;
  tilt: number;
  start: number;
  state: "wait" | "air" | "done";
};

type Phase = "drop" | "hang" | "falling" | "fallen" | "dragging" | "snapping" | "placed";

const TILT = [14, -10, 8, -12, 10, -8];
const GRAVITY = 4200; // px / s²
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

export default function NameDrop({ first, last, ready, visible, y, opacity }: Props) {
  const letters = Array.from(first);

  const backRef = useRef<HTMLHeadingElement>(null);
  const frontRef = useRef<HTMLDivElement>(null);
  const slotRef = useRef<HTMLSpanElement>(null);
  const glyphRef = useRef<HTMLSpanElement>(null); // loose first letter (front layer)
  const wrapRef = useRef<HTMLDivElement>(null); // lever wrapper (scroll-linked fade)
  const leverRef = useRef<HTMLDivElement>(null); // lever state lives in data-state
  const knobRef = useRef<HTMLDivElement>(null);
  const rodRef = useRef<HTMLDivElement>(null);
  const homeRef = useRef<HTMLSpanElement>(null); // ghost / placed first letter (back layer)
  const tailRefs = useRef<(HTMLSpanElement | null)[]>([]);

  /* scroll-linked fade / lift of the whole title (both layers together) */
  useEffect(() => {
    const apply = () => {
      for (const el of [backRef.current, frontRef.current]) {
        if (!el) continue;
        el.style.transform = `translateY(${y.get()})`;
        el.style.opacity = String(opacity.get());
      }
      if (wrapRef.current) wrapRef.current.style.opacity = String(opacity.get());
    };
    apply();
    const off1 = y.on("change", apply);
    const off2 = opacity.on("change", apply);
    return () => {
      off1();
      off2();
    };
  }, [y, opacity]);

  /* the physics */
  useLayoutEffect(() => {
    if (!ready) return;
    const front = frontRef.current;
    const slot = slotRef.current;
    const glyph = glyphRef.current;
    const home = homeRef.current;
    const lever = leverRef.current;
    const knob = knobRef.current;
    const rod = rodRef.current;
    const stage = front?.closest(".stage") as HTMLElement | null;
    if (!front || !slot || !glyph || !home || !lever || !knob || !rod || !stage) return;

    const put = (b: Body) => {
      b.el.style.transform = `translate3d(${b.x}px, ${b.y}px, 0) rotate(${b.rot}rad)`;
    };

    /* layout numbers, measured without transforms (offset*, not getBoundingClientRect) */
    const measure = () => {
      const fs = parseFloat(getComputedStyle(slot).fontSize) || 200;
      const top = front.offsetTop + slot.offsetTop;
      const left = front.offsetLeft + slot.offsetLeft;
      const w = slot.offsetWidth;
      const h = slot.offsetHeight;
      const W = stage.clientWidth;
      const H = stage.clientHeight;
      return {
        fs,
        floor: H - (top + h) - fs * 0.14, // resting offset so the whole letter stays on screen
        minX: 8 - left,
        maxX: W - left - w - 8,
        minY: -top,
      };
    };
    let mx = measure();

    const els = [glyph, ...letters.slice(1).map((_, i) => tailRefs.current[i + 1])];
    const y0 = -(front.offsetTop + slot.offsetTop + slot.offsetHeight + 160);
    const bodies: Body[] = els.map((el, i) => ({
      el: el as HTMLElement,
      x: 0,
      y: y0,
      vx: 0,
      vy: 0,
      rot: 0,
      rotTarget: 0,
      y0,
      tilt: (TILT[i % TILT.length] * Math.PI) / 180,
      start: 0.3 + i * 0.1,
      state: "wait",
    }));
    const M = bodies[0];

    /* reduced motion: skip the show, put everything in place */
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      for (const b of bodies) {
        b.y = 0;
        put(b);
      }
      glyph.style.visibility = "hidden";
      home.dataset.s = "placed";
      lever.dataset.state = "done";
      return;
    }

    for (const b of bodies) put(b);

    let phase: Phase = "drop";
    let t = 0;
    let hangAt = 0;
    let raf = 0;
    let running = false;
    let last = 0;

    /* lever */
    const TRAVEL = 130; // px the knob can be pulled down
    const KNOB_R = 23; // half the knob height
    let pull = 0;
    const showKnob = () => {
      knob.style.transform = `translateY(${pull}px)`;
      rod.style.height = `${pull + KNOB_R}px`;
    };

    const startFall = (vx: number, vy: number, rot: number) => {
      mx = measure();
      phase = "falling";
      M.vx = vx;
      M.vy = vy;
      M.rotTarget = rot;
      home.dataset.s = "ghost";
      kick();
    };

    const step = (dt: number): boolean => {
      let busy = false;

      /* 1) letters dropping in */
      for (const b of bodies) {
        if (b.state === "done") continue;
        busy = true;
        if (b.state === "wait") {
          if (t < b.start) continue;
          b.state = "air";
        }
        b.vy += GRAVITY * dt;
        b.y += b.vy * dt;
        if (b.y >= 0) {
          b.y = 0;
          if (b.vy > 420) b.vy = -b.vy * 0.28; // small bounce
          else {
            b.vy = 0;
            b.state = "done";
          }
        }
        b.rot = b.tilt * clamp(b.y / b.y0, 0, 1);
        put(b);
      }

      /* 2) hang for a beat, then the first letter slips */
      if (phase === "drop" || phase === "hang") {
        busy = true;
        if (bodies.every((b) => b.state === "done")) {
          if (phase === "drop") {
            phase = "hang";
            hangAt = t;
          }
          if (t - hangAt > 0.9) startFall(0, 0, (-8 * Math.PI) / 180);
        }
      }

      /* 3) gravity: fall, bounce, settle on the floor */
      if (phase === "falling") {
        busy = true;
        M.vy += GRAVITY * dt;
        M.y += M.vy * dt;
        M.x += M.vx * dt;
        M.vx *= Math.exp(-dt * 1.2);
        if (M.x < mx.minX) {
          M.x = mx.minX;
          M.vx = Math.abs(M.vx) * 0.4;
        }
        if (M.x > mx.maxX) {
          M.x = mx.maxX;
          M.vx = -Math.abs(M.vx) * 0.4;
        }
        if (M.y < mx.minY) {
          M.y = mx.minY;
          M.vy = Math.abs(M.vy) * 0.3;
        }
        if (M.y >= mx.floor) {
          M.y = mx.floor;
          M.vx *= Math.exp(-dt * 6); // floor friction
          if (M.vy > 380) {
            M.vy = -M.vy * 0.34;
            M.vx *= 0.75;
          } else {
            M.vy = 0;
            if (Math.abs(M.vx) < 12) {
              M.vx = 0;
              phase = "fallen";
              lever.dataset.state = "ready"; // the lever appears
            }
          }
        }
        M.rot += (M.rotTarget - M.rot) * Math.min(1, dt * 7);
        put(M);
      }

      /* 4) lever pulled: the letter springs back up into its slot */
      if (phase === "snapping") {
        busy = true;
        const k = 220;
        const c = 22;
        M.vx += (-k * M.x - c * M.vx) * dt;
        M.vy += (-k * M.y - c * M.vy) * dt;
        M.x += M.vx * dt;
        M.y += M.vy * dt;
        M.rot += (0 - M.rot) * Math.min(1, dt * 12);
        put(M);
        if (Math.hypot(M.x, M.y) < 0.8 && Math.hypot(M.vx, M.vy) < 12) {
          M.x = M.y = M.vx = M.vy = M.rot = 0;
          put(M);
          phase = "placed";
          glyph.style.visibility = "hidden";
          home.dataset.s = "placed";
          home.classList.add("pop");
          busy = false;
        }
      }

      /* 5) the knob springs back up whenever it is let go */
      if (!leverDrag && pull > 0) {
        busy = true;
        pull += (0 - pull) * Math.min(1, dt * 9);
        if (pull < 0.5) pull = 0;
        showKnob();
      }

      return busy;
    };

    const tick = (now: number) => {
      const dt = Math.min(0.033, (now - last) / 1000);
      last = now;
      t += dt;
      if (step(dt)) raf = requestAnimationFrame(tick);
      else running = false;
    };
    function kick() {
      if (running) return;
      running = true;
      last = performance.now();
      raf = requestAnimationFrame(tick);
    }

    /* pulling the lever */
    let leverDrag: { id: number; py: number; base: number } | null = null;

    const trigger = () => {
      leverDrag = null;
      lever.dataset.state = "done";
      home.dataset.s = "near";
      phase = "snapping";
      M.vx = 0;
      M.vy = 260; // tiny dip, then it flies up
      kick();
    };
    const onDown = (e: PointerEvent) => {
      if (lever.dataset.state !== "ready") return;
      e.preventDefault();
      knob.setPointerCapture(e.pointerId);
      lever.dataset.state = "pulling";
      leverDrag = { id: e.pointerId, py: e.clientY, base: pull };
      kick();
    };
    const onMove = (e: PointerEvent) => {
      if (!leverDrag || e.pointerId !== leverDrag.id) return;
      pull = clamp(leverDrag.base + e.clientY - leverDrag.py, 0, TRAVEL);
      showKnob();
      home.dataset.s = pull > TRAVEL * 0.4 ? "near" : "ghost";
      if (pull >= TRAVEL * 0.92) trigger();
    };
    const onUp = (e: PointerEvent) => {
      if (!leverDrag || e.pointerId !== leverDrag.id) return;
      leverDrag = null;
      lever.dataset.state = "ready";
      home.dataset.s = "ghost";
      kick();
    };

    const onResize = () => {
      mx = measure();
      if (phase === "fallen") {
        M.y = mx.floor;
        M.x = clamp(M.x, mx.minX, mx.maxX);
        put(M);
      }
    };

    knob.addEventListener("pointerdown", onDown);
    knob.addEventListener("pointermove", onMove);
    knob.addEventListener("pointerup", onUp);
    knob.addEventListener("pointercancel", onUp);
    window.addEventListener("resize", onResize);
    kick();

    return () => {
      cancelAnimationFrame(raf);
      knob.removeEventListener("pointerdown", onDown);
      knob.removeEventListener("pointermove", onMove);
      knob.removeEventListener("pointerup", onUp);
      knob.removeEventListener("pointercancel", onUp);
      window.removeEventListener("resize", onResize);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);

  const vis = visible ? "visible" : "hidden";
  const flag = ready ? "1" : "0";

  return (
    <>
      {/* back layer: whole name, behind the designer cut-out */}
      <h1
        ref={backRef}
        className="hero-title"
        data-ready={flag}
        aria-label={`${first} ${last}`}
        style={{ visibility: vis }}
      >
        <span className="line" aria-hidden="true">
          {letters.map((ch, i) => (
            <span key={i} className="slot">
              {i === 0 ? (
                <span ref={homeRef} className="glyph ghost">
                  {ch}
                </span>
              ) : (
                <span
                  ref={(el) => {
                    tailRefs.current[i] = el;
                  }}
                  className="glyph"
                >
                  {ch}
                </span>
              )}
            </span>
          ))}
        </span>
        <span className="line outline" aria-hidden="true">
          {last}
        </span>
      </h1>

      {/* front layer: only the loose first letter is visible, above the cut-out */}
      <div
        ref={frontRef}
        className="hero-title hero-title-front"
        data-ready={flag}
        aria-hidden="true"
        style={{ visibility: vis }}
      >
        <span className="line">
          {letters.map((ch, i) => (
            <span key={i} className="slot" ref={i === 0 ? slotRef : undefined}>
              {i === 0 ? (
                <span ref={glyphRef} className="glyph">
                  {ch}
                </span>
              ) : (
                <span className="glyph" style={{ visibility: "hidden" }}>
                  {ch}
                </span>
              )}
            </span>
          ))}
        </span>
        <span className="line outline" style={{ visibility: "hidden" }}>
          {last}
        </span>
      </div>

      {/* the lever: pull it down and the fallen letter returns */}
      <div ref={wrapRef} className="lever-wrap" style={{ visibility: vis }}>
        <div ref={leverRef} className="lever" data-state="idle">
          <div className="lever-track">
            <div className="lever-slot" />
            <div ref={rodRef} className="lever-rod" />
            <div ref={knobRef} className="lever-knob" aria-label="Pull the lever" role="button">
              <div className="knob-ball">↓</div>
            </div>
          </div>
          <span className="lever-label">Pull the lever</span>
        </div>
      </div>
    </>
  );
}
