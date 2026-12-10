"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { animate, motion, useMotionValue, useMotionValueEvent, useReducedMotion, useSpring, useTransform, type MotionValue } from "framer-motion";
import {
  Pencil, Book, Trophy, Clock, Lock, Shield, SignOut, Camera, ChartPieSlice, EnvelopeSimple, CalendarBlank,
  UserCircle, User, ShieldCheck, ArrowsClockwise, ChalkboardTeacher, Check, Play, IdentificationBadge,
} from "@phosphor-icons/react";
import { Great_Vibes } from "next/font/google";
import { useAuth } from "@/context/AuthContext";
import { useEnrollment } from "@/context/EnrollmentContext";
import { useToast } from "@/context/ToastContext";
import ViewableAvatar from "@/components/ViewableAvatar";
import ChangePasswordForm from "@/components/ChangePasswordForm";
import ConfirmDialog from "@/components/ConfirmDialog";
import LearnerHero, { HeroStat } from "@/components/learner/LearnerHero";
import { durationToHours } from "@/lib/mappers";
import { api, errorMessage } from "@/lib/api";

// The handwritten issuer's line on the back of the ID card.
const script = Great_Vibes({ weight: "400", subsets: ["latin"], display: "swap" });

const fadeUp = { hidden: { opacity: 0, y: 24 }, visible: { opacity: 1, y: 0 } };
const stagger = { visible: { transition: { staggerChildren: 0.05 } } };

const PHOTO_TYPES = ["image/png", "image/jpeg", "image/webp"];
const PHOTO_MAX_MB = 3;
const NAME_MAX = 150;
const BIO_MAX = 600;
const HEADLINE_MAX = 150;
const ROLE_LABEL: Record<string, string> = { STUDENT: "Student", TEACHER: "Teacher", ADMIN: "Admin" };
// Shown on the back of the badge; the same inbox as the Help centre.
const SUPPORT_EMAIL = process.env.NEXT_PUBLIC_SUPPORT_EMAIL || "loprig26@gmail.com";

const inputClass =
  "w-full px-4 py-3.5 bg-[#f7f9fc] border-2 border-[#e3e8f0] rounded-xl text-sm text-ink-strong focus:border-[#1d4f91] focus:bg-white focus:outline-none transition-colors";
const card = "bg-white border border-[#e3e8f0] rounded-2xl";

/*
 * The ID card is drawn on a fixed 398 × 592 sheet (the printed card's size), so the artwork in
 * /brand/idcard lines up with the text, then scaled down to fit the holder.
 */
const CARD_W = 398;
const CARD_H = 592;
const CARD_SCALE = 304 / CARD_W;
const NAVY = "#1c384c";

/** One face of the card: the artwork behind, everything else placed on the 398 × 592 sheet. */
function CardSheet({ art, children }: { art: "front" | "back"; children: ReactNode }) {
  return (
    <div className="relative overflow-hidden rounded-[18px]" style={{ width: CARD_W * CARD_SCALE, height: CARD_H * CARD_SCALE }}>
      <div
        className="absolute left-0 top-0 origin-top-left"
        style={{
          width: CARD_W, height: CARD_H, transform: `scale(${CARD_SCALE})`, color: NAVY,
          fontFamily: "var(--font-poppins), system-ui, sans-serif",
          background: `#fff url(/brand/idcard/${art}-bg.svg) center / cover no-repeat`,
        }}
      >
        {children}
      </div>
    </div>
  );
}

