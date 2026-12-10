"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight, Rocket, Certificate, Code, Palette,
  ChartLineUp, Globe, BookOpen, Lightbulb, CaretLeft, CaretRight, Pause, Play,
} from "@phosphor-icons/react";
import { testimonials, learningPaths } from "@/data/courses";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { useCatalog } from "@/context/CatalogContext";
import { gsap, useGSAP } from "@/utils/gsap";
import { api } from "@/lib/api";

import { photo } from "@/lib/photos";
import { Sheet as CertificateSheet, type CertificateData } from "@/views/CertificateView";

// The real certificate design, filled with example details, for the "get certified" step.
const SAMPLE_CERTIFICATE: CertificateData = {
  valid: true,
  code: "LR-SAMPLE",
  student_name: "Karma Wangmo",
  course: "sample",
  course_title: "Web Development Fundamentals",
  instructor_name: "Sonam Dorji",
  lessons_count: 24,
  duration: "6 hours",
  skills: ["HTML & CSS", "JavaScript basics", "Responsive layouts", "Publishing a website"],
  assessment: { average: 92, quizzes: 4 },
  issued_at: "2026-12-01T12:00:00Z",
};
const ICONS: Record<string, typeof Code> = {
  Code, Palette, ChartLineUp, Globe, BookOpen, Lightbulb,
  Bullhorn: Rocket, ShieldAlt: Certificate, Calculator: Code, Briefcase: BookOpen, Language: Globe, Rocket,
};

const FAQS = [
  { q: "Do I need any prior experience to start a course?", a: "No. Most Lop-rig courses are designed for absolute beginners, and each course page clearly lists any requirements before you enroll." },
  { q: "Can I access courses on my phone?", a: "Yes. Lop-rig works on desktop, tablet, and mobile, so you can learn from anywhere in Bhutan with an internet connection." },
  { q: "What payment methods are supported?", a: "Pay straight from your bank account through the RMA payment gateway, or scan Lop-rig's QR code with mBoB, mPAY, DK Bank or any Bhutanese bank app. Your course unlocks once the payment is checked." },
  { q: "Do I get a certificate after finishing a course?", a: "Yes, every course includes a certificate of completion once you finish 100% of the lessons." },
];

const MARQUEE = ["Web Development", "Data Science", "Digital Marketing", "Graphic Design", "Business", "Photography", "Language", "Finance"];

// Rotate between consistency, the King's words, and learning.
const HERO_SLIDES = ["Consistency: small steps, every day", "Words of His Majesty The King", "Build real skills"];
const CONSISTENCY_SLIDE = 0;
const KING_SLIDE = 1;
const LEARN_SLIDE = 2;
const HERO_SLIDE_MS = 8000;

const SCRUB_SENTENCE = "Learning should not depend on where you live. Lop-rig brings practical mentors, real projects, and verified certificates to every screen in Bhutan.";

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mq.matches);
    const handler = (e: MediaQueryListEvent) => setReduced(e.matches);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);

  return reduced;
}

