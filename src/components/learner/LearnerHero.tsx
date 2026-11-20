"use client";

import type { ReactNode } from "react";
import { motion } from "framer-motion";
import { Diamond, Fire } from "@phosphor-icons/react";

/**
 * The navy band at the top of every signed-in learner page (Home, Courses, Categories, Help,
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
    <section className={`relative bg-[#10213a] text-white px-5 sm:px-8 lg:px-16 pt-32 md:pt-36 ${overlap ? "pb-24" : "pb-14"} overflow-hidden`}>
      <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(ellipse_at_85%_0%,rgba(255,182,6,0.18)_0%,transparent_55%)]" />
      <div aria-hidden="true" className="absolute -left-24 -bottom-32 w-96 h-96 rounded-full bg-[#1d3a5f]/60 blur-3xl" />
      <div className="relative max-w-[1180px] mx-auto">
        {above}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
          className="flex flex-col md:flex-row md:items-end justify-between gap-6"
        >
          <div className="min-w-0">
            <p className="text-[0.7rem] font-bold uppercase tracking-[0.2em] text-gold mb-3">{eyebrow}</p>
            <h1 className="font-display text-3xl md:text-5xl tracking-tighter font-semibold text-white">{title}</h1>
            {subtitle && <p className="text-white/60 mt-3 max-w-[600px]">{subtitle}</p>}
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
      <span className="inline-flex items-center gap-2 bg-gold/15 text-gold text-xs font-bold px-4 py-2 rounded-full border border-gold/30">
        <Fire size={15} weight="fill" /> {streak}-day streak
      </span>
      <span className="inline-flex items-center gap-2 bg-white text-ink-strong text-xs font-bold px-4 py-2 rounded-full">
        <Diamond size={14} weight="fill" /> {xp} XP
      </span>
    </div>
  );
}

/** A small stat tile for the band (icon, number, label). */
export function HeroStat({ icon: Icon, value, label }: { icon: typeof Fire; value: ReactNode; label: string }) {
  return (
    <div className="flex items-center gap-2.5 sm:gap-3 rounded-2xl bg-white/[0.06] border border-white/10 px-3 sm:px-4 py-3.5 min-w-0">
      <Icon size={24} weight="bold" className="text-gold flex-shrink-0" />
      <span className="min-w-0">
        <strong className="block font-display text-2xl font-semibold leading-none truncate">{value}</strong>
        {/* Labels wrap on narrow phones instead of being cut off. */}
        <span className="block text-xs text-white/55 mt-1 leading-tight">{label}</span>
      </span>
    </div>
  );
}