/** The yellow progress ring on the card's light panel. */
function CardRing({ value, children }: { value: number; children: ReactNode }) {
  return (
    <span className="relative block w-[76px] h-[76px]">
      <svg viewBox="0 0 80 80" fill="none" strokeWidth="9" className="w-full h-full -rotate-90" aria-hidden="true">
        <circle cx="40" cy="40" r="35.5" stroke="#dbe3ef" />
        <circle cx="40" cy="40" r="35.5" stroke="#ffd600" strokeLinecap="round" pathLength="100" strokeDasharray={`${clamp(value, 0, 100)} 100`} />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center">{children}</span>
    </span>
  );
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const deg = (rad: number) => (rad * 180) / Math.PI;

/** How far below the hanging point the straps meet the clip, when the badge is at rest. */
const STRAP = 165;

/**
 * The lanyard: two straps from the top of the window (behind the navbar) down to wherever the
 * card is now, so they stretch and turn as the card is pulled. `rise` is how far below the top of
 * the window the badge column starts. The front strap carries the white Lop-rig wordmark near the
 * card, the back one is in shade, and a buckle sits just above the clip. Drawn around x = 0.
 */
function Straps({ x, y, rise, clear }: { x: MotionValue<number>; y: MotionValue<number>; rise: MotionValue<number>; clear: MotionValue<number> }) {
  const id = useId().replace(/:/g, "");
  const [at, setAt] = useState({ x: 0, y: 0, rise: 0, clear: -Infinity });
  useMotionValueEvent(x, "change", (v) => setAt((p) => ({ ...p, x: v })));
  useMotionValueEvent(y, "change", (v) => setAt((p) => ({ ...p, y: v })));
  useMotionValueEvent(rise, "change", (v) => setAt((p) => ({ ...p, rise: v })));
  useMotionValueEvent(clear, "change", (v) => setAt((p) => ({ ...p, clear: v })));

  const top = -at.rise;
  const cx = at.x;
  const cy = Math.max(60, STRAP + at.y);
  // The front strap's middle line carries the wordmark, a little above the buckle; the whole
  // lanyard's middle line places the buckle.
  const fx = cx - 11 + 43;
  const fy = cy - top;
  const along = Math.hypot(fx, fy);
  const logoT = clamp(1 - 150 / along, 0.3, 0.9);
  const logoAt = { x: -43 + fx * logoT, y: top + fy * logoT };
  const buckleT = (cy - 19 - top) / (cy - top);
  // Faint down to where the header's text ends (so every word stays readable), then solid; always
  // solid for the last stretch above the buckle.
  const fadeFrom = Math.min(Math.max(at.clear, top), cy - 55);
  const fadeTo = fadeFrom + 30;

  return (
    <svg
      aria-hidden="true"
      width="1"
      height="1"
      className="absolute left-1/2 top-0 overflow-visible pointer-events-none z-10 drop-shadow-[0_6px_8px_rgba(16,33,58,0.25)]"
    >
      <defs>
        <linearGradient id={`${id}s`} gradientUnits="userSpaceOnUse" x1="0" y1={top} x2={cx} y2={cy}>
          <stop offset="0%" stopColor="#0b3a6e" />
          <stop offset="100%" stopColor={NAVY} />
        </linearGradient>
        <linearGradient id={`${id}f`} gradientUnits="userSpaceOnUse" x1="0" y1={fadeFrom} x2="0" y2={fadeTo}>
          <stop offset="0%" stopColor="#fff" stopOpacity="0.2" />
          <stop offset="100%" stopColor="#fff" stopOpacity="1" />
        </linearGradient>
        <mask id={`${id}m`} maskUnits="userSpaceOnUse" x="-2000" y={top - 10} width="4000" height={cy - top + 60}>
          <rect x="-2000" y={top - 10} width="4000" height={cy - top + 60} fill={`url(#${id}f)`} />
        </mask>
      </defs>

      <g mask={`url(#${id}m)`}>
        <polygon points={`20,${top} 66,${top} ${cx + 22},${cy} ${cx},${cy}`} fill={`url(#${id}s)`} />
        <polygon points={`20,${top} 66,${top} ${cx + 22},${cy} ${cx},${cy}`} fill="#0a1424" opacity="0.3" />
        <polygon points={`-66,${top} -20,${top} ${cx},${cy} ${cx - 22},${cy}`} fill={`url(#${id}s)`} />
        <line x1="-63" y1={top} x2={cx - 19.5} y2={cy} stroke="#fff" strokeOpacity="0.3" strokeDasharray="3 3" />
        <line x1="-23" y1={top} x2={cx - 2.5} y2={cy} stroke="#fff" strokeOpacity="0.3" strokeDasharray="3 3" />
        {along > 140 && (
          <image
            href="/brand/loprig-logo-white.png"
            width="108"
            height="30"
            x="-54"
            y="-15"
            transform={`translate(${logoAt.x} ${logoAt.y}) rotate(${deg(Math.atan2(fy, fx))})`}
          />
        )}
      </g>

      <g transform={`translate(${cx * buckleT} ${cy - 19}) rotate(${-deg(Math.atan2(cx, cy - top))})`}>
        <rect x="-28" y="-10" width="56" height="20" rx="4" fill="#15181d" />
        <rect x="-24" y="-7" width="48" height="3.5" rx="1.75" fill="#ffffff" opacity="0.2" />
        <rect x="-20" y="0" width="40" height="5" rx="1.5" fill="#000" opacity="0.5" />
      </g>
    </svg>
  );
}

/**
 * The hardware between the lanyard and the holder, like a real one: the strap folded through a
 * polished D-ring, a swivel, and a lobster clasp with its spring gate and trigger, whose tip goes
 * through the holder's slot.
 */
function Clip() {
  const id = useId().replace(/:/g, "");
  const metal = `url(#${id}m)`;
  return (
    <svg viewBox="0 0 64 128" className="relative z-10 w-16 h-32 -mb-5 drop-shadow-[0_2px_2px_rgba(16,33,58,0.35)]" aria-hidden="true">
      <defs>
        {/* Rounded polished steel: dark edges, a bright band down the middle. */}
        <linearGradient id={`${id}m`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#5f6874" />
          <stop offset="30%" stopColor="#eef1f5" />
          <stop offset="48%" stopColor="#ffffff" />
          <stop offset="62%" stopColor="#aab3be" />
          <stop offset="100%" stopColor="#5a636e" />
        </linearGradient>
        <linearGradient id={`${id}t`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ff8a1f" />
          <stop offset="100%" stopColor="#e85d00" />
        </linearGradient>
        {/* The clasp's opening, cut out of its body. */}
        <mask id={`${id}h`}>
          <rect width="64" height="128" fill="#fff" />
          <path d="M32 58 C37.5 60 38.5 73 36 85 C35 89.5 33.5 92 32 93 C30.5 92 29 89.5 28 85 C25.5 73 26.5 60 32 58 Z" fill="#000" />
        </mask>
      </defs>

      {/* D-ring, with the strap folded over its top bar. */}
      <path d="M17 11 L17 15 Q17 27 32 27 Q47 27 47 15 L47 11" fill="none" stroke={metal} strokeWidth="4.5" strokeLinecap="round" />
      <rect x="16" y="0" width="32" height="15" rx="2.5" fill={`url(#${id}t)`} />
      <rect x="16" y="11" width="32" height="4" rx="2" fill="#000" opacity="0.18" />

      {/* Swivel: an eye and a barrel. */}
      <circle cx="32" cy="31.5" r="4.5" fill="none" stroke={metal} strokeWidth="3" />
      <rect x="27" y="35" width="10" height="12" rx="2.5" fill={metal} stroke="#4b535e" strokeWidth="0.6" />
      <line x1="27.5" y1="41" x2="36.5" y2="41" stroke="#4b535e" strokeWidth="0.8" opacity="0.6" />

      {/* Lobster clasp body. */}
      <path
        d="M32 47 C45 49.5 48 72 43 89 C41 97 36.5 103 32 105 C27.5 103 23 97 21 89 C16 72 19 49.5 32 47 Z"
        fill={metal}
        stroke="#4b535e"
        strokeWidth="0.8"
        mask={`url(#${id}h)`}
      />
      {/* Spring gate on the left, and the trigger on the right. */}
      <rect x="22.5" y="62" width="3.6" height="22" rx="1.8" fill="#dfe4ea" stroke="#4b535e" strokeWidth="0.6" />
      <path d="M43 62 L49 64.5 L49 73 L43 75.5 Z" fill={metal} stroke="#4b535e" strokeWidth="0.7" strokeLinejoin="round" />
      <line x1="45" y1="66" x2="45" y2="72" stroke="#4b535e" strokeWidth="0.6" opacity="0.6" />
      {/* Highlight along the body. */}
      <path d="M24.5 58 C23 70 23.5 82 26 90" stroke="#fff" strokeWidth="1.4" strokeLinecap="round" fill="none" opacity="0.75" />

      {/* Tip through the holder's slot. */}
      <rect x="29.5" y="100" width="5" height="28" rx="2.5" fill={metal} stroke="#4b535e" strokeWidth="0.6" />
    </svg>
  );
}

/**
 * An ID badge hanging from the band above, which behaves like a real one. Hold it and it follows
 * the cursor anywhere, the lanyard stretching after it and the card hanging along the straps; let
 * go and it springs smoothly home, carrying the release speed into a soft sway. Pointing at it
 * tilts it a little, and a tap (not a drag) turns it over to show the back. It stays put, front
 * side up, while `still` (e.g. editing); people who ask for less motion get no swing.
 */
function HangingBadge({ children, back, still = false }: { children: ReactNode; back: ReactNode; still?: boolean }) {
  const reduceMotion = useReducedMotion();
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  // How far below the navbar the badge column starts; the straps reach up that far.
  const rise = useMotionValue(0);
  // Where the header's text ends, measured from the top of the column; the straps stay faint above it.
  const clear = useMotionValue(-Infinity);
  const column = useRef<HTMLElement>(null);
  // The card hangs along the line from the top of the straps to its clip.
  const hang = useTransform([x, y, rise], ([vx, vy, r]: number[]) => clamp(-deg(Math.atan2(vx, Math.max(60, r + STRAP + vy))), -50, 50));
  const tiltX = useSpring(0, { stiffness: 160, damping: 20 });
  const tiltY = useSpring(0, { stiffness: 160, damping: 20 });
  const [held, setHeld] = useState(false);
  const [touch, setTouch] = useState(false);
  const [flipped, setFlipped] = useState(false);
  const movable = !still && !reduceMotion;

  // Editing happens on the front.
  useEffect(() => {
    if (still) setFlipped(false);
  }, [still]);

  // A tap anywhere on the card turns it over, except on its own links and buttons.
  const flipOnTap = (e: MouseEvent | TouchEvent | PointerEvent) => {
    if (still || (e.target as Element | null)?.closest("a, button, input, textarea, label")) return;
    setFlipped((f) => !f);
  };

  useEffect(() => {
    setTouch(window.matchMedia("(pointer: coarse)").matches);
  }, []);

  // Keep the straps hanging from the navbar's bottom edge as the page scrolls (the column is
  // sticky on wide screens), resizes, or changes height above the badge (stats loading, fonts
  // swapping in, editing). They start a few pixels under the bar so no gap shows.
  useEffect(() => {
    let frame = 0;
    const measure = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        if (!column.current) return;
        const columnTop = column.current.getBoundingClientRect().top;
        const navBottom = document.querySelector("[data-site-nav]")?.getBoundingClientRect().bottom ?? 0;
        rise.set(Math.max(0, columnTop - navBottom + 4));
        const textBottom = document.querySelector("[data-hero-content]")?.getBoundingClientRect().bottom;
        clear.set(textBottom === undefined ? -Infinity : textBottom - columnTop + 12);
      });
    };
    measure();
    const resized = new ResizeObserver(measure);
    resized.observe(document.body);
    window.addEventListener("scroll", measure, { passive: true });
    window.addEventListener("resize", measure);
    return () => {
      cancelAnimationFrame(frame);
      resized.disconnect();
      window.removeEventListener("scroll", measure);
      window.removeEventListener("resize", measure);
    };
  }, [rise, clear]);

  // Hung up with a small swing when the page opens.
  useEffect(() => {
    if (reduceMotion) return;
    x.jump(-46);
    const anim = animate(x, 0, { type: "spring", stiffness: 70, damping: 9 });
    return () => anim.stop();
  }, [reduceMotion, x]);

  const goHome = () => {
    // Soft springs: it keeps the release speed, eases back and sways gently before it settles.
    animate(x, 0, { type: "spring", stiffness: 85, damping: 10, mass: 1 });
    animate(y, 0, { type: "spring", stiffness: 95, damping: 14, mass: 1 });
  };

  const lean = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!movable || held || e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    tiltY.set(clamp(((e.clientX - r.left) / r.width - 0.5) * 16, -8, 8));
    tiltX.set(clamp(-((e.clientY - r.top) / r.height - 0.5) * 12, -6, 6));
  };
  const unlean = () => {
    tiltX.set(0);
    tiltY.set(0);
  };

  return (
    // The still outer box holds the hanging point; the straps and the card move inside it.
    // Its own layer at 1, under the header's text and tiles (2), so the lanyard runs behind them
    // on every screen size; while held, the badge comes to the front so it never slides under them.
    <aside ref={column} className="relative -mt-10 lg:-mt-[165px] lg:sticky lg:top-24 lg:-translate-x-10" style={{ paddingTop: STRAP, zIndex: held ? 30 : 1 }}>
      <Straps x={x} y={y} rise={rise} clear={clear} />
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.6, delay: 0.1 }}
        drag={movable ? (touch ? "x" : true) : false}
        dragMomentum={false}
        dragElastic={0.18}
        dragConstraints={{ left: -280, right: 280, top: -150, bottom: 260 }}
        onDragStart={() => { setHeld(true); unlean(); }}
        onDragEnd={() => { setHeld(false); goHome(); }}
        onPointerMove={lean}
        onPointerLeave={unlean}
        onTap={flipOnTap}
        style={{
          x, y, rotate: hang, rotateX: tiltX, rotateY: tiltY,
          transformOrigin: "50% 0%", transformPerspective: 900,
          touchAction: touch ? "pan-y" : "none",
        }}
        className={`relative z-20 flex flex-col items-center ${movable ? (held ? "cursor-grabbing select-none" : "cursor-grab") : ""}`}
      >
        <Clip />
        <div className="relative w-[320px] max-w-full">
          {/* Both faces sit back to back in the same holder and turn over together. */}
          <motion.div
            className="relative w-full"
            style={{ transformStyle: "preserve-3d", transformPerspective: 1200 }}
            animate={{ rotateY: flipped ? 180 : 0 }}
            transition={reduceMotion ? { duration: 0 } : { type: "spring", stiffness: 70, damping: 13, mass: 1 }}
          >
            <Holder hidden={flipped}>{children}</Holder>
            <div className="absolute inset-0" style={{ transform: "rotateY(180deg)", backfaceVisibility: "hidden", WebkitBackfaceVisibility: "hidden" }}>
              <Holder hidden={!flipped} fill>{back}</Holder>
            </div>
          </motion.div>
          {!still && (
            <button
              type="button"
              onClick={() => setFlipped((f) => !f)}
              aria-label={flipped ? "Show the front of the card" : "Show the back of the card"}
              aria-pressed={flipped}
              className="absolute right-4 bottom-4 z-30 w-8 h-8 rounded-full flex items-center justify-center bg-white/85 text-ink border-none shadow-md cursor-pointer hover:bg-white hover:text-[#1d4f91] transition-colors"
            >
              <ArrowsClockwise size={16} weight="bold" />
            </button>
          )}
        </div>
      </motion.div>
    </aside>
  );
}

