"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  AnimatePresence,
  motion,
  useMotionValueEvent,
  useScroll,
  useTransform,
} from "framer-motion";
import { OWNER, PROJECTS } from "@/lib/portfolio";
import HeroName from "./NameDrop";
import { N, SEGMENTS, progressForArt } from "@/lib/layout";

const GalleryScene = dynamic(() => import("./GalleryScene"), { ssr: false });

const pad = (n: number) => String(n).padStart(2, "0");

export default function Experience() {
  const root = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: root, offset: ["start start", "end end"] });

  const [active, setActive] = useState(-1);
  const [inspect, setInspect] = useState<number | null>(null);
  const [atEnd, setAtEnd] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setReady(true), 900);
    return () => clearTimeout(t);
  }, []);

  const [inHero, setInHero] = useState(true);
  useMotionValueEvent(scrollYProgress, "change", (v) => {
    setAtEnd(v > 0.95);
    // once we've started walking, the designer cut-out is removed completely
    setInHero(v < 0.035);
  });

  /* ── hero choreography: the person + name pull away as we walk in ── */
  const personScale = useTransform(scrollYProgress, [0, 0.03], [1, 1.25]);
  const personY = useTransform(scrollYProgress, [0, 0.03], ["0%", "10%"]);
  const personOpacity = useTransform(scrollYProgress, [0, 0.012, 0.03], [1, 0.9, 0]);
  const titleY = useTransform(scrollYProgress, [0, 0.03], ["0%", "-20%"]);
  const titleOpacity = useTransform(scrollYProgress, [0, 0.025], [1, 0]);
  const heroUi = useTransform(scrollYProgress, [0, 0.015], [1, 0]);
  const chrome = useTransform(scrollYProgress, [0.02, 0.06], [0, 1]);
  const contactOpacity = useTransform(scrollYProgress, [0.9, 0.97], [0, 1]);

  /* ── navigation ── */
  const goTo = useCallback((i: number) => {
    const el = root.current;
    if (!el) return;
    const range = el.scrollHeight - window.innerHeight;
    window.scrollTo({ top: el.offsetTop + progressForArt(i) * range, behavior: "smooth" });
  }, []);

  const scrollToEdge = useCallback((edge: "top" | "bottom") => {
    const el = root.current;
    if (!el) return;
    const top = edge === "top" ? 0 : el.offsetTop + el.scrollHeight - window.innerHeight;
    window.scrollTo({ top, behavior: "smooth" });
  }, []);

  const step = useCallback(
    (dir: 1 | -1) => {
      if (inspect !== null) {
        setInspect((inspect + dir + N) % N);
        return;
      }
      const cur = active < 0 ? (atEnd ? N : -1) : active;
      const next = cur + dir;
      if (next < 0) scrollToEdge("top");
      else if (next >= N) scrollToEdge("bottom");
      else goTo(next);
    },
    [inspect, active, atEnd, goTo, scrollToEdge],
  );

  const handleInspect = useCallback(
    (i: number | null) => {
      if (i === null && inspect !== null) {
        const leaving = inspect;
        setInspect(null);
        goTo(leaving);
      } else {
        setInspect(i);
      }
    },
    [inspect, goTo],
  );

  /* while an artwork is held up, freeze page scroll */
  useEffect(() => {
    document.documentElement.style.overflow = inspect !== null ? "hidden" : "";
    return () => {
      document.documentElement.style.overflow = "";
    };
  }, [inspect]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") step(1);
      else if (e.key === "ArrowLeft") step(-1);
      else if (e.key === "Escape" && inspect !== null) handleInspect(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [step, inspect, handleInspect]);

  const shown = inspect ?? active;
  const project = shown >= 0 ? PROJECTS[shown] : null;

  return (
    <>
      <AnimatePresence>
        {!ready && (
          <motion.div
            className="loader"
            exit={{ opacity: 0 }}
            transition={{ duration: 0.7 }}
          >
            Opening the gallery…
          </motion.div>
        )}
      </AnimatePresence>

      <div ref={root} style={{ height: `${SEGMENTS * 60 + 100}svh` }}>
        <div className="stage">
          {/* 3D gallery */}
          <div className="canvas-layer">
            <GalleryScene
              progress={scrollYProgress}
              inspect={inspect}
              onInspect={handleInspect}
              onActive={setActive}
            />
          </div>
          <div className="vignette" />

          {/* hero: name sits behind the person cut-out */}
          {/* name: drops in, first letter falls, visitor pulls it back */}
          <HeroName
            first={OWNER.firstName}
            last={OWNER.lastName}
            ready={ready}
            visible={inHero}
            y={titleY}
            opacity={titleOpacity}
          />

          {inHero && (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <motion.img
                className="person"
                src="/person1.png"
                alt={OWNER.name}
                draggable={false}
                style={{ scale: personScale, y: personY, opacity: personOpacity }}
              />

              <motion.div className="hero-meta" style={{ opacity: heroUi }}>
                <div className="role">{OWNER.role}</div>
                <p>{OWNER.tagline}</p>
              </motion.div>
              <motion.div className="scroll-hint" style={{ opacity: heroUi }}>
                Scroll to enter
                <i />
              </motion.div>
            </>
          )}

          {/* chrome */}
          <motion.div className="progress" style={{ scaleX: scrollYProgress }} />
          <motion.div className="nav" style={{ opacity: chrome }}>
            <strong>{OWNER.name}</strong>
            <span className="count">
              {shown >= 0 ? `${pad(shown + 1)} / ${pad(N)}` : atEnd ? "Contact" : "The Gallery"}
            </span>
          </motion.div>

          {/* project card */}
          <AnimatePresence mode="wait">
            {project && (
              <motion.div
                key={project.id}
                className="card"
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
              >
                <div className="meta">
                  <b>{pad(shown + 1)}</b>
                  <span>
                    {project.category} · {project.year}
                  </span>
                </div>
                <h2>{project.title}</h2>
                <p>{project.blurb}</p>
                <div className="chips">
                  <span className="chip">Drag to rotate</span>
                  <span className="chip">Click to inspect</span>
                  <span className="chip">← → switch</span>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* inspect mode UI */}
          <AnimatePresence>
            {inspect !== null && (
              <>
                <motion.div
                  key="hint"
                  className="inspect-hint"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                >
                  Drag to spin · Esc to hang it back
                </motion.div>
                <motion.button
                  key="close"
                  className="close"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  onClick={() => handleInspect(null)}
                >
                  Close ✕
                </motion.button>
              </>
            )}
          </AnimatePresence>

          {/* left / right */}
          <motion.div className="controls" style={{ opacity: chrome }}>
            <button className="round" aria-label="Previous artwork" onClick={() => step(-1)}>
              ←
            </button>
            <button className="round" aria-label="Next artwork" onClick={() => step(1)}>
              →
            </button>
          </motion.div>

          {/* contact */}
          <motion.div
            className="contact"
            style={{ opacity: contactOpacity, pointerEvents: atEnd ? "auto" : "none" }}
          >
            <a className="mail" href={`mailto:${OWNER.email}`}>
              {OWNER.email}
            </a>
            <div className="links">
              {OWNER.socials.map((s) => (
                <a key={s.label} href={s.href} target="_blank" rel="noreferrer">
                  {s.label}
                </a>
              ))}
              <button onClick={() => scrollToEdge("top")}>Back to start ↑</button>
            </div>
          </motion.div>
        </div>
      </div>
    </>
  );
}