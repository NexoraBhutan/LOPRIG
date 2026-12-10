"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  PlayCircle, Bookmark, Certificate, Hourglass, WarningCircle, ArrowRight, BookOpen,
  CheckCircle, Lightning, MagnifyingGlass, ChatCircleText,
} from "@phosphor-icons/react";
import { apiAll } from "@/lib/api";
import { useEnrollment } from "@/context/EnrollmentContext";
import LearnerHero, { HeroStat, StreakChips } from "@/components/learner/LearnerHero";
import { useCatalog } from "@/context/CatalogContext";
import { CoverArt } from "@/components/CourseThumb";
import ProgressRing from "@/components/ProgressRing";
import EmptyState from "@/components/EmptyState";
import type { Course } from "@/types";

const TABS = ["All", "In Progress", "Completed", "Saved"] as const;
type Tab = (typeof TABS)[number];

interface MyPayment {
  reference: string;
  course: string;
  course_title: string;
  provider: string;
  status: "PENDING" | "SUCCEEDED" | "FAILED" | "CANCELLED";
  failure_reason: string;
  created_at: string;
}

interface Item {
  course: Course;
  progress: number;
  payment: MyPayment | null;
}

const fadeUp = { hidden: { opacity: 0, y: 24 }, visible: { opacity: 1, y: 0 } };
const stagger = { visible: { transition: { staggerChildren: 0.05 } } };

/**
 * The student's own study space: a navy band with their numbers, then only the courses they
 * are enrolled in (plus paid ones being unlocked) as a progress list. It deliberately looks
 * unlike the catalogue's course cards, so nobody mistakes it for "courses to browse".
 */