export default function Home() {
  const { categories, getCourse } = useCatalog();
  const [openFaq, setOpenFaq] = useState(0);
  const [activeAccordion, setActiveAccordion] = useState(0);
  const [carouselIdx, setCarouselIdx] = useState(0);
  const [carouselPaused, setCarouselPaused] = useState(false);
  const [videoCount, setVideoCount] = useState<number | null>(null);
  const [videoCountUnavailable, setVideoCountUnavailable] = useState(false);
  const reducedMotion = usePrefersReducedMotion();
  const carouselInterval = useRef<ReturnType<typeof setInterval> | null>(null);
  const rootRef = useRef<HTMLElement>(null);
  // Hero slides swap on their own (and with the arrows); they pause while a keyboard user is inside.
  // (Not on hover: the hero fills the screen, so the mouse is almost always over it.)
  const [heroIdx, setHeroIdx] = useState(0);
  const [heroPaused, setHeroPaused] = useState(false);
  const { user } = useAuth();
  const router = useRouter();

  // This is the public landing page; signed-in students have their own home.
  useEffect(() => {
    if (user?.role === "STUDENT") router.replace("/dashboard");
  }, [user, router]);

  useEffect(() => {
    let cancelled = false;
    api<{ count: number }>("/video-count/")
      .then(({ count }) => {
        if (!cancelled) setVideoCount(count);
      })
      .catch(() => {
        if (!cancelled) setVideoCountUnavailable(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (heroPaused || reducedMotion) return;
    const timer = setInterval(() => setHeroIdx((i) => (i + 1) % HERO_SLIDES.length), HERO_SLIDE_MS);
    return () => clearInterval(timer);
  }, [heroPaused, reducedMotion]);

  useEffect(() => {
    if (carouselPaused || reducedMotion) {
      if (carouselInterval.current) clearInterval(carouselInterval.current);
      return;
    }
    carouselInterval.current = setInterval(() => setCarouselIdx((p) => (p + 1) % testimonials.length), 5000);
    return () => { if (carouselInterval.current) clearInterval(carouselInterval.current); };
  }, [carouselPaused, reducedMotion]);

  useGSAP(() => {
    if (reducedMotion) return;
    const ctx = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>(".aw-scrub-word").forEach((word) => {
        gsap.fromTo(word, { opacity: 0.12 }, {
          opacity: 1,
          ease: "none",
          scrollTrigger: { trigger: ".aw-scrub-block", start: "top 75%", end: "bottom 45%", scrub: 0.6 },
        });
      });

      gsap.utils.toArray<HTMLElement>(".aw-scale-img").forEach((img) => {
        gsap.fromTo(img, { scale: 1.15 }, {
          scale: 1, ease: "none",
          scrollTrigger: { trigger: img, start: "top 90%", end: "top 40%", scrub: 0.8 },
        });
        gsap.to(img, {
          opacity: 0.25, ease: "none",
          scrollTrigger: { trigger: img, start: "center 40%", end: "center top", scrub: 0.8 },
        });
      });
    }, rootRef);
    return () => ctx.revert();
  }, { scope: rootRef, dependencies: [reducedMotion] });

  return (
    <main ref={rootRef} className="overflow-x-hidden w-full max-w-full">

      {/* ATTENTION — Three rotating welcome slides. */}
      <section
        className="relative min-h-[100dvh] flex items-center justify-center px-12 sm:px-20 lg:px-24 pt-28 sm:pt-36 pb-24 sm:pb-28 overflow-hidden bg-ink-strong"
        aria-roledescription="carousel"
        aria-label="Welcome"
        onFocus={(e) => e.target.matches(":focus-visible") && setHeroPaused(true)}
        onBlur={() => setHeroPaused(false)}
      >
        <div className={`absolute inset-0 overflow-hidden transition-opacity duration-1000 ${heroIdx === LEARN_SLIDE ? "opacity-100" : "opacity-0"}`} aria-hidden="true">
          <img
            src="/hero-laptop-learning.jpg"
            alt=""
            className="w-full h-full object-cover object-[60%_center] grayscale contrast-125 brightness-[0.4] opacity-90"
          />
          <div className="absolute inset-0 aw-dark-wash" />
        </div>
        <div className={`absolute inset-0 overflow-hidden transition-opacity duration-1000 ${heroIdx === KING_SLIDE ? "opacity-100" : "opacity-0"}`} aria-hidden="true">
          {/* Warm glow from the photo's saffron and orange, spreading into the dark side behind the quote. */}
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_30%,rgba(255,154,31,0.18)_0%,transparent_65%)] lg:bg-[radial-gradient(ellipse_at_28%_50%,rgba(255,154,31,0.26)_0%,rgba(120,50,0,0.12)_45%,transparent_75%)]" />
        </div>
        {/* His Majesty's photograph, melting into the dark: on the left on wide screens, downwards on phones. */}
        <img
          src="/his-majesty-address.jpg"
          alt="His Majesty the King addressing the nation"
          className={`hm-photo transition-opacity duration-1000 ${heroIdx === KING_SLIDE ? "opacity-100" : "opacity-0"}`}
        />
        {/* Colour grade over the photo: warm saffron light that also tints the dark around it, so the two read as one. */}
        <div
          aria-hidden="true"
          className={`absolute inset-0 pointer-events-none mix-blend-soft-light transition-opacity duration-1000 bg-[radial-gradient(ellipse_at_50%_25%,rgba(255,170,60,0.55)_0%,transparent_60%)] lg:bg-[radial-gradient(ellipse_at_28%_40%,rgba(255,170,60,0.55)_0%,transparent_55%)] ${heroIdx === KING_SLIDE ? "opacity-100" : "opacity-0"}`}
        />
        <div
          aria-hidden="true"
          className={`absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-ink-strong/60 to-transparent pointer-events-none transition-opacity duration-1000 ${heroIdx === KING_SLIDE ? "opacity-100" : "opacity-0"}`}
        />

        <AnimatePresence mode="wait">
        {heroIdx === CONSISTENCY_SLIDE ? (
        <motion.div
          key="consistency"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
          className="absolute inset-0 z-10 overflow-hidden bg-[linear-gradient(#0a1324,#0f1b2d)]"
          role="group"
          aria-roledescription="slide"
          aria-label={`1 of ${HERO_SLIDES.length}`}
        >
          <img
            src="/hero-bulb.png"
            alt=""
            aria-hidden="true"
            className="absolute inset-0 w-full h-full object-cover object-[82%_center] lg:object-left"
          />
          {/* A soft pool of shade behind the words (and a darker floor), so they read clearly over the bulb's glow. */}
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_55%_50%_at_50%_52%,rgba(0,0,0,0.55),transparent_75%)] pointer-events-none" />
          <div className="absolute inset-x-0 bottom-0 h-[35%] bg-gradient-to-t from-black/70 to-transparent pointer-events-none" />

          {/* Everything as one group in the middle of the slide. Real text (not part of the picture), so it
              stays sharp and scales with the screen. */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }}
            className="absolute inset-0 flex flex-col items-center justify-center px-6 pt-24 pb-10 text-center [text-shadow:0_1px_3px_rgba(0,0,0,0.9),0_2px_24px_rgba(0,0,0,0.7)]"
          >
            <h1 className="font-quote font-semibold uppercase text-white leading-none whitespace-nowrap tracking-[0.03em] text-[clamp(2.1rem,min(10.5vw,12vh),7rem)]">
              Consistency
            </h1>
            <p className="font-quote italic text-[#f3cf86] mt-[0.35em] text-[clamp(1.15rem,min(4.2vw,4.8vh),2.5rem)] tracking-[0.02em]">
              Small steps. Every day.
            </p>

            <span className="flex items-center gap-3 my-[clamp(1.1rem,3.2vh,2rem)] [@media(max-height:520px)]:hidden" aria-hidden="true">
              <span className="w-12 h-px bg-gradient-to-r from-transparent to-gold/70" />
              <span className="w-1.5 h-1.5 rotate-45 bg-gold" />
              <span className="w-12 h-px bg-gradient-to-l from-transparent to-gold/70" />
            </span>

            {/* Hidden on very short screens (a phone turned sideways), where there is no room for it. */}
            <p className="max-w-[620px] text-white/90 text-[0.95rem] sm:text-lg leading-relaxed font-normal [text-wrap:balance] [@media(max-height:520px)]:hidden">
              <span className="sm:hidden">
                Every lesson is a stepping stone towards <span className="font-semibold text-gold-light">real skills</span> and a brighter future.
              </span>
              <span className="hidden sm:inline">
                Every lesson is a stepping stone. Give it a few minutes today, and watch those minutes
                become <span className="font-semibold text-gold-light">real skills</span> for your career, your community and Bhutan&apos;s future.
              </span>
            </p>
            <div className="flex gap-4 justify-center flex-wrap mt-[clamp(1.25rem,3.6vh,2.25rem)] [@media(max-height:520px)]:mt-6 [text-shadow:none]">
              <Link href="/courses" className="btn btn-primary btn-lg">
                Explore Courses <ArrowRight size={14} weight="bold" />
              </Link>
              <Link href="/signup" className="btn btn-lg border-2 border-white/40 text-white bg-white/10 backdrop-blur-sm hover:bg-white hover:text-ink-strong hover:border-white transition-all">
                Start Learning
              </Link>
            </div>
            <ul className="hidden sm:flex flex-wrap justify-center gap-x-6 gap-y-2 mt-[clamp(1rem,2.8vh,1.75rem)] text-sm font-medium text-white/85 [@media(max-height:520px)]:hidden">
              {["Learn at your own pace", "Bhutanese instructors", "Certificate on completion"].map((t) => (
                <li key={t} className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rotate-45 bg-gold" aria-hidden="true" />
                  {t}
                </li>
              ))}
            </ul>
          </motion.div>
        </motion.div>
        ) : heroIdx === LEARN_SLIDE ? (
        <motion.div
          key="learn"
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
          transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
          className="relative z-10 w-full max-w-6xl mx-auto text-center"
          role="group"
          aria-roledescription="slide"
          aria-label={`3 of ${HERO_SLIDES.length}`}
        >
          <h1 className="aw-hero-h1 font-display text-white w-full">
            Build
            <span className="aw-inline-pill mx-3" style={{ backgroundImage: `url(${photo("craft")})` }} aria-hidden="true" />
            real skills for Bhutan&apos;s{" "}
            <br className="hidden md:block" />
            bold
            <span className="aw-inline-pill mx-3" style={{ backgroundImage: `url(${photo("future")})` }} aria-hidden="true" />
            future
          </h1>
          <p className="text-white/70 text-lg leading-relaxed max-w-[560px] mx-auto mt-7">
            Web development, data science, design, and business taught by Bhutanese
            instructors. Self-paced, project-based, certified.
          </p>
          <div className="flex gap-4 justify-center flex-wrap mt-11">
            <Link href="/courses" className="btn btn-primary btn-lg">
              Explore Courses <ArrowRight size={14} weight="bold" />
            </Link>
            <Link href="/signup" className="btn btn-lg border-2 border-white/40 text-white bg-white/10 backdrop-blur-sm hover:bg-white hover:text-ink-strong hover:border-white transition-all">
              Start Learning
            </Link>
          </div>
        </motion.div>
        ) : (
        <motion.div
          key="tribute"
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
          transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
          className="relative z-10 w-full max-w-6xl mx-auto pt-40 sm:pt-56 lg:pt-0"
          role="group"
          aria-roledescription="slide"
          aria-label={`2 of ${HERO_SLIDES.length}`}
        >
          <figure className="m-0 text-center lg:ml-auto lg:max-w-[50%] [text-shadow:0_2px_18px_rgba(0,0,0,0.55)]">
            <span aria-hidden="true" className="block font-quote text-gold text-[5rem] lg:text-[6rem] leading-[0.6] h-9 lg:h-12">&ldquo;</span>
            <blockquote className="m-0 font-quote text-white">
              <p className="text-[1.2rem] sm:text-2xl lg:text-[1.7rem] leading-[1.4] italic font-medium [text-wrap:balance]">
                If we &ndash; the King, government, and people &ndash; work together like members of one family, we can
                emerge unscathed from any adversity that we may encounter.
              </p>
              <p className="mt-4 sm:mt-6 text-base sm:text-xl lg:text-[1.3rem] leading-[1.55] text-white/80 [text-wrap:balance]">
                That our people from all backgrounds are ready to make personal sacrifices, despite facing difficulties
                themselves, shows that they place the interest of the nation above all else. I will forever appreciate
                the unwavering support of our people during this ordeal.<span aria-hidden="true" className="font-quote text-gold text-[2.6rem] lg:text-[3.4rem] leading-none align-[-0.55em] ml-1">&rdquo;</span>
              </p>
            </blockquote>
            <figcaption className="mt-7 inline-flex items-center gap-3 font-quote italic text-gold text-xl lg:text-2xl tracking-wide">
              <span className="w-1.5 h-1.5 rotate-45 bg-gold/80" aria-hidden="true" />
              His Majesty The King
              <span className="w-1.5 h-1.5 rotate-45 bg-gold/80" aria-hidden="true" />
            </figcaption>
          </figure>
        </motion.div>
        )}
        </AnimatePresence>

        {/* Previous / next, at the middle of each side. */}
        {[
          { dir: -1, label: "Previous slide", Icon: CaretLeft, side: "left-1.5 sm:left-5 lg:left-8" },
          { dir: 1, label: "Next slide", Icon: CaretRight, side: "right-1.5 sm:right-5 lg:right-8" },
        ].map(({ dir, label, Icon, side }) => (
          <button
            key={label}
            type="button"
            onClick={() => setHeroIdx((i) => (i + dir + HERO_SLIDES.length) % HERO_SLIDES.length)}
            aria-label={label}
            className={`absolute top-1/2 -translate-y-1/2 ${side} z-20 w-9 h-9 sm:w-12 sm:h-12 lg:w-14 lg:h-14 rounded-full flex items-center justify-center bg-black/25 hover:bg-gold text-white hover:text-ink-strong border border-white/25 hover:border-gold backdrop-blur-sm cursor-pointer transition-colors`}
          >
            <Icon size={20} weight="bold" />
          </button>
        ))}
      </section>

      {/* INTEREST — Gapless Bento. 4 cols x 2 rows = 8 cells. A(2x2=4) + B(2x1=2) + C(1x1=1) + D(1x1=1) = 8. Zero voids. */}
      <section className="py-32 md:py-48 px-8 lg:px-16 bg-white aw-gold-wash">
        <div className="max-w-[1280px] mx-auto">
          <h2 className="font-display text-3xl md:text-5xl tracking-tighter font-semibold text-ink-strong max-w-[700px] mb-16 md:mb-20">
            Everything you need to grow, in one dense grid
          </h2>

          {/* Fixed row heights only in the 4-column grid; stacked on phones, each card is as tall as its text. */}
          <div className="grid grid-cols-1 md:grid-cols-4 md:auto-rows-[minmax(220px,280px)] gap-5 grid-flow-dense">
            <div className="md:col-span-2 md:row-span-2 bg-bg-soft rounded-xl overflow-hidden flex flex-col group">
              <div className="flex-1 overflow-hidden min-h-[220px] bg-black">
                <img src="/home-work-words.png" alt="Word cloud about work and learning: work, day, time, job, plan, important, efficiency, productive, achievement" loading="lazy" width="800" height="600" className="aw-scale-img w-full h-full object-contain bg-black transition-transform duration-700 ease-out group-hover:scale-105" />
              </div>
              <div className="p-7">
                <h3 className="text-lg font-semibold mb-1.5 font-display" aria-live="polite">
                  {videoCountUnavailable
                    ? "Video lesson count unavailable"
                    : videoCount === null
                      ? "Loading video lesson count..."
                      : `${videoCount.toLocaleString()} video lessons, built for Bhutan`}
                </h3>
                <p className="text-ink-muted text-sm leading-relaxed">From programming to design, each course ends in a real portfolio project with lifetime access and verified certificates.</p>
              </div>
            </div>

            {/* Phones: a 2x2 grid, every tile labelled. md+: an accordion where only the open tile shows its
                name and count (the others keep the name for screen readers). */}
            <div className="md:col-span-2 md:row-span-1 bg-bg-soft rounded-xl overflow-hidden grid grid-cols-2 md:flex">
              {categories.slice(0, 4).map((cat, i) => {
                const Icon = ICONS[cat.icon] || Code;
                const open = activeAccordion === i;
                return (
                  <div
                    key={cat.id}
                    className={`min-w-0 md:flex-1 md:min-w-[52px] flex flex-col items-center justify-center gap-2 px-3 py-6 text-center border-line border-b even:border-l md:border-b-0 md:even:border-l-0 md:border-r md:last:border-r-0 [&:nth-child(n+3)]:border-b-0 cursor-pointer transition-all duration-300 ${open ? "md:flex-[4] bg-gold-soft" : "hover:bg-gold-soft/50"}`}
                    onMouseEnter={() => setActiveAccordion(i)}
                    role="button"
                    tabIndex={0}
                    aria-expanded={open}
                    onKeyDown={(e) => e.key === "Enter" && setActiveAccordion(i)}
                  >
                    <Icon size={24} weight="bold" className="text-gold-dark flex-shrink-0" />
                    <span className={`text-xs font-bold text-ink-strong font-display leading-snug ${open ? "" : "md:sr-only"}`}>{cat.title}</span>
                    <div className={`overflow-hidden transition-all duration-300 ${open ? "max-h-16 opacity-100 md:mt-2" : "max-h-16 md:max-h-0 md:opacity-0"}`}>
                      <span className="text-xs text-ink-muted">{cat.count} {cat.count === 1 ? "course" : "courses"}</span>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="bg-bg-soft rounded-xl p-8 flex flex-col gap-4 group hover:-translate-y-1 transition-transform duration-500 overflow-hidden">
              <Certificate size={34} weight="bold" className="text-gold-dark transition-transform duration-700 group-hover:scale-110" />
              <h3 className="text-base font-semibold font-display">Earn certificates</h3>
              <p className="text-ink-muted text-[0.85rem] leading-relaxed">Finish any course and receive a verified certificate for your career.</p>
            </div>

            <div className="bg-ink-strong rounded-xl p-8 flex flex-col gap-4 group hover:-translate-y-1 transition-transform duration-500 overflow-hidden relative">
              <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_80%_0%,rgba(255,182,6,0.22)_0%,transparent_60%)]" />
              <Rocket size={34} weight="bold" className="text-gold relative transition-transform duration-700 group-hover:scale-110" />
              <h3 className="text-base font-semibold font-display text-white relative">Learn at your pace</h3>
              <p className="text-white/60 text-[0.85rem] leading-relaxed relative">Pause, resume, revisit. Project-based lessons, never endless theory.</p>
            </div>
          </div>
        </div>
      </section>

      {/* DESIRE — Scrubbing text reveal */}
      <section className="aw-scrub-block py-32 md:py-48 px-8 lg:px-16 bg-bg-soft">
        <div className="max-w-[900px] mx-auto text-center">
          <p className="font-display text-[clamp(1.6rem,3.4vw,2.8rem)] leading-[1.3] tracking-tight font-medium text-ink-strong">
            {SCRUB_SENTENCE.split(" ").map((w, i) => (
              <span key={i} className="aw-scrub-word">{w}{"\u00A0"}</span>
            ))}
          </p>
        </div>
      </section>

      {/* DESIRE — Pinned narrative, title left, gallery scrolls right */}
      <section className="py-32 md:py-48 px-8 lg:px-16 bg-white">
        <div className="max-w-[1280px] mx-auto grid grid-cols-1 lg:grid-cols-2 gap-16 lg:gap-20">
          <div className="lg:sticky lg:top-32 self-start">
            <h2 className="font-display text-3xl md:text-5xl tracking-tighter font-semibold text-ink-strong leading-[1.05]">From sign-up to certificate in four moves</h2>
            <p className="text-ink-muted text-lg mt-5 max-w-[400px] leading-relaxed">A short path, designed around busy lives and real outcomes.</p>
            <Link href="/signup" className="btn btn-secondary btn-lg mt-9">
              Create free account <ArrowRight size={14} weight="bold" />
            </Link>
          </div>

          <div className="flex flex-col gap-8">
            {[
              { t: "Create your account", d: "Sign up in seconds and set up your learner profile." },
              { t: "Find your discipline", d: "Search or browse categories shaped around Bhutanese career paths." },
              { t: "Enroll in minutes", d: "Simple checkout with Mobile Banking, cards, or wallets." },
              { t: "Build and get certified", d: "Watch lessons, ship projects, track progress, earn proof." },
            ].map((s, i) => (
              <div key={s.t} className="aw-stack-card p-10 bg-bg-soft border border-line rounded-2xl hover:border-gold transition-colors duration-300" style={{ top: `${120 + i * 16}px` }}>
                <span className="inline-block text-xs font-bold tracking-widest text-gold-dark bg-gold-soft px-3 py-1.5 rounded-full mb-4">0{i + 1}</span>
                <h3 className="font-display text-xl font-semibold mb-2.5">{s.t}</h3>
                <p className="text-ink-muted text-[0.95rem] leading-relaxed">{s.d}</p>
                {i === 3 ? (
                  <div className="relative mt-6 overflow-hidden rounded-xl shadow-elevated">
                    <CertificateSheet c={SAMPLE_CERTIFICATE} host="loprig" />
                    <span className="absolute top-2 right-2 sm:top-3 sm:right-3 bg-gold text-ink-strong text-[0.5rem] sm:text-[0.65rem] font-bold tracking-widest uppercase px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-full">Sample</span>
                  </div>
                ) : (
                  <div className="mt-6 overflow-hidden rounded-xl">
                    <img src={photo(`step${i + 1}`)} alt={`Illustration for step ${i + 1}: ${s.t}`} loading="lazy" className="aw-scale-img w-full h-44 object-cover grayscale-[15%] contrast-110 transition-transform duration-700 ease-out hover:scale-105" />
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* DESIRE — Gallery with scale and fade */}
      <section className="py-32 md:py-48 px-8 lg:px-16 bg-ink-strong relative overflow-hidden aw-grain">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_0%,rgba(255,182,6,0.14)_0%,transparent_60%)]" />
        <div className="max-w-[1280px] mx-auto relative">
          <h2 className="font-display text-3xl md:text-5xl tracking-tighter font-semibold text-white mb-16 md:mb-20 max-w-[640px]">
            Explore by discipline
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              { seed: "atelier", label: "Design", alt: "Creative design workspace with color swatches and wireframes" },
              { seed: "terminal", label: "Development", alt: "Developer writing code on a dual-monitor setup" },
              { seed: "signal", label: "Marketing", alt: "Digital marketing analytics dashboard on screen" },
            ].map((item) => (
              <div key={item.seed} className="relative rounded-xl overflow-hidden aspect-[3/2] group">
                <img src={photo(`${item.seed}`)} alt={item.alt} loading="lazy" width="600" height="400" className="aw-scale-img w-full h-full object-cover grayscale-[15%] contrast-[110%] transition-transform duration-700 ease-out group-hover:scale-105" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
                <span className="absolute bottom-4 left-4 bg-white/10 backdrop-blur-md border border-white/20 text-white text-xs font-bold px-3.5 py-1.5 rounded-full tracking-wider uppercase">
                  {item.label}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Infinite marquee */}
      <section className="py-10 overflow-hidden border-t border-b border-line bg-white">
        <div className="aw-marquee-track flex gap-16 whitespace-nowrap w-max" aria-label="Course topics" role="group">
          {[...MARQUEE, ...MARQUEE, ...MARQUEE].map((item, i) => (
            <span key={i} className="font-display text-xl font-semibold text-ink-muted/40 hover:text-gold-dark transition-colors flex-shrink-0 cursor-default">
              {item}
            </span>
          ))}
        </div>
      </section>

      {/* Testimonial carousel */}
      <section className="py-32 md:py-48 px-8 lg:px-16 bg-bg-soft">
        <div className="max-w-[1280px] mx-auto">
          <h2 className="font-display text-3xl md:text-5xl tracking-tighter font-semibold text-ink-strong mb-16 md:mb-20">
            Loved by learners across the Kingdom
          </h2>

          <div className="overflow-hidden rounded-2xl">
            <div className="flex transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]" style={{ transform: `translateX(-${carouselIdx * 100}%)` }}>
              {testimonials.map((t) => (
                <div key={t.name} className="min-w-full p-1">
                  <div className="bg-white rounded-xl p-11 min-h-[300px] flex flex-col md:flex-row items-start md:items-center gap-8">
                    <div className="flex -space-x-4">
                      {testimonials.slice(0, 3).map((p, j) => (
                        <span key={j} className="w-12 h-12 rounded-full flex items-center justify-center text-white font-bold text-lg border-[3px] border-white bg-gold-dark" style={{ background: ["#c88e00", "#1a1a1a", "#db5246"][j % 3] }}>
                          {p.name.charAt(0)}
                        </span>
                      ))}
                    </div>
                    <div>
                      <p className="text-ink text-xl leading-[1.7] font-medium max-w-[640px]">
                        &ldquo;{t.quote}&rdquo;
                      </p>
                      <div className="flex items-center gap-3.5 mt-6">
                        <strong className="block text-sm text-ink-strong">{t.name}</strong>
                        <span className="text-ink-muted text-xs">— {t.role}</span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-center gap-4 mt-8">
              <button
                onClick={() => setCarouselPaused((p) => !p)}
                className="btn-icon"
                aria-label={carouselPaused ? "Resume auto-advance" : "Pause auto-advance"}
              >
                {carouselPaused ? <Play size={14} weight="fill" /> : <Pause size={14} weight="fill" />}
              </button>
              <button onClick={() => setCarouselIdx((p) => (p - 1 + testimonials.length) % testimonials.length)} className="btn-icon" aria-label="Previous">
                <CaretLeft size={14} weight="bold" />
              </button>
              <div className="flex gap-2.5">
                {testimonials.map((_, i) => (
                  <button key={i} onClick={() => setCarouselIdx(i)} className={`carousel-dot ${i === carouselIdx ? "active" : ""}`} aria-label={`Slide ${i + 1}`} />
                ))}
              </div>
              <button onClick={() => setCarouselIdx((p) => (p + 1) % testimonials.length)} className="btn-icon" aria-label="Next">
                <CaretRight size={14} weight="bold" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Learning paths — stacking cards */}
      <section className="py-32 md:py-48 px-8 lg:px-16 bg-white">
        <div className="max-w-[1280px] mx-auto">
          <h2 className="font-display text-3xl md:text-5xl tracking-tighter font-semibold text-ink-strong mb-16 md:mb-20 max-w-[640px]">
            Follow a path, not a playlist
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
            {learningPaths.map((path, pi) => (
              <div
                key={path.id}
                className="aw-stack-card pt-14 pb-9 px-7 bg-bg-soft rounded-2xl flex flex-col gap-5 border border-line overflow-hidden"
                style={{ borderTopWidth: "6px", borderTopColor: path.color, top: `${110 + pi * 18}px` }}
              >
                <div className="overflow-hidden rounded-xl -mt-6 mb-2">
                  <img src={photo(`path${path.id}`)} alt={`Cover illustration for the ${path.title} learning path`} loading="lazy" className="aw-scale-img w-full h-40 object-cover grayscale-[12%] contrast-110 transition-transform duration-700 ease-out hover:scale-105" />
                </div>
                <h3 className="font-display text-lg font-semibold">{path.title}</h3>
                <ul className="flex flex-col gap-3">
                  {path.courseIds.map((id, i) => {
                    const c = getCourse(id);
                    return (
                      <li key={id} className="flex items-center gap-3.5 text-[0.92rem] text-ink hover:translate-x-1.5 transition-transform">
                        <span className="w-7 h-7 rounded-full bg-bg-sunken flex items-center justify-center text-xs font-bold text-ink-strong flex-shrink-0">{i + 1}</span>
                        {c?.title}
                      </li>
                    );
                  })}
                </ul>
                <Link href={`/courses/${path.courseIds[0]}`} className="btn btn-outline btn-sm mt-auto self-start">
                  Start this path
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="py-32 md:py-48 px-8 lg:px-16 bg-bg-soft">
        <div className="max-w-[1280px] mx-auto grid grid-cols-1 lg:grid-cols-[0.9fr_1.1fr] gap-12">
          <div>
            <h2 className="font-display text-3xl md:text-5xl tracking-tighter font-semibold text-ink-strong leading-tight">
              Answers, before you even ask
            </h2>
            <p className="text-ink-muted text-lg mt-4 leading-relaxed max-w-[380px]">Short, honest, no fine print. Still stuck? Talk to us.</p>
          </div>

          <div className="max-w-[720px] flex flex-col gap-3.5" role="list">
            {FAQS.map((f, i) => (
              <div key={f.q} className={`border-2 rounded-xl bg-white overflow-hidden transition-all duration-300 ${openFaq === i ? "border-gold shadow-[0_4px_16px_rgba(255,182,6,0.12)]" : "border-line-strong"}`} role="listitem">
                <button
                  className="w-full flex items-center justify-between gap-4 px-7 py-5 bg-transparent border-none cursor-pointer text-left font-medium text-ink-strong hover:text-gold-dark transition-colors"
                  onClick={() => setOpenFaq(openFaq === i ? -1 : i)}
                  aria-expanded={openFaq === i}
                  aria-controls={`faq-panel-${i}`}
                  id={`faq-btn-${i}`}
                >
                  {f.q}
                  <span className="text-xl text-gold-dark font-bold flex-shrink-0">{openFaq === i ? "\u2212" : "+"}</span>
                </button>
                <div
                  id={`faq-panel-${i}`}
                  role="region"
                  aria-labelledby={`faq-btn-${i}`}
                  className={`overflow-hidden transition-all duration-300 ${openFaq === i ? "max-h-[200px]" : "max-h-0"}`}
                >
                  <p className="px-7 pb-5 text-ink-muted text-[0.92rem] leading-relaxed">{f.a}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ACTION — Massive CTA */}
      <section className="py-32 md:py-48 px-8 lg:px-16 bg-white">
        <div className="max-w-[1280px] mx-auto">
          <div className="text-center py-24 md:py-32 px-8 rounded-3xl bg-ink-strong relative overflow-hidden aw-grain">
            <div className="absolute inset-0">
              <img src={photo("celebrate")} alt="" aria-hidden="true" className="w-full h-full object-cover opacity-25 grayscale contrast-125" />
              <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_0%,rgba(255,182,6,0.22)_0%,transparent_60%),linear-gradient(to_bottom,rgba(26,26,26,0.55),rgba(26,26,26,0.85))]" />
            </div>
            <h2 className="font-display text-white font-bold tracking-tighter leading-[1.02] text-[clamp(2.4rem,5vw,4.5rem)] max-w-4xl mx-auto relative z-10">
              Pick a course. Start today.
            </h2>
            <p className="text-white/65 text-lg mt-6 mb-10 relative z-10">Free to sign up. Pay only when you enroll.</p>
            <div className="flex gap-4 justify-center flex-wrap relative z-10">
              <Link href="/signup" className="btn btn-primary btn-lg">
                Create your free account <ArrowRight size={14} weight="bold" />
              </Link>
              <Link href="/courses" className="btn btn-lg border-2 border-white/40 text-white bg-transparent hover:bg-white hover:text-ink-strong hover:border-white transition-all">
                Browse all courses
              </Link>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}