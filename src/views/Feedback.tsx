"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import {
  BookOpen, PlayCircle, ChalkboardTeacher, PaperPlaneTilt, PencilSimple, Trash, ChatCircleText, EyeSlash, ArrowBendDownRight,
} from "@phosphor-icons/react";
import LearnerHero from "@/components/learner/LearnerHero";
import StarPicker, { RATING_WORDS, Stars } from "@/components/feedback/StarRating";
import ConfirmDialog from "@/components/ConfirmDialog";
import EmptyState from "@/components/EmptyState";
import { useEnrollment } from "@/context/EnrollmentContext";
import { useToast } from "@/context/ToastContext";
import { useCourseDetail } from "@/hooks/useCourseDetail";
import { api, errorMessage } from "@/lib/api";
import { timeAgo } from "@/lib/teach";
import { KIND_LABEL, type FeedbackKind, type MyFeedback } from "@/lib/feedback";

const COMMENT_MAX = 2000;

const TARGETS: { kind: FeedbackKind; label: string; icon: typeof BookOpen }[] = [
  { kind: "COURSE", label: "The course", icon: BookOpen },
  { kind: "LESSON", label: "A lesson", icon: PlayCircle },
  { kind: "TUTOR", label: "The teacher", icon: ChalkboardTeacher },
];

const PLACEHOLDER: Record<FeedbackKind, string> = {
  COURSE: "What worked well in this course, and what could be better?",
  LESSON: "Was this lesson clear? Anything confusing or missing?",
  TUTOR: "How is the teaching? Explanations, pace, answers to questions\u2026",
};

const fieldClass =
  "w-full px-4 py-3 bg-[#f7f9fc] border-2 border-[#e3e8f0] rounded-xl text-sm text-ink-strong focus:border-[#1d4f91] focus:bg-white focus:outline-none transition-colors";

/**
 * Students tell their teachers how it's going: a star rating and a note on one of their courses,
 * a single lesson, or the teacher. Their feedback is listed alongside, with the teacher's replies.
 */