/** The clear plastic holder with its punched slot and shine; one per side of the card. */
function Holder({ children, hidden, fill = false }: { children: ReactNode; hidden: boolean; fill?: boolean }) {
  return (
    <div
      aria-hidden={hidden || undefined}
      style={{ backfaceVisibility: "hidden", WebkitBackfaceVisibility: "hidden", pointerEvents: hidden ? "none" : undefined }}
      className={`relative w-full rounded-[24px] p-2 bg-white/80 backdrop-blur-sm border border-[#d7dee8] shadow-[0_26px_50px_-22px_rgba(28,56,76,0.55),0_3px_10px_rgba(28,56,76,0.10)] ${fill ? "h-full" : ""}`}
    >
      {/* The slot, where the clip goes through. */}
      <span aria-hidden="true" className="absolute left-1/2 -translate-x-1/2 top-[14px] w-[50px] h-[10px] rounded-full bg-[#e9edf4] shadow-[inset_0_2px_3px_rgba(28,56,76,0.45),0_1px_0_rgba(255,255,255,0.7)] z-20" />
      {/* Shine across the plastic. */}
      <span aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-[24px] z-20 bg-[linear-gradient(118deg,rgba(255,255,255,0.35)_0%,rgba(255,255,255,0.06)_26%,rgba(255,255,255,0)_40%)]" />
      {children}
    </div>
  );
}

