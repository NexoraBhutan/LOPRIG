"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight, Target, Users, BookOpen, PlayCircle, ChalkboardTeacher, Hammer, SealCheck,
  DeviceMobile, CreditCard, ChartLineUp, ChatCircleText,
} from "@phosphor-icons/react";
import { gsap, useGSAP } from "@/utils/gsap";

import { photo } from "@/lib/photos";
const VALUES = [
  { icon: Target, title: "Our mission", body: "Make high-quality, practical education reachable from anywhere in Bhutan, regardless of where a student lives." },
  { icon: Users, title: "Who we serve", body: "Students preparing for exams, professionals upskilling for their careers, and anyone curious to learn something new." },
  { icon: BookOpen, title: "How we teach", body: "Bite-sized video lessons, hands-on projects, and instructors who understand the Bhutanese context." },
] as const;

const SERVICES = [
  { icon: PlayCircle, title: "Video lessons", body: "Short, clear lessons you can pause, replay and download for offline study." },
  { icon: ChalkboardTeacher, title: "Bhutanese instructors", body: "Taught by people who know our schools, workplaces and examples." },
  { icon: Hammer, title: "Real projects", body: "Every course ends with something you build and can show." },
  { icon: SealCheck, title: "Verified certificates", body: "Proof of completion that anyone can check online." },
  { icon: DeviceMobile, title: "Learn anywhere", body: "Phone, laptop or tablet: your progress follows you." },
  { icon: CreditCard, title: "Local payments", body: "Pay for courses with the mobile banking you already use." },
  { icon: ChartLineUp, title: "Progress tracking", body: "See exactly how far you have come, lesson by lesson." },
  { icon: ChatCircleText, title: "Teacher feedback", body: "Ask questions on lessons and hear back from your teacher." },
] as const;

const STEPS = [
  { title: "Choose", body: "Pick a subject and a course that fits your goal." },
  { title: "Learn", body: "Work through short lessons at your own pace." },
  { title: "Build", body: "Put it into practice with a real project." },
  { title: "Get certified", body: "Finish and earn a certificate you can share." },
] as const;

