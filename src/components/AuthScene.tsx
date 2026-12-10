"use client";

import { motion } from "framer-motion";

/** Fields on the white form panel. */
export const authInput =
  "w-full h-[52px] bg-white border border-line-strong rounded-xl text-[0.95rem] text-ink-strong placeholder:text-ink-muted focus:border-gold focus:outline-none transition-colors";
export const authLabel = "text-[0.8rem] font-bold text-ink-strong uppercase tracking-wider";
export const authIcon = "absolute left-4 top-1/2 -translate-y-1/2 text-ink-muted pointer-events-none";
/** Dark pill, the same height as the fields. */
export const authButton =
  "w-full h-[52px] inline-flex items-center justify-center gap-2.5 rounded-full bg-ink-strong border border-ink-strong text-white text-[0.95rem] font-semibold shadow-soft transition-colors hover:bg-black cursor-pointer";

/**
 * Login and sign-up: a photograph behind the page with the quote over it on the left (wide
 * screens); the form sits on a white panel on the right (full width on phones).
 */
export default function AuthScene({ quote, footer, children }: { quote: string; footer: string; children: React.ReactNode }) {
  return (
    <main className="relative min-h-[100dvh] w-full max-w-full overflow-hidden bg-ink-strong">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/auth-prayer-flags.png"
        alt=""
        aria-hidden="true"
        className="absolute inset-0 w-full h-full object-cover object-[30%_50%]"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/5 to-black/20" />

      <section className="relative min-h-[100dvh] grid grid-cols-1 lg:grid-cols-2">
        {/* Visual side */}
        <div className="hidden lg:flex flex-col justify-end p-16">
          <blockquote className="max-w-[420px]">
            <p className="font-display text-2xl leading-snug text-white font-medium">&ldquo;{quote}&rdquo;</p>
            <footer className="text-white/70 text-sm mt-5">{footer}</footer>
          </blockquote>
        </div>

        {/* Form side */}
        <motion.div
          initial={{ opacity: 0, x: 30 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
          className="flex items-center justify-center px-8 py-32 bg-white"
        >
          <div className="w-full max-w-[460px] text-ink">{children}</div>
        </motion.div>
      </section>
    </main>
  );
}
