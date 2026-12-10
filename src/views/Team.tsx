"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, Code, Database, ShieldCheck, Crown, EnvelopeSimple, type Icon } from "@phosphor-icons/react";

const fadeUp = { hidden: { opacity: 0, y: 24 }, visible: { opacity: 1, y: 0 } };
const stagger = { visible: { transition: { staggerChildren: 0.08 } } };

type Member = {
  name: string;
  initials: string;
  role: string;
  lead?: boolean;
  icon: Icon;
  /** Background of the initials circle. */
  color: string;
  about: string;
  skills: string[];
};

const MEMBERS: Member[] = [
  {
    name: "Tshewang Dorji",
    initials: "TD",
    role: "Team leader · Frontend developer",
    lead: true,
    icon: Code,
    color: "linear-gradient(135deg, #ffb606, #ff6b00)",
    about: "Leads Nexora and the plan for Lop-rig, and builds everything learners see and use: the pages, the course player and the learner area.",
    skills: ["Team lead", "Next.js", "React", "UI design"],
  },
  {
    name: "Thinley Norbu",
    initials: "TN",
    role: "Backend developer",
    icon: Database,
    color: "linear-gradient(135deg, #1d4f91, #10213a)",
    about: "Builds the server side Lop-rig runs on: accounts and sign-in, courses and lessons, payments, certificates and the API behind them.",
    skills: ["Django", "REST API", "Databases", "Payments"],
  },
  {
    name: "Yeshey Ngedup",
    initials: "YN",
    role: "Cyber security manager",
    icon: ShieldCheck,
    color: "linear-gradient(135deg, #1f9d6b, #0f5c3f)",
    about: "Looks after Lop-rig's overall security: how accounts and passwords are protected, how payments and videos are kept safe, and checking the platform for weaknesses.",
    skills: ["Security", "Access control", "Data protection", "Reviews"],
  },
];

function MemberCard({ m }: { m: Member }) {
  return (
    <motion.li
      variants={fadeUp}
      className={`relative flex flex-col h-full p-8 bg-white rounded-3xl border transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_24px_48px_-24px_rgba(16,33,58,0.35)] ${
        m.lead ? "border-gold shadow-[0_18px_40px_-24px_rgba(255,182,6,0.7)]" : "border-line hover:border-[#1d4f91]"
      }`}
    >
      {m.lead && (
        <span className="absolute top-6 right-6 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gold-soft text-gold-dark text-[0.7rem] font-bold uppercase tracking-wider">
          <Crown size={13} weight="fill" /> Team leader
        </span>
      )}

      <span
        aria-hidden="true"
        className="w-20 h-20 rounded-full flex items-center justify-center text-white font-display text-2xl font-bold tracking-wide ring-4 ring-white shadow-[0_10px_24px_-10px_rgba(16,33,58,0.5)]"
        style={{ background: m.color }}
      >
        {m.initials}
      </span>

      <h3 className="font-display text-2xl font-semibold text-ink-strong mt-6">{m.name}</h3>
      <p className="flex items-center gap-2 text-sm font-semibold text-[#1d4f91] mt-1.5">
        <m.icon size={17} weight="bold" className="flex-shrink-0" /> {m.role}
      </p>
      <p className="text-ink-muted text-[0.95rem] leading-relaxed mt-4">{m.about}</p>

      <ul className="list-none p-0 m-0 mt-auto pt-6 flex flex-wrap gap-2" aria-label={`${m.name}'s areas`}>
        {m.skills.map((s) => (
          <li key={s} className="px-3 py-1 rounded-full bg-[#f3f5f9] border border-[#e3e8f0] text-xs font-semibold text-ink">
            {s}
          </li>
        ))}
      </ul>
    </motion.li>
  );
}

export default function Team() {
  return (
    <main className="overflow-x-hidden w-full max-w-full">
      {/* Who we are */}
      <section className="relative px-5 sm:px-8 lg:px-16 pt-36 pb-16 md:pb-20 bg-white aw-gold-wash overflow-hidden">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
          className="relative max-w-[1180px] mx-auto"
        >
          <p className="text-[0.7rem] font-bold uppercase tracking-[0.2em] text-gold-dark mb-4">Our team · Nexora</p>
          <h1 className="font-display text-4xl md:text-6xl tracking-tighter font-semibold text-ink-strong max-w-3xl leading-[1.05]">
            The three people behind Lop-rig
          </h1>
          <p className="text-ink-muted text-lg leading-relaxed max-w-[620px] mt-6">
            We are Nexora, a team of three who designed, built and look after Lop-rig, from the pages you
            learn on to the servers and security behind them.
          </p>
        </motion.div>
      </section>

      {/* Members */}
      <section className="px-5 sm:px-8 lg:px-16 pb-24 md:pb-32 bg-white">
        <motion.ul
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-60px" }}
          variants={stagger}
          className="max-w-[1180px] mx-auto list-none p-0 m-0 grid grid-cols-1 md:grid-cols-3 gap-6"
        >
          {MEMBERS.map((m) => <MemberCard key={m.name} m={m} />)}
        </motion.ul>
      </section>

      {/* Why we built it */}
      <section className="py-24 md:py-32 px-5 sm:px-8 lg:px-16 bg-ink-strong relative overflow-hidden aw-grain">
        <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_0%,rgba(255,182,6,0.14)_0%,transparent_60%)]" />
        <div className="relative max-w-[860px] mx-auto text-center">
          <p className="text-xs font-bold text-gold tracking-widest uppercase">Why we built it</p>
          <p className="font-display text-[clamp(1.5rem,3vw,2.4rem)] leading-[1.3] tracking-tight font-medium text-white mt-6">
            We wanted good, practical courses to reach every learner in Bhutan, wherever they live, and
            a platform we could be proud to build ourselves.
          </p>
        </div>
      </section>

      {/* Security and contact */}
      <section className="py-24 md:py-32 px-5 sm:px-8 lg:px-16 bg-bg-soft">
        <div className="max-w-[1180px] mx-auto grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="p-8 md:p-10 bg-white rounded-3xl border border-line">
            <ShieldCheck size={32} weight="bold" className="text-[#1f9d6b]" />
            <h2 className="font-display text-2xl font-semibold text-ink-strong mt-5">Found a security problem?</h2>
            <p className="text-ink-muted leading-relaxed mt-3">
              Please tell us privately before sharing it anywhere else. Our security manager will look into it
              and get back to you.
            </p>
            <Link href="/help#contact" className="inline-flex items-center gap-2 mt-6 text-sm font-bold text-[#1d4f91] no-underline hover:underline">
              <EnvelopeSimple size={16} weight="bold" /> Report it to us
            </Link>
          </div>
          <div className="p-8 md:p-10 bg-white rounded-3xl border border-line flex flex-col">
            <Code size={32} weight="bold" className="text-gold-dark" />
            <h2 className="font-display text-2xl font-semibold text-ink-strong mt-5">Start learning with us</h2>
            <p className="text-ink-muted leading-relaxed mt-3">
              Every course, lesson and certificate on Lop-rig runs on what the three of us built. Pick a course
              and see it for yourself.
            </p>
            <Link href="/courses" className="btn btn-primary btn-md mt-6 self-start">
              Explore courses <ArrowRight size={14} weight="bold" />
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