const reveal = {
  initial: { opacity: 0, y: 30 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: "-80px" },
  transition: { duration: 0.7, ease: [0.16, 1, 0.3, 1] as const },
};
/** A light band opening each chapter: a huge numeral cut off by the band's bottom edge, and the chapter's name in gold. */
function ChapterBand({ n, title, sub, flip = false }: { n: string; title: string; sub: string; flip?: boolean }) {
  return (
    <div className="relative bg-bg-soft border-y border-line">
      <div className={`max-w-[1280px] mx-auto px-6 sm:px-8 lg:px-16 py-6 sm:py-8 flex items-center gap-6 sm:gap-10 ${flip ? "flex-row-reverse" : ""}`}>
        {/* The whole numeral, rising into view from behind its own edge as the band scrolls in. */}
        <span className="block overflow-hidden flex-shrink-0" aria-hidden="true">
          <motion.span
            initial={{ y: "100%" }}
            whileInView={{ y: 0 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
            className="block font-quote font-bold text-ink-strong leading-[0.9] tracking-tight select-none text-[clamp(5rem,15vw,13rem)]"
          >
            {n}
          </motion.span>
        </span>
        <div className={`min-w-0 ${flip ? "text-right" : ""}`}>
          <motion.p {...reveal} transition={{ ...reveal.transition, delay: 0.35 }} className="font-display font-semibold text-gold-dark text-base sm:text-xl">
            {title} —
          </motion.p>
          <motion.p {...reveal} transition={{ ...reveal.transition, delay: 0.5 }} className="mt-1 text-[0.7rem] sm:text-xs uppercase tracking-[0.2em] text-ink-muted">
            {sub}
          </motion.p>
        </div>
      </div>
    </div>
  );
}

/** A headline with a gold frame offset behind it, as in an editorial layout. */
function FramedTitle({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="relative inline-block font-display font-bold text-ink-strong leading-[1.05] tracking-tight text-[clamp(2.2rem,4.6vw,3.8rem)]">
      <span aria-hidden="true" className="absolute -left-4 sm:-left-6 -top-4 sm:-top-6 w-[62%] h-[calc(100%+2rem)] sm:h-[calc(100%+3rem)] border-2 border-gold" />
      <span className="relative">{children}</span>
    </h2>
  );
}



export default function About() {
  useGSAP(() => {
    const ctx = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>(".aw-scrub-word").forEach((word) => {
        gsap.fromTo(word, { opacity: 0.12 }, {
          opacity: 1, ease: "none",
          scrollTrigger: { trigger: ".aw-scrub-block", start: "top 78%", end: "bottom 45%", scrub: 0.6 },
        });
      });
      gsap.utils.toArray<HTMLElement>(".aw-scale-img").forEach((img) => {
        gsap.fromTo(img, { scale: 1.15 }, {
          scale: 1, ease: "none",
          scrollTrigger: { trigger: img, start: "top 92%", end: "top 40%", scrub: 0.8 },
        });
      });
    });
    return () => ctx.revert();
  }, []);

  return (
    <main className="overflow-x-hidden w-full max-w-full">

      {/* ATTENTION — Artistic Asymmetry: text left, imagery overlapping from bottom-right */}
      <section className="relative min-h-[96dvh] flex items-center px-8 lg:px-16 pt-36 pb-24 bg-white aw-gold-wash overflow-hidden">
        <div className="max-w-[1280px] mx-auto w-full grid grid-cols-1 lg:grid-cols-[1.1fr_0.9fr] gap-12 items-center relative">
          <motion.div
            initial={{ opacity: 0, x: -50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10"
          >
            <h1 className="aw-hero-h1 font-display text-ink-strong w-full max-w-5xl">
              Skills built for Bhutan&apos;s future
            </h1>
            <p className="text-ink-muted text-lg leading-relaxed max-w-[560px] mt-7">
              Lop-rig is an online learning platform built for Bhutanese students, professionals, and
              lifelong learners who want practical, affordable, and locally relevant education.
            </p>
            <div className="flex gap-4 flex-wrap mt-10">
              <Link href="/courses" className="btn btn-primary btn-lg">
                Explore Courses <ArrowRight size={14} weight="bold" />
              </Link>
              <Link href="/signup" className="btn btn-outline btn-lg">
                Join free
              </Link>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 60, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.9, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
            className="relative h-[420px] lg:h-[560px]"
          >
            <div className="absolute inset-x-8 inset-y-0 rounded-3xl overflow-hidden group">
              <img
                src="/his-majesty-about.png"
                alt="His Majesty The Druk Gyalpo, Jigme Khesar Namgyel Wangchuck"
                className="aw-scale-img w-full h-full object-cover object-[50%_20%] transition-transform duration-700 ease-out group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-ink-strong/15 to-transparent" />
            </div>
          </motion.div>
        </div>
      </section>

      {/* Four numbered chapters, each opened by a light band with a huge numeral. */}
      <div className="bg-white text-ink">
        {/* 01 — Our story */}
        <ChapterBand n="01" title="Our story" sub="Who we are, and why we started" />
        <section className="relative overflow-hidden px-6 sm:px-8 lg:px-16 py-20 md:py-28">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={photo("story")} alt="" aria-hidden="true" className="absolute inset-0 w-full h-full object-cover grayscale opacity-[0.12]" />
          <div className="absolute inset-0 bg-gradient-to-r from-white via-white/90 to-white/70" />
          <div className="relative max-w-[1280px] mx-auto grid grid-cols-1 lg:grid-cols-[1fr_1.1fr] gap-12 lg:gap-20 items-start">
            <motion.div {...reveal} className="pt-4 sm:pt-6 pl-4 sm:pl-6">
              <FramedTitle>Why<br />Lop&#8209;rig?</FramedTitle>
              <p className="mt-10 text-ink leading-relaxed max-w-[420px]">
                We believe learning should not depend on where you live. Lop-rig brings practical, affordable
                courses to every screen in Bhutan.
              </p>
            </motion.div>
            {/* The story, one paragraph after another. */}
            <div className="space-y-5 text-ink-muted leading-relaxed lg:pt-6">
              <motion.p {...reveal} transition={{ ...reveal.transition, delay: 0.2 }}>
                Lop-rig started with a simple idea: education in Bhutan should not be limited by geography. Whether you
                are a student in Thimphu, a teacher in Trashigang, or an entrepreneur in Punakha, the same quality of
                learning reaches your screen.
              </motion.p>
              <motion.p {...reveal} transition={{ ...reveal.transition, delay: 0.4 }}>
                Our courses are made with Bhutanese instructors and built around real work: short video lessons,
                hands-on projects and a certificate at the end that anyone can verify.
              </motion.p>
              <motion.p {...reveal} transition={{ ...reveal.transition, delay: 0.6 }}>
                We are growing one subject at a time, from programming and data to design, business and languages,
                guided by what learners across the Kingdom ask for next.
              </motion.p>
            </div>
          </div>
        </section>

        {/* 02 — What we offer */}
        <ChapterBand n="02" title="What we offer" sub="Everything you need to learn" flip />
        <section className="relative overflow-hidden px-6 sm:px-8 lg:px-16 py-20 md:py-28">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={photo("services")} alt="" aria-hidden="true" className="absolute inset-0 w-full h-full object-cover grayscale opacity-[0.12]" />
          <div className="absolute inset-0 bg-white/80" />
          <div className="relative max-w-[1280px] mx-auto">
            <motion.h2 {...reveal} className="text-center font-display font-bold text-ink-strong tracking-tight text-[clamp(2rem,4.2vw,3.4rem)]">
              Our services
            </motion.h2>
            <ul className="mt-14 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-8 gap-y-12 list-none p-0">
              {SERVICES.map((s, i) => (
                <motion.li key={s.title} {...reveal} transition={{ ...reveal.transition, delay: 0.1 + i * 0.1 }}>
                  <s.icon size={28} weight="duotone" className="text-gold-dark" />
                  <h3 className="mt-4 font-display font-semibold text-ink-strong text-lg leading-snug">{s.title}</h3>
                  <p className="mt-2 text-sm text-ink-muted leading-relaxed">{s.body}</p>
                </motion.li>
              ))}
            </ul>
          </div>
        </section>

        {/* 03 — How it works */}
        <ChapterBand n="03" title="How it works" sub="From first lesson to certificate" />
        <section className="relative overflow-hidden px-6 sm:px-8 lg:px-16 py-20 md:py-28">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={photo("method")} alt="" aria-hidden="true" className="absolute inset-0 w-full h-full object-cover grayscale opacity-[0.12]" />
          <div className="absolute inset-0 bg-gradient-to-l from-white via-white/90 to-white/70" />
          <div className="relative max-w-[1280px] mx-auto grid grid-cols-1 lg:grid-cols-[0.9fr_1.1fr] gap-14 lg:gap-20 items-center">
            <motion.div {...reveal} className="pt-4 sm:pt-6 pl-4 sm:pl-6">
              <FramedTitle>How do we<br />do it?</FramedTitle>
              <p className="mt-10 text-ink leading-relaxed max-w-[420px]">
                Four simple steps, the same for every course, so you always know what comes next.
              </p>
            </motion.div>
            <ol className="grid grid-cols-1 sm:grid-cols-2 gap-5 list-none p-0">
              {STEPS.map((s, i) => (
                <motion.li
                  key={s.title}
                  {...reveal}
                  transition={{ ...reveal.transition, delay: 0.15 + i * 0.15 }}
                  className="relative p-6 rounded-2xl bg-white border border-line shadow-soft hover:border-gold transition-colors"
                >
                  <span className="font-quote font-bold text-gold-dark text-4xl leading-none">{String(i + 1).padStart(2, "0")}</span>
                  <h3 className="mt-3 font-display font-semibold text-ink-strong text-lg">{s.title}</h3>
                  <p className="mt-1.5 text-sm text-ink-muted leading-relaxed">{s.body}</p>
                </motion.li>
              ))}
            </ol>
          </div>
        </section>

        {/* 04 — What we stand for */}
        <ChapterBand n="04" title="What we stand for" sub="Three commitments behind every course" flip />
        <section className="px-6 sm:px-8 lg:px-16 py-20 md:py-28">
          <div className="max-w-[1280px] mx-auto grid grid-cols-1 md:grid-cols-3 gap-px bg-line rounded-2xl overflow-hidden border border-line">
            {VALUES.map((v, i) => (
              <motion.div key={v.title} {...reveal} transition={{ ...reveal.transition, delay: 0.1 + i * 0.15 }} className="bg-white p-8 md:p-10">
                <v.icon size={30} weight="duotone" className="text-gold-dark" />
                <h3 className="mt-5 font-display font-semibold text-ink-strong text-xl">{v.title}</h3>
                <p className="mt-2.5 text-ink-muted leading-relaxed">{v.body}</p>
              </motion.div>
            ))}
          </div>
          <p className="text-center mt-14 text-xs font-bold text-gold-dark tracking-widest uppercase">A product by Nexora</p>
        </section>
      </div>

      {/* ACTION */}
      <section className="py-32 md:py-48 px-8 lg:px-16 bg-white">
        <div className="max-w-[1280px] mx-auto">
          <div className="py-24 md:py-32 px-8 rounded-3xl bg-ink-strong relative overflow-hidden aw-grain text-center">
            <div className="absolute inset-0">
              <img src={photo("callback")} alt="" aria-hidden="true" className="w-full h-full object-cover opacity-25 grayscale contrast-125" />
              <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_0%,rgba(255,182,6,0.22)_0%,transparent_60%),linear-gradient(to_bottom,rgba(26,26,26,0.55),rgba(26,26,26,0.85))]" />
            </div>
            <h2 className="font-display text-white font-bold tracking-tighter leading-[1.02] text-[clamp(2.2rem,5vw,4.2rem)] max-w-3xl mx-auto relative z-10">
              Have a question or some feedback?
            </h2>
            <p className="text-white/65 text-lg mt-6 mb-10 relative z-10">We read every message. Tell us what you would like to see next.</p>
            <Link href="/signup" className="btn btn-primary btn-lg relative z-10">
              Create an account <ArrowRight size={14} weight="bold" />
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}