"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowBendDownRight, ChatCircleText, EyeSlash, PencilSimple, Star } from "@phosphor-icons/react";
import PageLoader from "@/components/PageLoader";
import EmptyState from "@/components/EmptyState";
import UserAvatar from "@/components/UserAvatar";
import { RATING_WORDS, Stars } from "@/components/feedback/StarRating";
import { useToast } from "@/context/ToastContext";
import { api, errorMessage } from "@/lib/api";
import { timeAgo } from "@/lib/teach";
import { KIND_LABEL, type FeedbackKind, type FeedbackSummary, type ReceivedFeedback } from "@/lib/feedback";

interface Data {
  summary: FeedbackSummary;
  results: ReceivedFeedback[];
}

const KIND_TABS: { kind: FeedbackKind | ""; label: string }[] = [
  { kind: "", label: "All" },
  { kind: "COURSE", label: "Courses" },
  { kind: "LESSON", label: "Lessons" },
  { kind: "TUTOR", label: "Your teaching" },
];

/**
 * What students say about the teacher and their courses: averages, every rating and note, and a
 * reply box on each. Opening the page marks everything as seen; what was new stays marked here
 * until the page is left, so nothing slips by.
 */
export default function TeachFeedback() {
  const { push } = useToast();
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState("");
  const [kind, setKind] = useState<FeedbackKind | "">("");
  const [course, setCourse] = useState("");
  const [onlyNew, setOnlyNew] = useState(false);
  const newIds = useRef(new Set<number>());
  const markedRead = useRef(false);

  useEffect(() => {
    const query = new URLSearchParams();
    if (kind) query.set("kind", kind);
    if (course) query.set("course", course);
    if (onlyNew) query.set("new", "1");
    let alive = true;
    api<Data>(`/feedback/received/?${query}`)
      .then((d) => {
        if (!alive) return;
        d.results.forEach((f) => f.is_new && newIds.current.add(f.id));
        setData(d);
        if (!markedRead.current && d.summary.new > 0) {
          markedRead.current = true;
          api("/feedback/received/read/", { method: "POST" }).catch(() => undefined);
        }
      })
      .catch((err) => alive && setError(errorMessage(err)));
    return () => {
      alive = false;
    };
  }, [kind, course, onlyNew]);

  if (error) return <EmptyState title="Couldn't load feedback" description={error} ctaLabel="Try again" ctaOnClick={() => location.reload()} />;
  if (!data) return <PageLoader />;

  const { summary, results } = data;
  const kindCards: { kind: FeedbackKind; label: string }[] = [
    { kind: "COURSE", label: "Courses" },
    { kind: "LESSON", label: "Lessons" },
    { kind: "TUTOR", label: "Your teaching" },
  ];
  const most = Math.max(1, ...Object.values(summary.stars));

  const saved = (updated: ReceivedFeedback) =>
    setData((d) => d && { ...d, results: d.results.map((f) => (f.id === updated.id ? updated : f)) });

  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <p className="text-[0.7rem] font-bold uppercase tracking-[0.18em] text-gold-dark mb-2">Students&apos; voice</p>
          <h1 className="font-display text-3xl md:text-4xl font-semibold tracking-tight text-ink-strong">Feedback</h1>
          <p className="text-ink-muted mt-2 max-w-[640px]">
            Ratings and notes from your students on your courses, single lessons and your teaching. Reply to thank them
            or answer a question: they&apos;re told straight away.
          </p>
        </div>
        {newIds.current.size > 0 && (
          <span className="self-start sm:self-auto inline-flex items-center gap-2 bg-gold text-ink-strong text-xs font-bold px-4 py-2 rounded-full">
            {newIds.current.size} new since your last visit
          </span>
        )}
      </header>

      {summary.total === 0 ? (
        <div className="bg-white border-2 border-line rounded-2xl p-10 text-center">
          <ChatCircleText size={40} weight="bold" className="mx-auto text-ink-muted" />
          <p className="font-display text-xl font-semibold text-ink-strong mt-3">No feedback yet</p>
          <p className="text-sm text-ink-muted mt-1 max-w-[440px] mx-auto">
            When students rate your courses, lessons or teaching, it lands here and you get a notification.
          </p>
        </div>
      ) : (
        <>
          {/* Summary */}
          <section className="grid grid-cols-1 lg:grid-cols-[1.4fr_1fr] gap-4">
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
              <div className="col-span-3 sm:col-span-1 rounded-2xl bg-ink-strong text-white p-5 flex flex-col justify-between">
                <span className="text-[0.65rem] font-bold uppercase tracking-wider text-gold">Overall</span>
                <strong className="font-display text-4xl font-semibold leading-none mt-3">{summary.average?.toFixed(1) ?? "\u2014"}</strong>
                <span className="mt-2"><Stars value={summary.average ?? 0} size={14} /></span>
                <span className="text-xs text-white/60 mt-1">{summary.total} rating{summary.total === 1 ? "" : "s"}</span>
              </div>
              {kindCards.map(({ kind: k, label }) => {
                const row = summary.by_kind[k];
                return (
                  <div key={k} className="rounded-2xl bg-white border-2 border-line p-3.5 sm:p-5 flex flex-col justify-between min-w-0">
                    <span className="text-[0.6rem] sm:text-[0.65rem] font-bold uppercase tracking-wider text-ink-muted leading-tight">{label}</span>
                    <strong className="font-display text-2xl sm:text-3xl font-semibold text-ink-strong leading-none mt-3">{row.average?.toFixed(1) ?? "\u2014"}</strong>
                    <span className="text-xs text-ink-muted mt-2">{row.count} rating{row.count === 1 ? "" : "s"}</span>
                  </div>
                );
              })}
            </div>
            <div className="rounded-2xl bg-white border-2 border-line p-5">
              <span className="text-[0.65rem] font-bold uppercase tracking-wider text-ink-muted">How students rate you</span>
              <ul className="list-none p-0 m-0 mt-3 flex flex-col gap-2">
                {(["5", "4", "3", "2", "1"] as const).map((n) => (
                  <li key={n} className="flex items-center gap-3 text-xs">
                    <span className="w-7 inline-flex items-center gap-0.5 font-bold text-ink-strong">{n}<Star size={11} weight="fill" className="text-[#ff8a1f]" /></span>
                    <span className="flex-1 h-2 rounded-full bg-bg-soft overflow-hidden">
                      <span className="block h-full rounded-full bg-[#ff8a1f]" style={{ width: `${(100 * summary.stars[n]) / most}%` }} />
                    </span>
                    <span className="w-6 text-right tabular-nums text-ink-muted">{summary.stars[n]}</span>
                  </li>
                ))}
              </ul>
            </div>
          </section>

          {/* Filters */}
          <section className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="grid grid-cols-2 sm:flex gap-1 p-1 rounded-2xl sm:rounded-full bg-bg-soft border border-line sm:self-start" role="tablist" aria-label="Feedback about">
              {KIND_TABS.map(({ kind: k, label }) => {
                const count = k ? summary.by_kind[k].count : summary.total;
                return (
                  <button
                    key={label}
                    type="button"
                    role="tab"
                    aria-selected={kind === k}
                    onClick={() => setKind(k)}
                    className={`inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap border-none cursor-pointer transition-colors ${
                      kind === k ? "bg-ink-strong text-white" : "bg-transparent text-ink-muted hover:text-ink-strong"
                    }`}
                  >
                    {label}
                    <span className={`min-w-5 px-1.5 rounded-full text-[0.65rem] ${kind === k ? "bg-gold text-ink-strong" : "bg-white text-ink-muted"}`}>{count}</span>
                  </button>
                );
              })}
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <select
                value={course}
                onChange={(e) => setCourse(e.target.value)}
                aria-label="Course"
                className="border-2 border-line rounded-full bg-white px-4 py-2 text-xs font-bold text-ink-strong cursor-pointer hover:border-gold focus:border-gold focus:outline-none"
              >
                <option value="">All courses</option>
                {summary.courses.map((c) => <option key={c.id} value={c.id}>{c.title} ({c.count})</option>)}
              </select>
              <label className="inline-flex items-center gap-2 text-xs font-bold text-ink cursor-pointer">
                <input type="checkbox" checked={onlyNew} onChange={(e) => setOnlyNew(e.target.checked)} className="w-4 h-4 accent-gold" />
                Only new
              </label>
            </div>
          </section>

          {/* Feedback */}
          {results.length ? (
            <ul className="list-none p-0 m-0 grid grid-cols-1 xl:grid-cols-2 gap-4">
              {results.map((f) => (
                <li key={f.id}>
                  <ReceivedCard feedback={f} isNew={newIds.current.has(f.id)} onSaved={saved} onError={(m) => push(m, "error")} />
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-ink-muted text-center py-10">Nothing matches these filters.</p>
          )}
        </>
      )}
    </div>
  );
}

function ReceivedCard({ feedback: f, isNew, onSaved, onError }: {
  feedback: ReceivedFeedback;
  isNew: boolean;
  onSaved: (f: ReceivedFeedback) => void;
  onError: (message: string) => void;
}) {
  const [writing, setWriting] = useState(false);
  const [draft, setDraft] = useState(f.reply);
  const [saving, setSaving] = useState(false);
  const about = f.kind === "LESSON" ? f.lesson?.title : f.kind === "TUTOR" ? "Your teaching" : f.course.title;

  const send = async () => {
    setSaving(true);
    try {
      const updated = await api<ReceivedFeedback>(`/feedback/received/${f.id}/reply/`, { method: "POST", body: { reply: draft.trim() } });
      onSaved(updated);
      setWriting(false);
    } catch (err) {
      onError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <article className={`h-full bg-white border-2 rounded-2xl p-5 flex flex-col ${isNew ? "border-gold" : "border-line"}`}>
      <div className="flex items-center gap-3">
        {f.student ? (
          <UserAvatar name={f.student.name} src={f.student.avatar} color={f.student.avatar_color} className="w-10 h-10 text-sm" />
        ) : (
          <span className="w-10 h-10 rounded-full bg-bg-soft text-ink-muted flex items-center justify-center flex-shrink-0"><EyeSlash size={18} weight="bold" /></span>
        )}
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-ink-strong truncate">{f.student?.name ?? "Anonymous student"}</p>
          <p className="text-xs text-ink-muted">{timeAgo(f.updated_at)}</p>
        </div>
        {isNew && <span className="text-[0.65rem] font-bold uppercase tracking-wider bg-gold text-ink-strong px-2.5 py-1 rounded-full">New</span>}
      </div>

      <div className="mt-4">
        <p className="text-[0.65rem] font-bold uppercase tracking-wider text-gold-dark m-0">{KIND_LABEL[f.kind]}</p>
        <p className="text-sm font-semibold text-ink-strong m-0 truncate">{about}</p>
        {f.kind !== "COURSE" && <p className="text-xs text-ink-muted m-0 truncate">{f.course.title}</p>}
      </div>

      <div className="flex items-center gap-2 mt-3">
        <Stars value={f.rating} />
        <span className="text-xs font-semibold text-ink">{RATING_WORDS[f.rating]}</span>
      </div>
      {f.comment
        ? <p className="text-sm text-ink leading-relaxed whitespace-pre-line mt-2 mb-0">{f.comment}</p>
        : <p className="text-sm text-ink-muted italic mt-2 mb-0">No written comment.</p>}

      <div className="mt-auto pt-4">
        {writing ? (
          <div className="flex flex-col gap-2 border-t border-line pt-4">
            <label htmlFor={`reply-${f.id}`} className="text-xs font-bold text-ink-strong uppercase tracking-wider">Your reply</label>
            <textarea
              id={`reply-${f.id}`}
              rows={3}
              value={draft}
              maxLength={2000}
              autoFocus
              onChange={(e) => setDraft(e.target.value)}
              placeholder={f.student ? `Reply to ${f.student.name.split(" ")[0]}\u2026` : "Reply to this student\u2026"}
              className="w-full px-4 py-3 bg-bg-soft border-2 border-line rounded-xl text-sm text-ink-strong focus:border-gold focus:outline-none resize-y"
            />
            <div className="flex gap-2">
              <button type="button" onClick={send} disabled={saving || (!draft.trim() && !f.reply)} className="btn btn-sm btn-primary disabled:opacity-50">
                {saving ? "Sending\u2026" : draft.trim() ? "Send reply" : "Remove reply"}
              </button>
              <button type="button" onClick={() => { setWriting(false); setDraft(f.reply); }} disabled={saving} className="btn btn-sm btn-outline-neutral">Cancel</button>
            </div>
          </div>
        ) : f.reply ? (
          <div className="rounded-xl bg-gold-soft border-l-4 border-gold px-4 py-3">
            <div className="flex items-center justify-between gap-3">
              <p className="text-[0.65rem] font-bold uppercase tracking-wider text-gold-dark flex items-center gap-1.5 m-0">
                <ArrowBendDownRight size={13} weight="bold" /> Your reply
                {f.replied_at && <span className="font-normal normal-case tracking-normal text-ink-muted">· {timeAgo(f.replied_at)}</span>}
              </p>
              <button type="button" onClick={() => setWriting(true)} className="inline-flex items-center gap-1 text-xs font-bold text-gold-dark bg-transparent border-none cursor-pointer p-0 hover:underline">
                <PencilSimple size={13} weight="bold" /> Edit
              </button>
            </div>
            <p className="text-sm text-ink-strong leading-relaxed whitespace-pre-line mt-1.5 mb-0">{f.reply}</p>
          </div>
        ) : (
          <button type="button" onClick={() => setWriting(true)} className="inline-flex items-center gap-2 text-sm font-bold text-gold-dark bg-transparent border-none cursor-pointer p-0 hover:underline">
            <ArrowBendDownRight size={16} weight="bold" /> Reply
          </button>
        )}
      </div>
    </article>
  );
}
