"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  Book, Clock, Trophy, PlayCircle, ArrowRight, ChartPieSlice, GraduationCap, UserCircle, Lifebuoy,
  MagnifyingGlass, CheckCircle,
} from "@phosphor-icons/react";
import { useAuth } from "@/context/AuthContext";
import { useEnrollment } from "@/context/EnrollmentContext";
import { useCatalog } from "@/context/CatalogContext";
import { CoverArt } from "@/components/CourseThumb";
import CourseCard from "@/components/CourseCard";
import ProgressRing from "@/components/ProgressRing";
import LearnerHero, { HeroStat, StreakChips } from "@/components/learner/LearnerHero";
import { iconForCategory } from "@/views/Category";
import { durationToHours } from "@/lib/mappers";
import { apiAll } from "@/lib/api";

const fadeUp = { hidden: { opacity: 0, y: 24 }, visible: { opacity: 1, y: 0 } };
const stagger = { visible: { transition: { staggerChildren: 0.05 } } };

const QUICK_LINKS = [
  { href: "/my-learning", label: "My Learning", note: "Every course you're enrolled in", icon: GraduationCap },
  { href: "/courses", label: "Find a course", note: "Browse the full catalogue", icon: MagnifyingGlass },
  { href: "/profile", label: "Profile", note: "Name, photo and password", icon: UserCircle },
  { href: "/help", label: "Help centre", note: "Payments, certificates, videos", icon: Lifebuoy },
];

