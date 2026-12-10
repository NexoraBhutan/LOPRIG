"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useMotionValueEvent, useScroll, useSpring, useTransform } from "framer-motion";
import { ArrowRight, CaretDown, CaretUp, Mouse } from "@phosphor-icons/react";
import type { Icon as PhosphorIcon } from "@phosphor-icons/react";
import { photo } from "@/lib/photos";

export interface WheelItem {
  id: string;
  title: string;
  count: number;
  Icon: PhosphorIcon;
}

// The ring's inner edge as a share of its outer edge, and the angle left empty between slices.
const INNER = 0.64;
const GAP_DEG = 1.4;
// How far the page scrolls (in screen heights) to turn the wheel by one slice.
const SCROLL_PER_ITEM = 0.32;

const rad = (deg: number) => (deg * Math.PI) / 180;

/**
 * The disc's title size: as large as the disc allows (smaller for long names, which wrap onto more
 * lines), but never so large that its longest word can't fit on one line, so words never split.
 */
function titleSize(title: string, disc: number, width: number) {
  const longestWord = Math.max(...title.split(/\s+/).map((w) => w.length));
  const byDisc = disc * (title.length > 18 ? 0.085 : 0.105);
  // Poppins Light averages about 0.6em per character.
  const byWord = width / (longestWord * 0.6);
  return Math.max(11, Math.min(30, byDisc, byWord));
}

/** One annular slice pointing right (centred on 0°), as a clip-path over a square the size of the wheel. */
function slicePath(step: number) {
  const half = step / 2 - GAP_DEG / 2;
  const pt = (r: number, a: number) => `${(50 + 50 * r * Math.cos(rad(a))).toFixed(3)}% ${(50 + 50 * r * Math.sin(rad(a))).toFixed(3)}%`;
  const arc = (r: number, from: number, to: number) => Array.from({ length: 13 }, (_, k) => pt(r, from + ((to - from) * k) / 12));
  return `polygon(${[...arc(1, -half, half), ...arc(INNER, half, -half)].join(",")})`;
}

/**
 * Categories as a wheel of photo slices around a dark disc. Scrolling the page turns the wheel; the
 * slice facing right is the chosen one, named in the disc. Clicking (or tabbing to) another slice
 * turns the wheel to it; clicking the chosen slice opens the category.
 */