const CARD_RULES = [
  "This card and account are personal.",
  "Progress belongs to the card holder.",
  "Questions? Write to the Lop-rig team.",
];

/** A white tick in an orange dot, for the card rules. */
function Tick() {
  return (
    <span className="flex-none grid place-items-center w-[23px] h-[23px] rounded-full bg-[#ff5a00] text-white">
      <Check size={13} weight="bold" />
    </span>
  );
}

/** The back of the badge: the Lop-rig header, card rules, how to reach the team, and the issuer's line. */
function CardBack({ name, role, since, contact }: { name: string; role: string; since: string; contact: string }) {
  return (
    <CardSheet art="back">
      <img src="/brand/idcard/mark-ondark.png" alt="" className="absolute left-[31px] top-[36px] w-[96px] h-auto" />
      <i aria-hidden="true" className="absolute left-[147px] top-[42px] w-[1.5px] h-[52px] bg-white/80" />
      <p className="absolute left-[170px] top-[45px] m-0 leading-[30px] text-white text-[25px] font-bold tracking-[0.035em] uppercase whitespace-nowrap">Lop-rig</p>
      <p className="absolute left-[170px] top-[76px] m-0 leading-[14px] text-white/90 text-[11px] font-medium tracking-[0.34em] uppercase whitespace-nowrap">Learning platform</p>

      <p className="absolute left-[54px] top-[158px] m-0 w-[290px] h-[33px] flex items-center justify-center rounded-full text-white text-[16.5px] font-bold tracking-[0.02em] uppercase" style={{ background: NAVY }}>
        Terms and conditions
      </p>
      <ul className="absolute left-[40px] top-[202px] w-[330px] m-0 p-0 list-none flex flex-col gap-1">
        {CARD_RULES.map((rule) => (
          <li key={rule} className="flex items-center gap-3 min-h-[23px] text-[14.5px] font-medium leading-tight"><Tick />{rule}</li>
        ))}
      </ul>

      <i aria-hidden="true" className="absolute left-[39px] top-[296px] w-[320px] h-[1.5px] opacity-85" style={{ background: NAVY }} />

      <div className="absolute left-[60px] top-[313px] w-[300px] flex items-center gap-4">
        <span className="flex-none grid place-items-center w-[37px] h-[37px] rounded-full text-white" style={{ background: NAVY }}>
          <EnvelopeSimple size={18} weight="bold" />
        </span>
        <span className="min-w-0 truncate text-[17px] font-semibold">{contact}</span>
      </div>
      <div className="absolute left-[60px] top-[360px] w-[300px] flex items-start gap-4">
        <span className="flex-none grid place-items-center w-[37px] h-[37px] rounded-full text-white" style={{ background: NAVY }}>
          <IdentificationBadge size={19} weight="bold" />
        </span>
        <span className="min-w-0 text-[15px] font-medium leading-[19px]">
          <span className="block truncate font-semibold">{name}</span>
          {role} · since {since}
        </span>
      </div>

      <p className={`${script.className} absolute left-[100px] top-[408px] w-[220px] m-0 text-center text-[38px] leading-[46px] text-[#003f9a] -rotate-[4deg]`} aria-hidden="true">Lop-rig</p>
      <i aria-hidden="true" className="absolute left-[110px] top-[458px] w-[200px] h-[1.5px] opacity-85" style={{ background: NAVY }} />
      <p className="absolute left-[110px] top-[465px] w-[200px] m-0 text-center text-[14.5px] font-medium leading-5">Issued by the Lop-rig team</p>
    </CardSheet>
  );
}