/** The signed-in student's home: where they are, what to do next, and what to learn after. */
export default function Dashboard() {
  const { user } = useAuth();
  const { enrolledCourses, getProgress, enrollments, streak, xp } = useEnrollment();
  const { courses, categories } = useCatalog();
  // Certificates actually earned (a course can be 100% watched but still have a quiz to pass).
  const [certificates, setCertificates] = useState<number | null>(null);

  useEffect(() => {
    let alive = true;
    apiAll<{ code: string }>("/certificates/").then((list) => alive && setCertificates(list.length)).catch(() => undefined);
    return () => {
      alive = false;
    };
  }, []);

  // Enrollments come most recently studied first, so this is the course they were last on.
  const mine = enrolledCourses.map((c) => ({ course: c, progress: getProgress(c.id) }));
  const continueItem = mine.find((c) => c.progress < 100) || mine[0];
  const totalHours = enrolledCourses.reduce((sum, c) => sum + durationToHours(c.duration), 0);
  const overall = mine.length ? Math.round(mine.reduce((sum, c) => sum + c.progress, 0) / mine.length) : 0;
  const recommended = courses.filter((c) => !enrollments[c.id]?.enrolledAt).slice(0, 3);
  const first = user?.name?.split(" ")[0] || "learner";

  return (
    <main className="overflow-x-hidden w-full max-w-full bg-[#f3f5f9] pb-24 md:pb-32">
      <LearnerHero
        overlap
        eyebrow="Your home"
        title={<>Kuzuzangpo, {first}</>}
        subtitle={mine.length ? "Here's where your learning stands today." : "Welcome to Lop-rig. Pick your first course and start learning."}
        aside={<StreakChips streak={streak} xp={xp} />}
      >
        <motion.ul initial="hidden" animate="visible" variants={stagger} className="grid grid-cols-2 lg:grid-cols-4 gap-3 mt-10 list-none p-0">
          <motion.li variants={fadeUp}><HeroStat icon={Book} value={mine.length} label="Courses enrolled" /></motion.li>
          <motion.li variants={fadeUp}><HeroStat icon={ChartPieSlice} value={`${overall}%`} label="Overall progress" /></motion.li>
          <motion.li variants={fadeUp}><HeroStat icon={Clock} value={`${totalHours ? totalHours.toFixed(0) : 0}h`} label="Of lessons to watch" /></motion.li>
          <motion.li variants={fadeUp}><HeroStat icon={Trophy} value={certificates ?? "—"} label="Certificates earned" /></motion.li>
        </motion.ul>
      </LearnerHero>

      <div className="relative box-content max-w-[1180px] mx-auto px-5 sm:px-8 lg:px-16 -mt-12 flex flex-col gap-8">
        {/* Next step */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
          className="flex flex-col sm:flex-row items-stretch bg-white rounded-2xl overflow-hidden shadow-[0_18px_50px_rgba(16,33,58,0.16)] border border-[#e3e8f0]"
        >
          {continueItem ? (
            <>
              <CoverArt
                src={continueItem.course.thumbnail}
                gradient={continueItem.course.gradient ?? ["#ffb606", "#c88e00"]}
                iconSize={34}
                className="sm:w-60 min-h-[150px] flex-shrink-0"
              />
              <div className="flex-1 p-6 flex flex-col sm:flex-row sm:items-center gap-5">
                <div className="flex-1 min-w-0">
                  <span className="text-[0.65rem] font-bold text-[#1d4f91] uppercase tracking-wider">
                    {enrollments[continueItem.course.id]?.lastLesson ? "Pick up where you left off" : "Ready for your first lesson"}
                  </span>
                  <h2 className="text-lg md:text-xl font-semibold leading-snug text-ink-strong mt-1.5">{continueItem.course.title}</h2>
                  <p className="text-sm text-ink-muted mt-1">{continueItem.course.instructor.name} · {continueItem.course.lessonsCount} lessons · {continueItem.course.duration}</p>
                </div>
                <div className="flex items-center gap-4">
                  <ProgressRing value={continueItem.progress} size={60} tone="brand" label={`${continueItem.progress}% of ${continueItem.course.title} complete`} />
                  <Link href={`/learn/${continueItem.course.id}`} className="btn btn-primary whitespace-nowrap">
                    <PlayCircle size={15} /> {continueItem.progress > 0 ? "Continue" : "Start"}
                  </Link>
                </div>
              </div>
            </>
          ) : (
            <div className="flex-1 p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
              <div>
                <span className="text-[0.65rem] font-bold text-[#1d4f91] uppercase tracking-wider">Your first step</span>
                <h2 className="text-xl font-semibold text-ink-strong mt-1.5">You haven&apos;t enrolled in a course yet</h2>
                <p className="text-sm text-ink-muted mt-1">Browse the catalogue, open a course and press Enroll. It will appear here.</p>
              </div>
              <Link href="/courses" className="btn btn-primary whitespace-nowrap self-start sm:self-auto">
                Browse courses <ArrowRight size={14} weight="bold" />
              </Link>
            </div>
          )}
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-[1.5fr_1fr] gap-6">
          {/* Their courses at a glance */}
          <section className="bg-white rounded-2xl border border-[#e3e8f0] overflow-hidden">
            <header className="flex items-center justify-between gap-4 px-6 pt-5 pb-4 border-b border-[#e3e8f0]">
              <h2 className="font-display text-xl font-semibold text-ink-strong">Your courses</h2>
              <Link href="/my-learning" className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#1d4f91] no-underline hover:text-ink-strong">
                My Learning <ArrowRight size={12} weight="bold" />
              </Link>
            </header>
            {mine.length ? (
              <ul className="list-none p-0 m-0 divide-y divide-[#eef1f6]">
                {mine.slice(0, 4).map(({ course, progress }) => (
                  <li key={course.id}>
                    <Link href={`/learn/${course.id}`} className="group flex items-center gap-4 px-6 py-3.5 no-underline hover:bg-[#fafbfd] transition-colors">
                      <CoverArt src={course.thumbnail} gradient={course.gradient ?? ["#ffb606", "#c88e00"]} iconSize={16} className="w-16 h-11 rounded-lg flex-shrink-0" />
                      <span className="flex-1 min-w-0">
                        <span className="block text-sm font-semibold text-ink-strong truncate group-hover:text-[#1d4f91]">{course.title}</span>
                        <span className="flex items-center gap-3 mt-1.5">
                          <span className="flex-1 h-1.5 rounded-full bg-[#eef1f6] overflow-hidden" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100} aria-label={`${course.title} progress`}>
                            <span className={`block h-full rounded-full ${progress === 100 ? "bg-emerald-500" : "bg-gold"}`} style={{ width: `${progress}%` }} />
                          </span>
                          <span className="text-xs font-bold tabular-nums text-ink-strong w-9 text-right">{progress}%</span>
                        </span>
                      </span>
                      {progress === 100 ? <CheckCircle size={20} weight="fill" className="text-emerald-500" /> : <PlayCircle size={20} className="text-ink-muted group-hover:text-[#1d4f91]" />}
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="px-6 py-8 text-sm text-ink-muted">Courses you enroll in will be listed here with your progress.</p>
            )}
          </section>

          {/* Shortcuts */}
          <section className="bg-white rounded-2xl border border-[#e3e8f0] p-3">
            <h2 className="sr-only">Shortcuts</h2>
            <ul className="list-none p-0 m-0 flex flex-col">
              {QUICK_LINKS.map(({ href, label, note, icon: Icon }) => (
                <li key={href}>
                  <Link href={href} className="group flex items-center gap-4 px-3 py-3 rounded-xl no-underline hover:bg-[#f3f5f9] transition-colors">
                    <Icon size={22} weight="bold" className="text-ink flex-shrink-0 group-hover:text-[#1d4f91] transition-colors" />
                    <span className="flex-1 min-w-0">
                      <span className="block text-sm font-semibold text-ink-strong">{label}</span>
                      <span className="block text-xs text-ink-muted truncate">{note}</span>
                    </span>
                    <ArrowRight size={14} className="text-ink-muted group-hover:text-[#1d4f91] group-hover:translate-x-0.5 transition-transform" />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </div>

        {/* What to learn next */}
        {recommended.length > 0 && (
          <motion.section initial="hidden" whileInView="visible" viewport={{ once: true, margin: "-50px" }} variants={stagger}>
            <div className="flex items-end justify-between gap-4 mb-5">
              <div>
                <h2 className="font-display text-2xl font-semibold tracking-tight text-ink-strong">Recommended for you</h2>
                <p className="text-sm text-ink-muted mt-1">Courses you haven&apos;t joined yet.</p>
              </div>
              <Link href="/courses" className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#1d4f91] no-underline hover:text-ink-strong whitespace-nowrap">
                All courses <ArrowRight size={12} weight="bold" />
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {recommended.map((c) => (
                <motion.div key={c.id} variants={fadeUp}><CourseCard course={c} /></motion.div>
              ))}
            </div>
          </motion.section>
        )}

        {/* Categories */}
        {categories.length > 0 && (
          <section>
            <h2 className="font-display text-2xl font-semibold tracking-tight text-ink-strong mb-5">Explore by category</h2>
            <ul className="list-none p-0 m-0 flex flex-wrap gap-2.5">
              {categories.map((cat) => {
                const Icon = iconForCategory(cat);
                return (
                  <li key={cat.id}>
                    <Link href={`/categories/${cat.id}`} className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white border border-[#e3e8f0] text-sm font-semibold text-ink-strong no-underline hover:border-[#1d4f91] hover:text-[#1d4f91] transition-colors">
                      <Icon size={17} weight="bold" />
                      {cat.title}
                      <span className="text-xs font-normal text-ink-muted">{cat.count}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        )}
      </div>
    </main>
  );
}
