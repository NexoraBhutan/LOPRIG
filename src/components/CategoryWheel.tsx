"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  AnimatePresence, motion, useMotionValueEvent, useScroll, useSpring, useTransform, type MotionValue,
} from "framer-motion";
import { ArrowRight, CaretDown, CaretUp, Mouse } from "@phosphor-icons/react";
import type { Icon as PhosphorIcon } from "@phosphor-icons/react";
import { photo } from "@/lib/photos";

export interface WheelItem {
  id: string;
  title: string;
  count: number;
  Icon: PhosphorIcon;
}

// The cards' inner edge as a share of their outer edge.
const INNER = 0.6;
// Each card's share of the turn, and the gap between cards (degrees). About four cards are in view
// at once: the chosen one facing right, its neighbours above and below, and the next ones fading out.
const STEP = 50;
const GAP_DEG = 4;
// Cards further round than this fade away.
const VISIBLE_DEG = 112;
// How far the page scrolls (in screen heights) to bring the next card round.
const SCROLL_PER_ITEM = 0.32;

const rad = (deg: number) => (deg * Math.PI) / 180;

/**
 * The disc's title size: as large as the disc allows (smaller for long names, which wrap onto more
 * lines), but never so large that its longest word can't fit on one line, so words never split.
 */
function titleSize(title: string, disc: number, width: number) {
  const longestWord = Math.max(...title.split(/\s+/).map((w) => w.length));
  const byDisc = disc * (title.length > 18 ? 0.12 : 0.15);
  // Poppins Light averages about 0.6em per character.
  const byWord = width / (longestWord * 0.6);
  return Math.max(12, Math.min(44, byDisc, byWord));
}

/**
 * One card: a slice of a ring pointing right (centred on 0°) with softly rounded corners, as an SVG
 * path over a square of side 2R centred on the wheel.
 */
function cardPath(R: number) {
  const r = R * INNER, half = rad(STEP / 2 - GAP_DEG / 2), cr = Math.min(14, R * 0.035);
  const p = (rr: number, a: number) => `${(R + rr * Math.cos(a)).toFixed(2)} ${(R + rr * Math.sin(a)).toFixed(2)}`;
  const dO = cr / R, dI = cr / r;
  return [
    `M ${p(R - cr, -half)}`,
    `Q ${p(R, -half)} ${p(R, -half + dO)}`,
    `A ${R} ${R} 0 0 1 ${p(R, half - dO)}`,
    `Q ${p(R, half)} ${p(R - cr, half)}`,
    `L ${p(r + cr, half)}`,
    `Q ${p(r, half)} ${p(r, half - dI)}`,
    `A ${r} ${r} 0 0 0 ${p(r, -half + dI)}`,
    `Q ${p(r, -half)} ${p(r + cr, -half)}`,
    "Z",
  ].join(" ");
}

interface Geo { R: number; disc: number; cx: number; cy: number; labelLeft: number; labelWidth: number }