function formatDate(iso: string | null, opts: Intl.DateTimeFormatOptions) {
  return iso ? new Date(iso).toLocaleDateString("en-GB", opts) : "";
}

export default function Profile() {
  const { user, updateProfile, refreshUser, logout, logoutEverywhere } = useAuth();
  const { enrolledCourses, getProgress } = useEnrollment();
  const { push } = useToast();
  const router = useRouter();

  // Nothing changes until "Save changes": the form and the photo are drafts while editing.
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ name: "", bio: "", headline: "" });
  const [photo, setPhoto] = useState<File | null>(null);
  const [photoRemoved, setPhotoRemoved] = useState(false);
  const [photoPreview, setPhotoPreview] = useState("");
  const [saving, setSaving] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);
  const [confirm, setConfirm] = useState<"logout" | "everywhere" | null>(null);
  const [busy, setBusy] = useState(false);
  const photoInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!photo) return setPhotoPreview("");
    const url = URL.createObjectURL(photo);
    setPhotoPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [photo]);

  if (!user) return null;

  const isStudent = user.role === "STUDENT";
  const completed = enrolledCourses.filter((c) => getProgress(c.id) === 100).length;
  const totalHours = enrolledCourses.reduce((sum, c) => sum + durationToHours(c.duration), 0);
  const overallCompletion = enrolledCourses.length
    ? Math.round(enrolledCourses.reduce((sum, c) => sum + getProgress(c.id), 0) / enrolledCourses.length)
    : 0;

  // A Google picture links to googleusercontent.com; an uploaded photo lives on our server.
  const hasOwnPhoto = Boolean(user.avatar) && !user.avatar.includes("googleusercontent.com");
  const googlePicture = hasOwnPhoto ? "" : user.avatar;
  const shownAvatar = photoPreview || (photoRemoved ? googlePicture : user.avatar);

  const name = form.name.trim();
  const bio = form.bio.trim();
  const headline = form.headline.trim();
  // Teachers also have a headline, shown under their name on every course.
  const isTeacher = user.role === "TEACHER";
  const textChanged = name !== user.name || bio !== (user.bio || "") || (isTeacher && headline !== (user.headline || ""));
  const photoChanged = Boolean(photo) || photoRemoved;
  const dirty = textChanged || photoChanged;
  const canSave = dirty && name.length > 0 && !saving;
  const memberSince = formatDate(user.joined, { month: "long", year: "numeric" });

  const startEditing = () => {
    setForm({ name: user.name, bio: user.bio || "", headline: user.headline || "" });
    setPhoto(null);
    setPhotoRemoved(false);
    setEditing(true);
  };

  const cancel = () => {
    setPhoto(null);
    setPhotoRemoved(false);
    setEditing(false);
  };

  const pickPhoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = ""; // choosing the same file again should still work
    if (!file) return;
    if (!PHOTO_TYPES.includes(file.type)) return push("Please choose a PNG, JPG or WebP image.", "error");
    if (file.size > PHOTO_MAX_MB * 1024 * 1024) return push(`That photo is too large. The limit is ${PHOTO_MAX_MB} MB.`, "error");
    setPhoto(file);
    setPhotoRemoved(false);
  };

  const removePhoto = () => {
    if (photo) return setPhoto(null); // undo the photo picked in this edit
    setPhotoRemoved(true);
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSave) return;
    setSaving(true);
    try {
      if (textChanged) {
        const res = await updateProfile(isTeacher ? { name, bio, headline } : { name, bio });
        if (!res.ok) throw new Error(res.error);
      }
      if (photo) {
        const body = new FormData();
        body.append("image", photo);
        await api("/users/me/avatar/", { method: "POST", body });
      } else if (photoRemoved) {
        await api("/users/me/avatar/", { method: "DELETE" });
      }
      if (photoChanged) await refreshUser();
      setPhoto(null);
      setPhotoRemoved(false);
      setEditing(false);
      push("Profile saved", "success");
    } catch (err) {
      push(errorMessage(err), "error");
    } finally {
      setSaving(false);
    }
  };

  const confirmLogout = async () => {
    setBusy(true);
    await logout();
    setBusy(false);
    setConfirm(null);
    router.push("/");
  };

  const confirmEverywhere = async () => {
    setBusy(true);
    const res = await logoutEverywhere();
    setBusy(false);
    setConfirm(null);
    if (!res.ok) return push(res.error, "error");
    push("You've been signed out on all devices.", "success");
    router.push("/login");
  };

  const passwordNote = !user.hasPassword
    ? "You sign in with Google. Set a password to also log in with your email."
    : user.passwordChangedAt
      ? `Last changed ${formatDate(user.passwordChangedAt, { day: "numeric", month: "long", year: "numeric" })}`
      : "Set when your account was created";

  return (
    <main className="overflow-x-clip w-full max-w-full bg-[#f3f5f9] pb-24 md:pb-32">
      <LearnerHero
        overlap
        eyebrow="Your profile"
        title={user.name}
        subtitle={`${ROLE_LABEL[user.role] ?? "Member"} · member since ${memberSince}`}
      >
        {isStudent && (
          <motion.ul initial="hidden" animate="visible" variants={stagger} className="grid grid-cols-2 lg:grid-cols-4 gap-3 mt-10 list-none p-0">
            <motion.li variants={fadeUp}><HeroStat icon={Book} value={enrolledCourses.length} label="Courses enrolled" /></motion.li>
            <motion.li variants={fadeUp}><HeroStat icon={Trophy} value={completed} label="Completed" /></motion.li>
            <motion.li variants={fadeUp}><HeroStat icon={Clock} value={`${totalHours ? totalHours.toFixed(0) : 0}h`} label="Of lessons" /></motion.li>
            <motion.li variants={fadeUp}><HeroStat icon={ChartPieSlice} value={`${overallCompletion}%`} label="Overall progress" /></motion.li>
          </motion.ul>
        )}
      </LearnerHero>

      <div className="relative box-content max-w-[1180px] mx-auto px-5 sm:px-8 lg:px-16 -mt-12 grid grid-cols-1 lg:grid-cols-[320px_1fr] gap-6 items-start">
        {/* Who they are */}
        <HangingBadge
          still={editing}
          back={<CardBack name={user.name} role={ROLE_LABEL[user.role] ?? "Member"} since={memberSince} contact={SUPPORT_EMAIL} />}
        >
          <CardSheet art="front">
            <img src="/brand/idcard/lockup-vertical.png" alt="Lop-rig" className="absolute left-[28px] top-[22px] w-[104px] h-auto" />

            <div className="absolute left-[126px] top-[88px]">
              <ViewableAvatar name={editing ? name || user.name : user.name} src={shownAvatar} color={user.avatarColor} className="w-[148px] h-[148px] text-6xl">
                {editing && (
                  <button
                    type="button"
                    onClick={() => photoInput.current?.click()}
                    disabled={saving}
                    className="absolute bottom-2 right-2 w-12 h-12 rounded-full flex items-center justify-center bg-[#1c384c] text-[#ffd600] border-[3px] border-white shadow-md hover:bg-black transition-colors cursor-pointer disabled:opacity-50"
                    aria-label={shownAvatar ? "Change photo" : "Add photo"}
                  >
                    <Camera size={22} weight="fill" />
                  </button>
                )}
              </ViewableAvatar>
            </div>

            <h2 className="absolute left-[24px] top-[264px] w-[374px] m-0 text-center text-[32px] leading-[38px] font-bold tracking-[-0.01em] truncate">
              {editing ? name || user.name : user.name}
            </h2>

            <span className="absolute left-[114px] top-[307px] w-[196px] h-[36px] flex items-center justify-center gap-2.5 rounded-full bg-[#ffd600] shadow-[0_6px_14px_-8px_rgba(255,150,0,0.9)] text-[18px] font-bold tracking-[0.06em] uppercase">
              <User size={19} weight="fill" /> {ROLE_LABEL[user.role] ?? "Member"}
            </span>

            {/* The light panel: progress for students, the portal for staff, photo controls while editing. */}
            <div className="absolute left-[55px] top-[351px] w-[315px] h-[86px] rounded-[22px] bg-[#e9f0fc] flex items-center gap-4 pl-2 pr-4">
              {editing ? (
                <div className="flex-1 flex flex-col items-center gap-1.5 text-center">
                  <input ref={photoInput} type="file" accept={PHOTO_TYPES.join(",")} onChange={pickPhoto} className="sr-only" aria-label="Choose a profile photo" />
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => photoInput.current?.click()}
                      disabled={saving}
                      className="inline-flex items-center gap-2 h-[34px] px-4 rounded-full text-white text-[14.5px] font-medium border-none cursor-pointer disabled:opacity-50"
                      style={{ background: NAVY }}
                    >
                      <Camera size={16} weight="bold" /> {shownAvatar ? "Change photo" : "Add photo"}
                    </button>
                    {(photo || (hasOwnPhoto && !photoRemoved)) && (
                      <button type="button" onClick={removePhoto} disabled={saving} className="text-[14px] font-semibold text-[#1c384c]/70 hover:text-red-dark bg-transparent border-none px-2 cursor-pointer disabled:opacity-50">
                        Remove
                      </button>
                    )}
                  </div>
                  <p className="m-0 text-[12.5px] text-[#1c384c]/70">
                    {photo ? "New photo (not saved yet)" : photoRemoved ? "Photo will be removed when you save" : `PNG, JPG or WebP, up to ${PHOTO_MAX_MB} MB`}
                  </p>
                </div>
              ) : (
                <>
                  <span role="img" aria-label={isStudent ? `${overallCompletion}% overall completion` : `${ROLE_LABEL[user.role] ?? "Staff"} account`}>
                    <CardRing value={isStudent ? overallCompletion : 100}>
                      {isStudent ? (
                        <b className="text-[26px] font-bold tracking-[-0.02em] leading-none">
                          {overallCompletion}<small className="text-[12px] font-semibold opacity-70 ml-px">%</small>
                        </b>
                      ) : user.role === "TEACHER" ? <ChalkboardTeacher size={28} weight="bold" /> : <ShieldCheck size={28} weight="bold" />}
                    </CardRing>
                  </span>
                  <i aria-hidden="true" className="w-[2px] h-[60px] flex-none" style={{ background: NAVY }} />
                  <div className="flex flex-col gap-1.5 min-w-0">
                    <span className="text-[15.5px] leading-5 font-semibold uppercase tracking-[0.01em] whitespace-nowrap">
                      {isStudent ? "Overall progress" : user.role === "TEACHER" ? "Teacher portal" : "Admin portal"}
                    </span>
                    <Link
                      href={isStudent ? "/my-learning" : user.role === "TEACHER" ? "/teach" : "/admin"}
                      className="flex items-center justify-between gap-3 h-[34px] pl-4 pr-3.5 rounded-full text-white text-[14.5px] font-medium no-underline whitespace-nowrap transition-transform hover:-translate-y-px"
                      style={{ background: NAVY }}
                    >
                      {isStudent ? "Go to My Learning" : "Open the portal"} <Play size={12} weight="fill" />
                    </Link>
                  </div>
                </>
              )}
            </div>

            <ul className="absolute left-[45px] top-[447px] w-[330px] m-0 p-0 list-none flex flex-col gap-1 text-[15.5px] font-medium leading-[22px]">
              <li className="flex items-center gap-3.5 min-w-0">
                <EnvelopeSimple size={20} weight="fill" className="flex-none" /> <span className="truncate">{user.email}</span>
              </li>
              <li className="flex items-center gap-3.5">
                <CalendarBlank size={20} weight="fill" className="flex-none" /> Member since {memberSince}
              </li>
            </ul>
          </CardSheet>
        </HangingBadge>

        <div className="flex flex-col gap-6 lg:pt-16">
          {/* Account info */}
          <section className={`${card} overflow-hidden ${editing ? "!border-gold" : ""}`}>
            <header className="flex items-center justify-between gap-4 px-6 pt-5 pb-4 border-b border-[#eef1f6]">
              <h3 className="flex items-center gap-3 font-display text-lg font-semibold text-ink-strong">
                <UserCircle size={24} weight="bold" className="text-ink flex-shrink-0" />
                Account information
              </h3>
              {!editing && (
                <button type="button" onClick={startEditing} className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#1d4f91] bg-transparent border-none cursor-pointer hover:text-ink-strong">
                  <Pencil size={13} weight="bold" /> Edit
                </button>
              )}
            </header>

            <div className="p-6">
              {editing ? (
                <form onSubmit={save} className="flex flex-col gap-5" noValidate>
                  <div className="flex flex-col gap-2">
                    <label htmlFor="profile-name" className="text-xs font-bold text-ink-strong uppercase tracking-wider">Display name</label>
                    <input
                      id="profile-name"
                      value={form.name}
                      maxLength={NAME_MAX}
                      autoFocus
                      onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                      aria-invalid={!name}
                      aria-describedby={!name ? "profile-name-error" : undefined}
                      className={inputClass}
                    />
                    {!name && <p id="profile-name-error" role="alert" className="text-xs text-red-dark">Your name can&apos;t be empty.</p>}
                  </div>
                  <div className="flex flex-col gap-1">
                    <span className="text-xs font-bold text-ink-muted uppercase tracking-wider">Email</span>
                    <span className="text-sm font-medium text-ink-strong break-all">{user.email}</span>
                    <span className="text-xs text-ink-muted">Your login email can&apos;t be changed here.</span>
                  </div>
                  {isTeacher && (
                    <div className="flex flex-col gap-2">
                      <div className="flex items-center justify-between">
                        <label htmlFor="profile-headline" className="text-xs font-bold text-ink-strong uppercase tracking-wider">Headline</label>
                        <span className="text-xs text-ink-muted tabular-nums">{form.headline.length}/{HEADLINE_MAX}</span>
                      </div>
                      <input
                        id="profile-headline"
                        value={form.headline}
                        maxLength={HEADLINE_MAX}
                        placeholder="What you teach, or where"
                        onChange={(e) => setForm((f) => ({ ...f, headline: e.target.value }))}
                        className={inputClass}
                      />
                      <span className="text-xs text-ink-muted">Shown under your name on every course, e.g. &ldquo;Instructor of Gyalpozhing College&rdquo;.</span>
                    </div>
                  )}
                  <div className="flex flex-col gap-2">
                    <div className="flex items-center justify-between">
                      <label htmlFor="profile-bio" className="text-xs font-bold text-ink-strong uppercase tracking-wider">Bio</label>
                      <span className="text-xs text-ink-muted tabular-nums">{form.bio.length}/{BIO_MAX}</span>
                    </div>
                    <textarea
                      id="profile-bio"
                      rows={4}
                      value={form.bio}
                      maxLength={BIO_MAX}
                      placeholder="A line or two about you"
                      onChange={(e) => setForm((f) => ({ ...f, bio: e.target.value }))}
                      className={`${inputClass} resize-none`}
                    />
                  </div>
                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <button type="submit" disabled={!canSave} className="btn btn-md btn-primary disabled:opacity-50 disabled:cursor-not-allowed">
                      {saving ? "Saving…" : "Save changes"}
                    </button>
                    <button type="button" onClick={cancel} disabled={saving} className="btn btn-md btn-outline-neutral disabled:opacity-50">
                      Cancel
                    </button>
                    {!dirty && <span className="text-xs text-ink-muted">No changes yet</span>}
                  </div>
                </form>
              ) : (
                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-5 m-0">
                  <div>
                    <dt className="text-xs font-bold text-ink-muted uppercase tracking-wider">Display name</dt>
                    <dd className="m-0 mt-1 text-sm font-medium text-ink-strong">{user.name}</dd>
                  </div>
                  <div className="min-w-0">
                    <dt className="text-xs font-bold text-ink-muted uppercase tracking-wider">Email</dt>
                    <dd className="m-0 mt-1 text-sm font-medium text-ink-strong break-all">{user.email}</dd>
                  </div>
                  {isTeacher && (
                    <div className="sm:col-span-2">
                      <dt className="text-xs font-bold text-ink-muted uppercase tracking-wider">Headline</dt>
                      <dd className="m-0 mt-1 text-sm font-medium text-ink-strong">{user.headline || <span className="font-normal text-ink-muted">No headline yet. Press Edit to add what you teach.</span>}</dd>
                    </div>
                  )}
                  <div className="sm:col-span-2">
                    <dt className="text-xs font-bold text-ink-muted uppercase tracking-wider">Bio</dt>
                    <dd className="m-0 mt-1 text-sm text-ink leading-relaxed whitespace-pre-line">{user.bio || <span className="text-ink-muted">No bio yet. Press Edit to add a line about you.</span>}</dd>
                  </div>
                </dl>
              )}
            </div>
          </section>

          {/* Security */}
          <section className={`${card} overflow-hidden`}>
            <header className="px-6 pt-5 pb-4 border-b border-[#eef1f6]">
              <h3 className="flex items-center gap-3 font-display text-lg font-semibold text-ink-strong">
                <Shield size={24} weight="bold" className="text-ink flex-shrink-0" />
                Security
              </h3>
            </header>
            <div className="p-6 flex flex-col gap-6">
              <div className="flex flex-col gap-5">
                <div className="flex flex-wrap items-center gap-4">
                  <span className="w-10 flex justify-center text-ink flex-shrink-0">
                    <Lock size={22} weight="bold" />
                  </span>
                  <div className="flex-1 min-w-[180px]">
                    <span className="block text-sm font-semibold text-ink-strong">Password</span>
                    <span className="text-xs text-ink-muted">{passwordNote}</span>
                  </div>
                  {user.hasPassword ? (
                    !changingPassword && (
                      <button type="button" onClick={() => setChangingPassword(true)} className="btn btn-sm btn-outline-neutral">
                        Change
                      </button>
                    )
                  ) : (
                    <Link href="/forgot-password" className="btn btn-sm btn-outline-neutral no-underline">Set a password</Link>
                  )}
                </div>
                {changingPassword && (
                  <div className="sm:pl-14">
                    <ChangePasswordForm onDone={() => setChangingPassword(false)} onCancel={() => setChangingPassword(false)} />
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-4 pt-6 border-t border-[#eef1f6]">
                <span className="w-10 flex justify-center text-ink flex-shrink-0">
                  <ShieldCheck size={22} weight="bold" />
                </span>
                <div className="flex-1 min-w-[180px]">
                  <span className="block text-sm font-semibold text-ink-strong">Signed-in devices</span>
                  <span className="text-xs text-ink-muted">Lost a phone or used a shared computer? Sign out everywhere.</span>
                </div>
                <button type="button" onClick={() => setConfirm("everywhere")} className="btn btn-sm btn-outline-neutral">
                  Sign out of all devices
                </button>
              </div>
            </div>
          </section>

          {/* Log out */}
          <section className={`${card} p-6 flex flex-wrap items-center gap-4 !border-red/25`}>
            <span className="w-10 flex justify-center text-red-dark flex-shrink-0">
              <SignOut size={24} weight="bold" />
            </span>
            <div className="flex-1 min-w-[200px]">
              <h3 className="text-base font-semibold text-ink-strong">Log out</h3>
              <p className="text-xs text-ink-muted mt-0.5">Leave Lop-rig on this device. Your courses and progress stay saved.</p>
            </div>
            <button
              type="button"
              onClick={() => setConfirm("logout")}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-red text-white text-sm font-bold border-none cursor-pointer hover:bg-red-dark transition-colors"
            >
              <SignOut size={16} weight="bold" /> Log out
            </button>
          </section>
        </div>
      </div>

      <ConfirmDialog
        open={confirm === "logout"}
        title="Log out of Lop-rig?"
        message="Are you sure you want to log out? You'll need your email and password (or Google) to come back in."
        confirmLabel="Log out"
        icon={<SignOut size={40} weight="bold" />}
        busy={busy}
        onConfirm={confirmLogout}
        onCancel={() => setConfirm(null)}
      />
      <ConfirmDialog
        open={confirm === "everywhere"}
        title="Sign out of every device?"
        message="This signs you out on all phones and computers, including this one."
        confirmLabel="Sign out all"
        icon={<ShieldCheck size={40} weight="bold" />}
        busy={busy}
        onConfirm={confirmEverywhere}
        onCancel={() => setConfirm(null)}
      />
    </main>
  );
}