export default function Feedback() {
  const params = useSearchParams();
  const { enrolledCourses } = useEnrollment();
  const { push } = useToast();
  const [mine, setMine] = useState<MyFeedback[] | null>(null);
  const [loadError, setLoadError] = useState("");
  const [courseId, setCourseId] = useState(params?.get("course") ?? "");
  const [kind, setKind] = useState<FeedbackKind>(((params?.get("kind") as FeedbackKind) || "COURSE"));
  const [lessonId, setLessonId] = useState(params?.get("lesson") ?? "");
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [anonymous, setAnonymous] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [removing, setRemoving] = useState<MyFeedback | null>(null);
  const [busy, setBusy] = useState(false);
  const formRef = useRef<HTMLElement>(null);

  useEffect(() => {
    api<MyFeedback[]>("/feedback/").then(setMine).catch((err) => setLoadError(errorMessage(err)));
  }, []);

  // Start on their first course.
  useEffect(() => {
    if (!courseId && enrolledCourses.length) setCourseId(enrolledCourses[0].id);
  }, [courseId, enrolledCourses]);

  const course = enrolledCourses.find((c) => c.id === courseId);
  const { course: detail } = useCourseDetail(kind === "LESSON" ? courseId : "");
  const sections = detail?.curriculum ?? [];

  // Feedback already sent for this choice: the form shows it, and sending again updates it.
  const existing = useMemo(
    () =>
      mine?.find((f) =>
        f.kind === kind &&
        (kind === "LESSON" ? String(f.lesson?.id) === lessonId : kind === "COURSE" ? f.course.id === courseId : f.teacher.name === course?.instructor.name),
      ),
    [mine, kind, lessonId, courseId, course],
  );

  useEffect(() => {
    setRating(existing?.rating ?? 0);
    setComment(existing?.comment ?? "");
    setAnonymous(existing?.anonymous ?? false);
    setError("");
  }, [existing]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!course) return;
    if (kind === "LESSON" && !lessonId) return setError("Choose the lesson your feedback is about.");
    if (!rating) return setError("Choose a star rating first.");
    setSending(true);
    setError("");
    try {
      const saved = await api<MyFeedback>("/feedback/", {
        method: "POST",
        body: { kind, course: courseId, lesson: kind === "LESSON" ? Number(lessonId) : null, rating, comment: comment.trim(), anonymous },
      });
      setMine((list) => [saved, ...(list ?? []).filter((f) => f.id !== saved.id)]);
      push(existing ? "Your feedback was updated." : "Thank you! Your teacher will see your feedback.", "success");
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSending(false);
    }
  };

  const edit = (f: MyFeedback) => {
    setCourseId(f.course.id);
    setKind(f.kind);
    setLessonId(f.lesson ? String(f.lesson.id) : "");
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const remove = async () => {
    if (!removing) return;
    setBusy(true);
    try {
      await api(`/feedback/${removing.id}/`, { method: "DELETE" });
      setMine((list) => list?.filter((f) => f.id !== removing.id) ?? list);
      push("Feedback deleted.", "success");
    } catch (err) {
      push(errorMessage(err), "error");
    } finally {
      setBusy(false);
      setRemoving(null);
    }
  };

  const replies = mine?.filter((f) => f.reply).length ?? 0;

  return (
    <main className="overflow-x-clip w-full max-w-full bg-[#f3f5f9] pb-24 md:pb-32">
      <LearnerHero
        eyebrow="Feedback"
        title="Tell your teachers how it's going"
        subtitle="Rate a course, a single lesson or your teacher. Teachers read every note, and their replies show up here."
        aside={mine && mine.length > 0 ? (
          <div className="flex gap-3 flex-shrink-0">
            <span className="inline-flex items-center gap-2 bg-white text-ink-strong text-xs font-bold px-4 py-2 rounded-full border border-[#e3e8f0]">
              <ChatCircleText size={15} weight="bold" /> {mine.length} sent
            </span>
            {replies > 0 && (
              <span className="inline-flex items-center gap-2 bg-gold-soft text-gold-dark text-xs font-bold px-4 py-2 rounded-full border border-gold/30">
                <ArrowBendDownRight size={15} weight="bold" /> {replies} {replies === 1 ? "reply" : "replies"}
              </span>
            )}
          </div>
        ) : undefined}
      />

      <div className="box-content max-w-[1180px] mx-auto px-5 sm:px-8 lg:px-16 pt-10 grid grid-cols-1 lg:grid-cols-[1.05fr_1fr] gap-6 items-start">
        {/* Give feedback */}
        <section ref={formRef} className="bg-white rounded-2xl border border-[#e3e8f0] overflow-hidden scroll-mt-28 lg:sticky lg:top-28">
          <header className="px-6 pt-5 pb-4 border-b border-[#eef1f6]">
            <h2 className="font-display text-xl font-semibold text-ink-strong">Give feedback</h2>
            <p className="text-xs text-ink-muted mt-1">Only the teacher of the course sees it.</p>
          </header>

          {enrolledCourses.length === 0 ? (
            <EmptyState
              pose="sad"
              title="Join a course first"
              description="You can give feedback on courses you're enrolled in."
              ctaLabel="Browse courses"
              ctaTo="/courses"
            />
          ) : (
            <form onSubmit={submit} className="p-6 flex flex-col gap-6" noValidate>
              <div className="flex flex-col gap-2">
                <label htmlFor="fb-course" className="text-xs font-bold text-ink-strong uppercase tracking-wider">Course</label>
                <select
                  id="fb-course"
                  value={courseId}
                  onChange={(e) => { setCourseId(e.target.value); setLessonId(""); }}
                  className={`${fieldClass} cursor-pointer`}
                >
                  {enrolledCourses.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
                </select>
              </div>

              <fieldset className="flex flex-col gap-2 border-none p-0 m-0">
                <legend className="text-xs font-bold text-ink-strong uppercase tracking-wider mb-2">What is it about?</legend>
                <div className="grid grid-cols-3 gap-2">
                  {TARGETS.map(({ kind: k, label, icon: Icon }) => (
                    <button
                      key={k}
                      type="button"
                      aria-pressed={kind === k}
                      onClick={() => setKind(k)}
                      className={`flex flex-col items-center gap-1.5 px-2 py-3.5 rounded-xl border-2 text-xs font-bold cursor-pointer transition-colors ${
                        kind === k ? "border-[#1d4f91] bg-[#eef3fb] text-[#1d4f91]" : "border-[#e3e8f0] bg-white text-ink hover:border-[#1d4f91]/40"
                      }`}
                    >
                      <Icon size={22} weight="bold" />
                      {label}
                    </button>
                  ))}
                </div>
                {kind === "TUTOR" && course && (
                  <p className="text-xs text-ink-muted mt-1">About {course.instructor.name}, who teaches this course.</p>
                )}
              </fieldset>

              {kind === "LESSON" && (
                <div className="flex flex-col gap-2">
                  <label htmlFor="fb-lesson" className="text-xs font-bold text-ink-strong uppercase tracking-wider">Lesson</label>
                  <select id="fb-lesson" value={lessonId} onChange={(e) => setLessonId(e.target.value)} className={`${fieldClass} cursor-pointer`} disabled={!detail}>
                    <option value="">{detail ? "Choose a lesson\u2026" : "Loading lessons\u2026"}</option>
                    {sections.map((s) => (
                      <optgroup key={s.id} label={s.title}>
                        {s.lessons.map((l) => <option key={l.id} value={l.id}>{l.title}</option>)}
                      </optgroup>
                    ))}
                  </select>
                </div>
              )}

              <div className="flex flex-col gap-2">
                <span className="text-xs font-bold text-ink-strong uppercase tracking-wider">Your rating</span>
                <StarPicker value={rating} onChange={setRating} />
              </div>

              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <label htmlFor="fb-comment" className="text-xs font-bold text-ink-strong uppercase tracking-wider">Comment <span className="normal-case font-normal text-ink-muted tracking-normal">(optional)</span></label>
                  <span className="text-xs text-ink-muted tabular-nums">{comment.length}/{COMMENT_MAX}</span>
                </div>
                <textarea
                  id="fb-comment"
                  rows={5}
                  value={comment}
                  maxLength={COMMENT_MAX}
                  placeholder={PLACEHOLDER[kind]}
                  onChange={(e) => setComment(e.target.value)}
                  className={`${fieldClass} resize-y`}
                />
              </div>

              <label className="flex items-start gap-3 text-sm text-ink cursor-pointer">
                <input type="checkbox" checked={anonymous} onChange={(e) => setAnonymous(e.target.checked)} className="w-4 h-4 mt-0.5 accent-[#1d4f91]" />
                <span>
                  <span className="font-semibold text-ink-strong">Send anonymously</span>
                  <span className="block text-xs text-ink-muted">Your teacher won&apos;t see your name.</span>
                </span>
              </label>

              {error && <p role="alert" className="rounded-xl bg-red-soft text-red-dark px-4 py-3 text-sm font-medium m-0">{error}</p>}
              {existing && !error && (
                <p className="text-xs text-ink-muted m-0">You&apos;ve already rated this {KIND_LABEL[kind].toLowerCase()}. Sending again updates your feedback.</p>
              )}

              <button type="submit" disabled={sending} className="btn btn-primary btn-lg disabled:opacity-60 disabled:cursor-wait self-start">
                <PaperPlaneTilt size={16} weight="bold" /> {sending ? "Sending\u2026" : existing ? "Update feedback" : "Send feedback"}
              </button>
            </form>
          )}
        </section>

        {/* Their feedback, with replies */}
        <section aria-labelledby="mine-heading" className="flex flex-col gap-4">
          <h2 id="mine-heading" className="font-display text-xl font-semibold text-ink-strong">Your feedback</h2>
          {loadError ? (
            <p role="alert" className="rounded-xl bg-red-soft text-red-dark px-4 py-3 text-sm">{loadError}</p>
          ) : !mine ? (
            <div className="flex flex-col gap-3">{[0, 1].map((i) => <div key={i} className="h-32 rounded-2xl bg-white border border-[#e3e8f0] animate-pulse" />)}</div>
          ) : mine.length === 0 ? (
            <div className="bg-white rounded-2xl border border-[#e3e8f0] p-8 text-center">
              <ChatCircleText size={36} weight="bold" className="mx-auto text-ink-muted" />
              <p className="font-semibold text-ink-strong mt-3">No feedback yet</p>
              <p className="text-sm text-ink-muted mt-1">Your ratings and your teachers&apos; replies will appear here.</p>
            </div>
          ) : (
            <motion.ul initial="hidden" animate="visible" variants={{ visible: { transition: { staggerChildren: 0.05 } } }} className="list-none p-0 m-0 flex flex-col gap-4">
              {mine.map((f) => (
                <motion.li key={f.id} variants={{ hidden: { opacity: 0, y: 16 }, visible: { opacity: 1, y: 0 } }}>
                  <FeedbackCard feedback={f} onEdit={() => edit(f)} onDelete={() => setRemoving(f)} />
                </motion.li>
              ))}
            </motion.ul>
          )}
          <p className="text-xs text-ink-muted">
            Something urgent, like a payment or a broken video? <Link href="/help" className="font-semibold text-[#1d4f91] no-underline hover:underline">Visit the Help centre</Link>.
          </p>
        </section>
      </div>

      <ConfirmDialog
        open={Boolean(removing)}
        title="Delete this feedback?"
        message="Your teacher will no longer see it. You can always send new feedback later."
        confirmLabel="Delete"
        icon={<Trash size={40} weight="bold" />}
        busy={busy}
        onConfirm={remove}
        onCancel={() => setRemoving(null)}
      />
    </main>
  );
}

function FeedbackCard({ feedback: f, onEdit, onDelete }: { feedback: MyFeedback; onEdit: () => void; onDelete: () => void }) {
  const Icon = TARGETS.find((t) => t.kind === f.kind)?.icon ?? BookOpen;
  const about = f.kind === "LESSON" ? f.lesson?.title : f.kind === "TUTOR" ? f.teacher.name : f.course.title;
  return (
    <article className="bg-white rounded-2xl border border-[#e3e8f0] p-5">
      <div className="flex items-start gap-3">
        <Icon size={22} weight="bold" className="text-ink flex-shrink-0 mt-0.5" />
        <div className="flex-1 min-w-0">
          <p className="text-[0.65rem] font-bold uppercase tracking-wider text-[#1d4f91]">{KIND_LABEL[f.kind]}</p>
          <h3 className="text-sm font-semibold text-ink-strong truncate">{about}</h3>
          {f.kind !== "COURSE" && <p className="text-xs text-ink-muted truncate">{f.course.title}</p>}
        </div>
        <span className="text-xs text-ink-muted whitespace-nowrap">{timeAgo(f.updated_at)}</span>
      </div>

      <div className="flex items-center gap-2 mt-3">
        <Stars value={f.rating} />
        <span className="text-xs font-semibold text-ink">{RATING_WORDS[f.rating]}</span>
        {f.anonymous && (
          <span className="inline-flex items-center gap-1 ml-auto text-[0.65rem] font-bold uppercase tracking-wider text-ink-muted">
            <EyeSlash size={12} weight="bold" /> Anonymous
          </span>
        )}
      </div>
      {f.comment && <p className="text-sm text-ink leading-relaxed whitespace-pre-line mt-2 mb-0">{f.comment}</p>}

      {f.reply && (
        <div className="mt-4 rounded-xl bg-[#eef3fb] border-l-4 border-[#1d4f91] px-4 py-3">
          <p className="text-[0.65rem] font-bold uppercase tracking-wider text-[#1d4f91] flex items-center gap-1.5 m-0">
            <ArrowBendDownRight size={13} weight="bold" /> Reply from {f.teacher.name}
            {f.replied_at && <span className="font-normal normal-case tracking-normal text-ink-muted whitespace-nowrap">· {timeAgo(f.replied_at)}</span>}
          </p>
          <p className="text-sm text-ink-strong leading-relaxed whitespace-pre-line mt-1.5 mb-0">{f.reply}</p>
        </div>
      )}

      <div className="flex gap-4 mt-4 pt-3 border-t border-[#eef1f6]">
        <button type="button" onClick={onEdit} className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1d4f91] bg-transparent border-none cursor-pointer p-0 hover:underline">
          <PencilSimple size={14} weight="bold" /> Edit
        </button>
        <button type="button" onClick={onDelete} className="inline-flex items-center gap-1.5 text-xs font-bold text-red-dark bg-transparent border-none cursor-pointer p-0 hover:underline">
          <Trash size={14} weight="bold" /> Delete
        </button>
      </div>
    </article>
  );
}