/** One category card, turned round the disc by the scroll position. */
function Card({ item, i, pos, active, geo, clip, onPick }: {
  item: WheelItem; i: number; pos: MotionValue<number>; active: boolean; geo: Geo; clip: string; onPick: (i: number) => void;
}) {
  const rotate = useTransform(pos, (v) => (i - v) * STEP);
  const opacity = useTransform(rotate, (a) => Math.max(0, Math.min(1, (VISIBLE_DEG - Math.abs(a)) / 22)));
  const visibility = useTransform(opacity, (o) => (o > 0.02 ? "visible" : "hidden"));
  const half = STEP / 2 - GAP_DEG / 2;
  return (
    <motion.div
      className="absolute"
      style={{ left: geo.cx - geo.R, top: geo.cy - geo.R, width: geo.R * 2, height: geo.R * 2, rotate, opacity, visibility }}
    >
      <Link
        href={`/categories/${item.id}`}
        aria-label={`${item.title}, ${item.count} course${item.count === 1 ? "" : "s"}`}
        aria-current={active ? "true" : undefined}
        onClick={(e) => { if (!active) { e.preventDefault(); onPick(i); } }}
        onFocus={() => !active && onPick(i)}
        className="group absolute inset-0 block no-underline focus-visible:outline-none"
        style={{ clipPath: clip }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={photo(`cat${item.id}`)}
          alt=""
          className={`absolute object-cover transition-[filter] duration-700 ${active ? "grayscale-0 brightness-90" : "grayscale brightness-[0.55] group-hover:brightness-75"}`}
          style={{
            left: `${50 + 50 * INNER * Math.cos(rad(half))}%`, right: 0,
            top: `${50 - 50 * Math.sin(rad(half))}%`, bottom: `${50 - 50 * Math.sin(rad(half))}%`,
          }}
        />
        <span className={`absolute inset-0 transition-colors duration-700 ${active ? "bg-black/20 group-focus-visible:bg-gold/25" : "bg-black/30"}`} />
        <span
          className="absolute flex flex-col items-center text-center text-white [text-shadow:0_2px_10px_rgba(0,0,0,0.8)]"
          style={{
            left: `${50 + 25 * (1 + INNER)}%`, top: "50%", width: `${50 * (1 - INNER) * 0.82}%`,
            transform: "translate(-50%, -50%)",
          }}
        >
          <item.Icon size={Math.max(20, geo.R * 0.055)} weight="bold" className={active ? "text-gold" : "text-white/85"} />
          <span className="mt-2 font-semibold leading-tight line-clamp-2" style={{ fontSize: Math.min(22, Math.max(12, geo.R * 0.036)) }}>
            {item.title}
          </span>
        </span>
      </Link>
    </motion.div>
  );
}

/**
 * Categories as a fan of photo cards around a white disc. Scrolling the page rolls the cards round;
 * the card facing right is the chosen one, named in the disc. Clicking (or tabbing to) another card
 * brings it round; clicking the chosen card opens the category.
 */
export default function CategoryWheel({ items }: { items: WheelItem[] }) {
  const n = items.length;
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
  useMotionValueEvent(position, "change", (v) => setActive(Math.min(n - 1, Math.max(0, Math.round(v)))));

  /** Scrolls the page so card i comes round to face right. */
  const goTo = (i: number) => {
    const el = outer.current;
    if (!el) return;
    const i2 = Math.min(n - 1, Math.max(0, i));
    const top = el.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: top + ((el.offsetHeight - window.innerHeight) * i2) / last, behavior: "smooth" });
  };

  // Sizes from the panel. The whole fan fits the panel's height, so its curves are complete. Where
  // there is room (tablets and up) the centre moves right until the whole disc shows, the cards
  // fanning round it; on phones it sits on the screen's left edge, as a half.
  let geo: Geo | null = null;
  if (size && n) {
    const { w, h } = size;
    const R = Math.max(140, Math.min(h / 2 - 8, w - 16));
    const disc = R * INNER - Math.max(8, R * 0.03);
    const cx = Math.max(0, Math.min(disc + 6, w - R - 12));
    // The label: the widest box that fits inside the visible part of the disc, at 0.55 of its radius
    // above and below the centre (where the disc is √(1 − 0.55²) ≈ 0.835 of its radius wide).
    const reach = disc * 0.835;
    const labelLeft = Math.max(14, cx - reach + 8);
    const labelWidth = cx + reach - 10 - labelLeft;
    geo = { R, disc, cx, cy: h / 2, labelLeft, labelWidth };
  }
  const clip = geo ? `path("${cardPath(geo.R)}")` : "none";
  const current = items[active];

  return (
    <div ref={outer} className="relative" style={{ height: `calc(100dvh + ${last * SCROLL_PER_ITEM * 100}vh)` }}>
      <div className="sticky top-0 h-[100dvh] pr-3 sm:px-6 lg:px-16 pt-[88px] pb-4 sm:pb-6 flex justify-center gap-12 xl:gap-20">
        {/* Wide screens: every category in a list beside the fan, the chosen one highlighted. */}
        <nav aria-label="Categories" className="hidden lg:flex flex-col justify-center flex-1 max-w-[420px] min-w-0">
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

        {/* Wide enough for the whole disc and the fan beside it, plus room for the step buttons. */}
        <div ref={panel} style={{ width: "min(100%, calc(82dvh - 70px))" }} className="relative h-full flex-shrink-0 overflow-hidden">
          {geo && (
            <>
              {items.map((item, i) => (
                <Card key={item.id} item={item} i={i} pos={smooth} active={i === active} geo={geo!} clip={clip} onPick={goTo} />
              ))}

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
                    <span className="block font-bold uppercase tracking-[0.25em] text-gold-dark text-[max(10px,calc(var(--u)*5.2))]">
                      {String(active + 1).padStart(2, "0")} / {String(n).padStart(2, "0")}
                    </span>
                    <h2
                      className="mt-[calc(var(--u)*3.5)] font-display font-light text-ink-strong leading-[1.12] [text-wrap:balance]"
                      style={{ fontSize: current ? titleSize(current.title, geo.disc, geo.labelWidth) : undefined }}
                    >
                      {current?.title}
                    </h2>
                    <span className="block mt-[calc(var(--u)*2.5)] text-ink-muted text-[max(11px,calc(var(--u)*6.4))]">
                      {current?.count} course{current?.count === 1 ? "" : "s"}
                    </span>
                    {current && (
                      <Link
                        href={`/categories/${current.id}`}
                        className="mt-[calc(var(--u)*5)] inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-gold text-ink-strong font-semibold no-underline hover:bg-gold-light transition-colors text-[max(11px,calc(var(--u)*6))] px-[calc(var(--u)*7)] py-[calc(var(--u)*3.4)]"
                      >
                        Explore courses <ArrowRight size={14} weight="bold" />
                      </Link>
                    )}
                  </motion.div>
                </AnimatePresence>
                <span className="block w-3/5 h-px bg-ink-strong/20" aria-hidden="true" />
              </div>
            </>
          )}

          {/* Step through the cards without scrolling. */}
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
