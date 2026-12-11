"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion, useSpring } from "framer-motion";

// The photo (hero-bulb.png, 1679×937) split in two: the wall without the bulb, and the bulb alone,
// cut from columns 1215–1495 and rows 0–780. The cord hangs at column ~1350.
const PHOTO = { w: 1679, h: 937 };
const LAMP = { x: 1215, w: 280, h: 780, pivotX: 0.48 };
// Centre of the filament, as a share of the cut-out.
const FILAMENT = { x: 0.48, y: 0.76 };

// On for a while, off for a moment, then a flicker back to life (ms; true = lit). Short enough
// that it plays within the 8 seconds the slide is shown.
const CYCLE: [boolean, number][] = [[true, 2600], [false, 1300], [true, 90], [false, 110], [true, 70], [false, 220], [true, 2400]];

/**
 * The light bulb photo, brought to life: it swings gently from its cord, tilts in 3D towards the
 * mouse, and switches off and flickers back on. Fills its (relative) parent like object-cover would,
 * anchored at `x` (0 = left edge, 1 = right edge); `xWide` applies from 1024px up.
 */
export default function HeroBulb({ x = 0.82, xWide = 0 }: { x?: number; xWide?: number }) {
  const box = useRef<HTMLDivElement>(null);
  const [cover, setCover] = useState<{ left: number; top: number; w: number; h: number } | null>(null);
  const [lit, setLit] = useState(true);
  const still = useReducedMotion();
  const tiltX = useSpring(0, { stiffness: 60, damping: 14 });
  const tiltY = useSpring(0, { stiffness: 60, damping: 14 });

  // Size the photo like object-cover, so the bulb lands exactly where it is in the picture.
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => {
      const { width: W, height: H } = e.contentRect;
      const s = Math.max(W / PHOTO.w, H / PHOTO.h);
      const w = PHOTO.w * s, h = PHOTO.h * s;
      const ax = window.innerWidth >= 1024 ? xWide : x;
      setCover({ left: (W - w) * ax, top: (H - h) / 2, w, h });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [x, xWide]);

  // The light's on/off cycle.
  useEffect(() => {
    if (still) return;
    let i = 0, t: ReturnType<typeof setTimeout>;
    const next = () => {
      const [on, ms] = CYCLE[i];
      setLit(on);
      i = (i + 1) % CYCLE.length;
      t = setTimeout(next, ms);
    };
    t = setTimeout(next, 600);
    return () => clearTimeout(t);
  }, [still]);

  // Lean towards the mouse.
  useEffect(() => {
    if (still) return;
    const move = (e: MouseEvent) => {
      tiltY.set(((e.clientX / window.innerWidth) - 0.5) * 16);
      tiltX.set(-((e.clientY / window.innerHeight) - 0.5) * 8);
    };
    window.addEventListener("mousemove", move);
    return () => window.removeEventListener("mousemove", move);
  }, [still, tiltX, tiltY]);

  const lampStyle = cover && {
    left: (LAMP.x / PHOTO.w) * cover.w, top: 0,
    width: (LAMP.w / PHOTO.w) * cover.w, height: (LAMP.h / PHOTO.h) * cover.h,
  };

  return (
    <div ref={box} className="absolute inset-0 overflow-hidden" aria-hidden="true">
      {cover && lampStyle && (
        <div className="absolute" style={{ left: cover.left, top: cover.top, width: cover.w, height: cover.h }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/hero-bulb-bg.jpg" alt="" className="absolute inset-0 w-full h-full" />

          {/* Warm light thrown on the wall around the bulb. */}
          <div
            className="absolute rounded-full pointer-events-none transition-opacity duration-150"
            style={{
              left: lampStyle.left + lampStyle.width * FILAMENT.x - lampStyle.width * 2.2,
              top: lampStyle.height * FILAMENT.y - lampStyle.width * 2.2,
              width: lampStyle.width * 4.4, height: lampStyle.width * 4.4,
              background: "radial-gradient(circle, rgba(255,150,40,0.22) 0%, rgba(255,120,20,0.08) 35%, transparent 65%)",
              opacity: lit ? 1 : 0,
            }}
          />

          <div className="absolute" style={{ ...lampStyle, perspective: 900 }}>
            <motion.div
              className="absolute inset-0"
              style={{ transformOrigin: `${LAMP.pivotX * 100}% 0%`, rotateX: tiltX, rotateY: tiltY }}
              animate={still ? undefined : { rotate: [-2.4, 2.4] }}
              transition={{ duration: 3.4, ease: "easeInOut", repeat: Infinity, repeatType: "mirror" }}
            >
              {/* Off: the same bulb, dimmed. Lit: the photo as taken, faded in and out on top. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/hero-bulb-lamp.png" alt="" className="absolute inset-0 w-full h-full [filter:brightness(0.42)_saturate(0.55)]" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/hero-bulb-lamp.png"
                alt=""
                className="absolute inset-0 w-full h-full transition-opacity duration-150"
                style={{ opacity: lit ? 1 : 0 }}
              />
              {/* The filament's own glow. */}
              <div
                className="absolute rounded-full pointer-events-none mix-blend-screen transition-opacity duration-150"
                style={{
                  left: `${FILAMENT.x * 100}%`, top: `${FILAMENT.y * 100}%`,
                  width: "120%", aspectRatio: "1", transform: "translate(-50%, -50%)",
                  background: "radial-gradient(circle, rgba(255,190,90,0.55) 0%, rgba(255,140,30,0.18) 30%, transparent 62%)",
                  opacity: lit ? 1 : 0,
                }}
              />
            </motion.div>
          </div>
        </div>
      )}
    </div>
  );
}