export default function MyLearning() {
  const { enrolledCourses, savedCourses, isEnrolled, getProgress, streak, xp } = useEnrollment();
  const { getCourse } = useCatalog();
  const [tab, setTab] = useState<Tab>("All");
  // course slug -> certificate code, for "View certificate" on finished courses.
  const [certificates, setCertificates] = useState<Record<string, string>>({});
  // Each course's latest payment: paid courses waiting to be unlocked, or payments sent back.
  const [payments, setPayments] = useState<MyPayment[]>([]);

  useEffect(() => {
    let alive = true;
    apiAll<{ code: string; course: string }>("/certificates/")
      .then((list) => alive && setCertificates(Object.fromEntries(list.map((c) => [c.course, c.code]))))
      .catch(() => undefined); // the list still works without it
    apiAll<MyPayment>("/payments/")
      .then((list) => {
        if (!alive) return;
        const latest = new Map<string, MyPayment>();
        for (const p of list) {
          const seen = latest.get(p.course);
          if (!seen || p.created_at > seen.created_at) latest.set(p.course, p);
        }
        setPayments([...latest.values()]);
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, []);

  const waiting = useMemo<Item[]>(
    () => payments
      .filter((p) => p.status === "PENDING" && !isEnrolled(p.course))
      .flatMap((p) => {
        const course = getCourse(p.course);
        return course ? [{ course, progress: 0, payment: p }] : [];
      }),
    [payments, isEnrolled, getCourse],
  );

  const enrolled = useMemo<Item[]>(
    () => enrolledCourses.map((c) => ({ course: c, progress: getProgress(c.id), payment: null })),
    [enrolledCourses, getProgress],
  );

  const lists = useMemo<Record<Tab, Item[]>>(() => ({
    All: [...waiting, ...enrolled],
    "In Progress": [...waiting, ...enrolled.filter((x) => x.progress < 100)],
    Completed: enrolled.filter((x) => x.progress === 100),
    Saved: savedCourses.filter((c) => !isEnrolled(c.id)).map((c) => ({ course: c, progress: 0, payment: null })),
  }), [waiting, enrolled, savedCourses, isEnrolled]);
  const items = lists[tab];

  // Enrollments come most recently studied first, so this is the course they were last on.
  const continueItem = enrolled.find((c) => c.progress < 100) || enrolled[0];
  const completed = lists.Completed.length;
  const paymentNotices = payments.filter((p) => !isEnrolled(p.course) && p.status === "FAILED");

  const stats = [
    { label: "Enrolled", value: enrolled.length, icon: BookOpen },
    { label: "In progress", value: enrolled.length - completed, icon: Lightning },
    { label: "Completed", value: completed, icon: CheckCircle },
    { label: "Certificates", value: Object.keys(certificates).length, icon: Certificate },
  ];

  return (
    <main className="overflow-x-hidden w-full max-w-full bg-[#f3f5f9] pb-24 md:pb-32">
      <LearnerHero
        overlap
        eyebrow="My learning"
        title="Your enrolled courses"
        subtitle={<>Only the courses you&apos;ve enrolled in live here. Looking for something new?{" "}
          <Link href="/courses" className="text-[#1d4f91] font-semibold no-underline hover:underline">Browse courses</Link>.</>}
        aside={<StreakChips streak={streak} xp={xp} />}
      >
        <motion.ul initial="hidden" animate="visible" variants={stagger} className="grid grid-cols-2 lg:grid-cols-4 gap-3 mt-10 list-none p-0">
          {stats.map(({ label, value, icon }) => (
            <motion.li key={label} variants={fadeUp}><HeroStat icon={icon} value={value} label={label} /></motion.li>
          ))}
        </motion.ul>
      </LearnerHero>

      <div className="relative box-content max-w-[1180px] mx-auto px-5 sm:px-8 lg:px-16 -mt-12 flex flex-col gap-6">
        {/* Continue where they left off, lifted over the band */}
        {continueItem && (
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
            className="flex flex-col sm:flex-row items-stretch bg-white rounded-2xl overflow-hidden shadow-[0_18px_50px_rgba(16,33,58,0.16)] border border-[#e3e8f0]"
          >
            <CoverArt
              src={continueItem.course.thumbnail}
              gradient={continueItem.course.gradient ?? ["#ffb606", "#c88e00"]}
              iconSize={34}
              className="sm:w-56 min-h-[140px] flex-shrink-0"
            />
            <div className="flex-1 p-6 flex flex-col sm:flex-row sm:items-center gap-5">
              <div className="flex-1 min-w-0">
                <span className="text-[0.65rem] font-bold text-[#1d4f91] uppercase tracking-wider">
                  {continueItem.progress > 0 ? "Pick up where you left off" : "Ready to begin"}
                </span>
                <h2 className="text-lg md:text-xl font-semibold leading-snug text-ink-strong mt-1.5">{continueItem.course.title}</h2>
                <p className="text-sm text-ink-muted mt-1">{continueItem.course.instructor.name} · {continueItem.course.duration} · {continueItem.course.lessonsCount} lessons</p>
              </div>
              <div className="flex items-center gap-4">
                <ProgressRing value={continueItem.progress} size={60} tone="brand" label={`${continueItem.progress}% of ${continueItem.course.title} complete`} />
                <Link href={`/learn/${continueItem.course.id}`} className="btn btn-primary whitespace-nowrap">
                  <PlayCircle size={15} /> {continueItem.progress > 0 ? "Continue" : "Start learning"}
                </Link>
              </div>
            </div>
          </motion.div>
        )}

        {/* Payments that were sent back */}
        {paymentNotices.length > 0 && (
          <ul className="flex flex-col gap-3 list-none p-0">
            {paymentNotices.map((p) => (
              <li key={p.reference}>
                <Link href={`/checkout/${p.course}`} className="group flex items-start gap-4 p-5 rounded-2xl border-2 border-red/30 bg-red-soft no-underline hover:border-red transition-colors">
                  <WarningCircle size={24} weight="fill" className="text-red-dark flex-shrink-0" />
                  <span className="flex-1 text-sm text-ink">
                    <strong className="block text-ink-strong">Your payment for “{p.course_title}” wasn&apos;t accepted</strong>
                    {p.failure_reason || "Please check the details and send it again."}
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-red-dark whitespace-nowrap">
                    Try again <ArrowRight size={13} weight="bold" />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}

        {/* The student's courses */}
        <section className="bg-white rounded-2xl border border-[#e3e8f0] overflow-hidden">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 px-5 sm:px-6 pt-5 pb-4 border-b border-[#e3e8f0]">
            <h2 className="font-display text-xl font-semibold text-ink-strong">My courses</h2>
            <div className="grid grid-cols-2 sm:flex gap-1 p-1 rounded-2xl sm:rounded-full bg-[#eef1f6]" role="tablist" aria-label="Course filters">
              {TABS.map((t) => (
                <button
                  key={t}
                  role="tab"
                  aria-selected={tab === t}
                  onClick={() => setTab(t)}
                  className={`inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap border-none cursor-pointer transition-colors ${
                    tab === t ? "bg-[#10213a] text-white shadow-sm" : "bg-transparent text-ink-muted hover:text-ink-strong"
                  }`}
                >
                  {t === "Saved" ? "Saved for later" : t}
                  <span className={`min-w-5 px-1.5 rounded-full text-[0.65rem] ${tab === t ? "bg-gold text-ink-strong" : "bg-white text-ink-muted"}`}>{lists[t].length}</span>
                </button>
              ))}
            </div>
          </div>

          {tab === "Saved" && items.length > 0 && (
            <p className="flex items-center gap-2 px-6 py-3 text-xs text-ink-muted bg-[#f7f9fc] border-b border-[#e3e8f0]">
              <Bookmark size={14} weight="fill" className="text-gold-dark" />
              You saved these but haven&apos;t enrolled yet, so they aren&apos;t part of your learning.
            </p>
          )}

          {items.length ? (
            <motion.ul key={tab} initial="hidden" animate="visible" variants={stagger} className="list-none p-0 m-0 divide-y divide-[#eef1f6]">
              {items.map((item) => (
                <motion.li key={item.course.id} variants={fadeUp}>
                  <CourseRow item={item} enrolled={isEnrolled(item.course.id)} certificate={certificates[item.course.id]} />
                </motion.li>
              ))}
            </motion.ul>
          ) : (
            <EmptyState
              pose="sad"
              title={
                tab === "Saved" ? "No saved courses" :
                tab === "Completed" ? "No completed courses yet" :
                tab === "In Progress" ? "No courses in progress" :
                "You haven't enrolled in a course yet"
              }
              description="Courses appear here once you enroll. Find one in the catalogue to get started."
              ctaLabel="Browse courses"
              ctaTo="/courses"
            />
          )}

          {enrolled.length > 0 && (
            <Link href="/courses" className="flex items-center justify-center gap-2 px-6 py-4 text-sm font-semibold text-[#1d4f91] bg-[#f7f9fc] border-t border-[#e3e8f0] no-underline hover:text-ink-strong transition-colors">
              <MagnifyingGlass size={15} /> Find another course in the catalogue
            </Link>
          )}
        </section>
      </div>
    </main>
  );
}

function CourseRow({ item: { course, progress, payment }, enrolled, certificate }: { item: Item; enrolled: boolean; certificate?: string }) {
  const done = enrolled && progress === 100;
  const status = payment
    ? { label: "Unlocking", className: "bg-gold-soft text-gold-dark", Icon: Hourglass }
    : !enrolled
      ? { label: "Saved", className: "bg-[#eef1f6] text-ink-muted", Icon: Bookmark }
      : done
        ? { label: "Completed", className: "bg-emerald-50 text-emerald-700", Icon: CheckCircle }
        : progress > 0
          ? { label: "In progress", className: "bg-[#e8f0fb] text-[#1d4f91]", Icon: Lightning }
          : { label: "Not started", className: "bg-[#eef1f6] text-ink", Icon: PlayCircle };

  return (
    <div className="grid grid-cols-[auto_1fr] md:grid-cols-[auto_1fr_14rem_auto] items-center gap-x-4 gap-y-3 px-5 sm:px-6 py-4 hover:bg-[#fafbfd] transition-colors">
      <CoverArt
        src={course.thumbnail}
        gradient={course.gradient ?? ["#ffb606", "#c88e00"]}
        iconSize={20}
        className="w-20 h-14 sm:w-24 sm:h-16 rounded-xl flex-shrink-0"
      />

      <div className="min-w-0">
        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[0.62rem] font-bold uppercase tracking-wider ${status.className}`}>
          <status.Icon size={11} weight="fill" /> {status.label}
        </span>
        <h3 className="text-sm sm:text-base font-semibold text-ink-strong leading-snug truncate mt-1">{course.title}</h3>
        <p className="text-xs text-ink-muted truncate">{course.instructor.name} · {course.category.replace("-", " ")} · {course.lessonsCount} lessons</p>
      </div>

      <div className="col-span-2 md:col-span-1">
        {payment ? (
          <p className="text-xs text-ink">Paid. We&apos;re unlocking it and will email you when it&apos;s ready.</p>
        ) : enrolled ? (
          <div className="flex items-center gap-3">
            <div className="flex-1 h-2 rounded-full bg-[#eef1f6] overflow-hidden" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100} aria-label={`${course.title} progress`}>
              <div className={`h-full rounded-full transition-all duration-500 ${done ? "bg-emerald-500" : "bg-gold"}`} style={{ width: `${progress}%` }} />
            </div>
            <span className="text-xs font-bold tabular-nums text-ink-strong w-10 text-right">{progress}%</span>
          </div>
        ) : (
          <p className="text-xs text-ink-muted">Not enrolled yet</p>
        )}
      </div>

      <div className="col-span-2 md:col-span-1 flex flex-wrap gap-2 md:justify-end">
        {payment ? (
          <span className="btn btn-sm btn-outline-neutral opacity-70 cursor-default inline-flex items-center gap-1.5" aria-disabled="true">
            <Hourglass size={14} /> Unlocking soon
          </span>
        ) : !enrolled ? (
          <Link href={`/courses/${course.id}`} className="btn btn-outline btn-sm">View course</Link>
        ) : certificate ? (
          <>
            <Link href={`/certificates/${certificate}`} className="btn btn-primary btn-sm"><Certificate size={14} weight="fill" /> Certificate</Link>
            <Link href={`/learn/${course.id}`} className="btn btn-outline-neutral btn-sm"><PlayCircle size={14} /> Review</Link>
          </>
        ) : (
          <Link href={`/learn/${course.id}`} className="btn btn-primary btn-sm">
            <PlayCircle size={14} /> {progress > 0 ? "Continue" : "Start"}
          </Link>
        )}
        {enrolled && !payment && (
          <Link href={`/feedback?course=${course.id}`} className="btn btn-outline-neutral btn-sm" aria-label={`Give feedback on ${course.title}`}>
            <ChatCircleText size={14} /> Feedback
          </Link>
        )}
      </div>
    </div>
  );
}