export default function CategoryWheel({ items }: { items: WheelItem[] }) {
  const n = items.length;
  const step = 360 / Math.max(n, 1);
  const last = Math.max(n - 1, 1);

  const outer = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const [active, setActive] = useState(0);

  useEffect(() => {
    const el = panel.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setSize({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const { scrollYProgress } = useScroll({ target: outer, offset: ["start start", "end end"] });
  const position = useTransform(scrollYProgress, (p) => p * last);
  const smooth = useSpring(position, { stiffness: 140, damping: 26, mass: 0.4 });
  const rotate = useTransform(smooth, (v) => -v * step);
  useMotionValueEvent(position, "change", (v) => setActive(Math.min(n - 1, Math.max(0, Math.round(v)))));

  /** Scrolls the page so the wheel turns to slice i. */
  const goTo = (i: number) => {
    const el = outer.current;
    if (!el) return;
    const i2 = Math.min(n - 1, Math.max(0, i));
    const top = el.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: top + ((el.offsetHeight - window.innerHeight) * i2) / last, behavior: "smooth" });
  };

  // Sizes from the panel: the wheel's centre sits on the panel's left edge, so exactly the right half
  // shows, and the whole half fits the panel's height, so its top and bottom curves are complete.
  let geo = null;
  if (size && n) {
    const { w, h } = size;
    const R = Math.max(120, Math.min(h / 2 - 8, w - 16));
    const disc = R * INNER - Math.max(8, R * 0.025);
    // The label sits in the largest box that fits inside the half-disc: 0.7 of the radius across
    // (less a small margin from the flat edge) leaves 2·√(1 − 0.7²) ≈ 1.43 of it top to bottom.
    geo = { R, disc, cx: 0, cy: h / 2, labelLeft: disc * 0.08, labelWidth: disc * 0.62 };
  }

  const current = items[active];
  const half = step / 2 - GAP_DEG / 2;

  return (
    <div ref={outer} className="relative" style={{ height: `calc(100dvh + ${last * SCROLL_PER_ITEM * 100}vh)` }}>
      <div className="sticky top-0 h-[100dvh] pr-3 sm:px-6 lg:px-16 pt-[88px] pb-4 sm:pb-6 flex justify-center gap-12 xl:gap-20">
        {/* Wide screens: every category in a list beside the wheel, the chosen one highlighted. */}
        <nav aria-label="Categories" className="hidden lg:flex flex-col justify-center flex-1 max-w-[460px] min-w-0">
          <span className="text-xs font-bold uppercase tracking-[0.3em] text-gold-dark">Turn the wheel</span>
          <p className="mt-3 text-ink-muted leading-relaxed flex items-center gap-2">
            <Mouse size={18} className="flex-shrink-0" aria-hidden="true" /> Scroll, or pick a subject below, to bring it round.
          </p>
          <ol className="mt-7 flex flex-col">
            {items.map((item, i) => (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => goTo(i)}
                  className={`group w-full flex items-center gap-4 py-2 text-left bg-transparent border-none cursor-pointer transition-colors ${i === active ? "text-ink-strong" : "text-ink-muted hover:text-ink-strong"}`}
                >
                  <span className={`w-7 text-xs font-bold tabular-nums ${i === active ? "text-gold-dark" : "text-ink-muted/60"}`}>{String(i + 1).padStart(2, "0")}</span>
                  <span className={`flex-1 truncate transition-all ${i === active ? "font-semibold text-lg" : "text-[0.95rem]"}`}>{item.title}</span>
                  <span className={`h-px bg-gold transition-all duration-500 ${i === active ? "w-10" : "w-0"}`} aria-hidden="true" />
                </button>
              </li>
            ))}
          </ol>
        </nav>

        {/* As wide as the half-wheel (half the height) plus room for the step buttons. */}
        <div ref={panel} style={{ width: "min(100%, calc(50dvh + 16px))" }} className="relative h-full flex-shrink-0 overflow-hidden">
          {geo && (
            <>
              {/* The ring of slices, turned by scrolling. */}
              <motion.div
                className="absolute"
                style={{ left: geo.cx - geo.R, top: geo.cy - geo.R, width: geo.R * 2, height: geo.R * 2, rotate }}
              >
                {items.map((item, i) => {
                  const isActive = i === active;
                  // Where this slice points once the wheel settles (-180..180°, 0 = right). Labels on
                  // the left half are turned over so they never read upside down.
                  const angle = ((((i - active) * step) % 360) + 540) % 360 - 180;
                  const flip = Math.abs(angle) > 90;
                  return (
                    <Link
                      key={item.id}
                      href={`/categories/${item.id}`}
                      aria-label={`${item.title}, ${item.count} course${item.count === 1 ? "" : "s"}`}
                      aria-current={isActive ? "true" : undefined}
                      onClick={(e) => { if (!isActive) { e.preventDefault(); goTo(i); } }}
                      onFocus={() => !isActive && goTo(i)}
                      className="group absolute inset-0 block no-underline focus-visible:outline-none"
                      style={{ clipPath: slicePath(step), transform: `rotate(${i * step}deg)` }}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={photo(`cat${item.id}`)}
                        alt=""
                        className={`absolute object-cover transition-[filter] duration-700 ${isActive ? "grayscale-0 brightness-90" : "grayscale brightness-[0.55] group-hover:brightness-75"}`}
                        style={{
                          left: `${50 + 50 * INNER * Math.cos(rad(half))}%`, right: 0,
                          top: `${50 - 50 * Math.sin(rad(half))}%`, bottom: `${50 - 50 * Math.sin(rad(half))}%`,
                        }}
                      />
                      <span className={`absolute inset-0 transition-colors duration-700 ${isActive ? "bg-black/25 group-focus-visible:bg-gold/25" : "bg-black/30"}`} />
                      <span
                        className="absolute flex flex-col items-center text-center text-white transition-transform duration-500 [text-shadow:0_2px_10px_rgba(0,0,0,0.8)]"
                        style={{
                          left: `${50 + 25 * (1 + INNER)}%`, top: "50%", width: `${50 * (1 - INNER) * 0.8}%`,
                          transform: `translate(-50%, -50%) rotate(${flip ? 180 : 0}deg)`,
                        }}
                      >
                        <item.Icon size={Math.max(18, geo.R * 0.045)} weight="bold" className={isActive ? "text-gold" : "text-white/80"} />
                        <span className="mt-1.5 font-semibold leading-tight line-clamp-2" style={{ fontSize: Math.min(20, Math.max(11, geo.R * 0.03)) }}>
                          {item.title}
                        </span>
                      </span>
                    </Link>
                  );
                })}
              </motion.div>

              {/* The disc, naming the chosen category. */}
              <div
                className="absolute rounded-full bg-white border border-line shadow-[0_0_60px_rgba(16,24,40,0.14)] pointer-events-none"
                style={{ left: geo.cx - geo.disc, top: geo.cy - geo.disc, width: geo.disc * 2, height: geo.disc * 2 }}
              />
              {/* Every size here follows the disc's radius (u = 1% of it), so the label always fits inside. */}
              <div
                className="absolute -translate-y-1/2 flex flex-col items-center text-center"
                style={{ left: geo.labelLeft, top: geo.cy, width: geo.labelWidth, ["--u" as string]: `${geo.disc / 100}px` }}
                aria-live="polite"
              >
                <span className="block w-3/5 h-px bg-ink-strong/20" aria-hidden="true" />
                <AnimatePresence mode="wait">
                  <motion.div
                    key={current?.id}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -12 }}
                    transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                    className="w-full py-[calc(var(--u)*4.5)]"
                  >
                    <span className="block font-bold uppercase tracking-[0.25em] text-gold-dark text-[max(9px,calc(var(--u)*4.6))]">
                      {String(active + 1).padStart(2, "0")} / {String(n).padStart(2, "0")}
                    </span>
                    <h2
                      className="mt-[calc(var(--u)*3.5)] font-display font-light text-ink-strong leading-[1.15] [text-wrap:balance]"
                      style={{ fontSize: current ? titleSize(current.title, geo.disc, geo.labelWidth) : undefined }}
                    >
                      {current?.title}
                    </h2>
                    <span className="block mt-[calc(var(--u)*2.5)] text-ink-muted text-[max(10px,calc(var(--u)*5.6))]">
                      {current?.count} course{current?.count === 1 ? "" : "s"}
                    </span>
                    {current && (
                      <Link
                        href={`/categories/${current.id}`}
                        className="mt-[calc(var(--u)*5)] inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-gold text-ink-strong font-semibold no-underline hover:bg-gold-light transition-colors text-[max(10px,calc(var(--u)*5.4))] px-[calc(var(--u)*6)] py-[calc(var(--u)*3)]"
                      >
                        Explore courses <ArrowRight size={13} weight="bold" />
                      </Link>
                    )}
                  </motion.div>
                </AnimatePresence>
                <span className="block w-3/5 h-px bg-ink-strong/20" aria-hidden="true" />
              </div>
            </>
          )}

          {/* Step through the wheel without scrolling. */}
          <div className="absolute right-3 sm:right-5 bottom-3 sm:bottom-5 flex flex-col gap-2">
            {[
              { label: "Previous category", Icon: CaretUp, to: active - 1, off: active === 0 },
              { label: "Next category", Icon: CaretDown, to: active + 1, off: active === n - 1 },
            ].map(({ label, Icon, to, off }) => (
              <button
                key={label}
                type="button"
                aria-label={label}
                disabled={off}
                onClick={() => goTo(to)}
                className="w-11 h-11 rounded-full flex items-center justify-center bg-white text-ink-strong border border-line shadow-soft hover:bg-gold hover:text-ink-strong hover:border-gold disabled:opacity-30 disabled:pointer-events-none transition-colors cursor-pointer"
              >
                <Icon size={18} weight="bold" />
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
