"use client";

import type { ReactNode } from "react";
import { motion } from "framer-motion";
import { Diamond, Fire } from "@phosphor-icons/react";

/**
 * The light band at the top of every signed-in learner page (Home, Courses, Categories, Help,
 * My Learning), so the logged-in area reads as the student's own space, not the public site.
 */
export default function LearnerHero({
  eyebrow,
  title,
  subtitle,
  aside,
  above,
  children,
  overlap = false,
}: {
  eyebrow: string;
  title: ReactNode;
  subtitle?: ReactNode;
  /** Shown on the right of the title (chips, a button). */
  aside?: ReactNode;
  /** Shown above the eyebrow (e.g. a breadcrumb). */
  above?: ReactNode;
  /** Shown under the title row (stat tiles, a search box). */
  children?: ReactNode;
  /** Leave extra room at the bottom for a card that overlaps the band. */
  overlap?: boolean;
}) {
  return (
    <section className={`relative bg-[#f3f5f9] text-ink-strong px-5 sm:px-8 lg:px-16 pt-32 md:pt-36 ${overlap ? "pb-24" : "pb-14"} overflow-hidden`}>
      {/* Soft shapes: a sun in the top-left corner, a peach and blue swell with a thin gold ring bottom-right, and a dot grid. */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="absolute -left-28 -top-28 w-64 h-64 md:w-80 md:h-80 rounded-full bg-[radial-gradient(circle_at_35%_35%,rgba(255,182,6,0.45),rgba(255,182,6,0.12)_70%)]" />
        <div className="absolute -left-20 bottom-[-9rem] w-72 h-72 rounded-full border border-white" />
        <div className="absolute -right-40 -bottom-56 w-[26rem] h-[26rem] md:w-[34rem] md:h-[34rem] rounded-full bg-[#f9d3ae]/70" />
        <div className="absolute -right-20 -bottom-40 w-56 h-56 md:w-72 md:h-72 rounded-full bg-gradient-to-br from-[#2c63a8] to-[#1d4f91]" />
        <div className="hidden md:block absolute -right-48 top-24 w-[36rem] h-[36rem] rounded-full border border-gold/70" />
        <div className="hidden lg:block absolute right-[14%] top-32 w-36 h-20 bg-[radial-gradient(circle,#dbe1ea_2.5px,transparent_3px)] bg-[length:24px_24px]" />
      </div>
      {/* Raised so anything hanging through the band (the Profile lanyard) passes behind the text. */}
      <div data-hero-content className="relative z-[2] max-w-[1180px] mx-auto">
        {above}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
          className="flex flex-col md:flex-row md:items-end justify-between gap-6"
        >
          <div className="min-w-0">
            <p className="text-[0.7rem] font-bold uppercase tracking-[0.2em] text-gold-dark mb-3">{eyebrow}</p>
            <h1 className="font-display text-3xl md:text-5xl tracking-tighter font-semibold text-ink-strong">{title}</h1>
            {subtitle && <p className="text-ink-muted mt-3 max-w-[600px] leading-relaxed">{subtitle}</p>}
          </div>
          {aside}
        </motion.div>
        {children}
      </div>
    </section>
  );
}

/** Streak and XP chips for the band's right side. */
export function StreakChips({ streak, xp }: { streak: number; xp: number }) {
  return (
    <div className="flex gap-3 flex-shrink-0">
      <span className="inline-flex items-center gap-2 bg-gold-soft text-gold-dark text-xs font-bold px-4 py-2 rounded-full border border-gold/30">
        <Fire size={15} weight="fill" /> {streak}-day streak
      </span>
      <span className="inline-flex items-center gap-2 bg-white text-ink-strong text-xs font-bold px-4 py-2 rounded-full border border-[#e3e8f0] shadow-[0_4px_14px_rgba(16,33,58,0.06)]">
        <Diamond size={14} weight="fill" /> {xp} XP
      </span>
    </div>
  );
}

/** A small stat tile for the band (icon, number, label). */
export function HeroStat({ icon: Icon, value, label }: { icon: typeof Fire; value: ReactNode; label: string }) {
  return (
    <div className="flex items-center gap-2.5 sm:gap-3 rounded-2xl bg-white/85 backdrop-blur-sm border border-[#e3e8f0] shadow-[0_8px_24px_rgba(16,33,58,0.06)] px-3 sm:px-4 py-3.5 min-w-0">
      <Icon size={24} weight="bold" className="text-gold-dark flex-shrink-0" />
      <span className="min-w-0">
        <strong className="block font-display text-2xl font-semibold leading-none truncate text-ink-strong">{value}</strong>
        {/* Labels wrap on narrow phones instead of being cut off. */}
        <span className="block text-xs text-ink-muted mt-1 leading-tight">{label}</span>
      </span>
    </div>
  );
}
