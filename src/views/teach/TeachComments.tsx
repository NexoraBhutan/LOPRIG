"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowBendDownRight, ChatCircleText, CheckCircle, MagnifyingGlass, PlayCircle, Trash } from "@phosphor-icons/react";
import PageLoader from "@/components/PageLoader";
import EmptyState from "@/components/EmptyState";
import UserAvatar from "@/components/UserAvatar";
import ConfirmDialog from "@/components/ConfirmDialog";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { api, errorMessage } from "@/lib/api";
import { COMMENTS_CHANGED, timeAgo } from "@/lib/teach";

const BODY_MAX = 2000;

interface Message {
  id: number;
  body: string;
  created_at: string;
  parent: number | null;
  author: { name: string; avatar: string; avatar_color: string; role: string };
  is_instructor: boolean;
  can_delete: boolean;
  replies: Message[];
}

interface Thread extends Message {
  lesson: { id: number; title: string };
  course: { slug: string; title: string };
  needs_reply: boolean;
  last_at: string;
}

interface Inbox {
  summary: { total: number; open: number; courses: { slug: string; title: string; count: number }[] };
  results: Thread[];
}

type Status = "open" | "answered" | "";

/**
 * Every comment students leave under the teacher's lesson videos, in one place. Threads still
 * waiting for an answer come first; a reply here appears under the video for the student, who is
 * notified, and a student's follow-up puts the thread back in "Waiting for you".
 */
export default function TeachComments() {
  const { push } = useToast();
  const linked = Number(useSearchParams().get("thread")) || null;
  const [data, setData] = useState<Inbox | null>(null);
  const [error, setError] = useState("");
  // A notification link opens everything, so the linked thread shows whatever its state.
  const [status, setStatus] = useState<Status>(linked ? "" : "open");
  const [course, setCourse] = useState("");
  const [search, setSearch] = useState("");
  const [q, setQ] = useState("");
  const [deleting, setDeleting] = useState<{ message: Message; thread: Thread } | null>(null);
  const [busy, setBusy] = useState(false);
  const scrolled = useRef(false);

  useEffect(() => {
    const t = setTimeout(() => setQ(search.trim()), 300);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => {
    const query = new URLSearchParams();
    if (status) query.set("status", status);
    if (course) query.set("course", course);
    if (q) query.set("q", q);
    let alive = true;
    api<Inbox>(`/learning/comments/received/?${query}`)
      .then((d) => alive && setData(d))
      .catch((err) => alive && setError(errorMessage(err)));
    return () => {
      alive = false;
    };
  }, [status, course, q]);

  // Bring the thread a notification pointed at into view, once.
  useEffect(() => {
    if (!data || !linked || scrolled.current) return;
    scrolled.current = true;
    document.getElementById(`thread-${linked}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [data, linked]);

  if (error) return <EmptyState title="Couldn't load comments" description={error} ctaLabel="Try again" ctaOnClick={() => location.reload()} />;
  if (!data) return <PageLoader />;

  const { summary, results } = data;
  const changed = () => window.dispatchEvent(new Event(COMMENTS_CHANGED));

  const replied = (thread: Thread, reply: Message) => {
    setData((d) => d && {
      summary: { ...d.summary, open: Math.max(0, d.summary.open - Number(thread.needs_reply)) },
      results: d.results.map((t) =>
        t.id === thread.id ? { ...t, replies: [...t.replies, reply], needs_reply: false, last_at: reply.created_at } : t,
      ),
    });
    changed();
  };

  const remove = async () => {
    if (!deleting) return;
    const { message, thread } = deleting;
    setBusy(true);
    try {
      await api(`/learning/comments/${message.id}/`, { method: "DELETE" });
      setData((d) => {
        if (!d) return d;
        if (message.id === thread.id) {
          return {
            summary: { ...d.summary, total: d.summary.total - 1, open: d.summary.open - Number(thread.needs_reply) },
            results: d.results.filter((t) => t.id !== thread.id),
          };
        }
        const replies = thread.replies.filter((r) => r.id !== message.id);
        const needs = !(replies.at(-1) ?? thread).is_instructor;
        return {
          summary: { ...d.summary, open: d.summary.open + Number(needs) - Number(thread.needs_reply) },
          results: d.results.map((t) => (t.id === thread.id ? { ...t, replies, needs_reply: needs } : t)),
        };
      });
      changed();
      setDeleting(null);
    } catch (err) {
      push(errorMessage(err), "error");
    } finally {
      setBusy(false);
    }
  };

  const tabs: { value: Status; label: string; count: number }[] = [
    { value: "open", label: "Waiting for you", count: summary.open },
    { value: "answered", label: "Answered", count: summary.total - summary.open },
    { value: "", label: "All", count: summary.total },
  ];

  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <p className="text-[0.7rem] font-bold uppercase tracking-[0.18em] text-gold-dark mb-2">Students&apos; questions</p>
          <h1 className="font-display text-3xl md:text-4xl font-semibold tracking-tight text-ink-strong">Comments</h1>
          <p className="text-ink-muted mt-2 max-w-[640px]">
            What students write under your lesson videos. Your reply shows under the video marked
            <strong className="text-ink-strong"> Instructor</strong>, and the student gets a notification.
          </p>
        </div>
        {summary.open > 0 && (
          <span className="self-start sm:self-auto inline-flex items-center gap-2 bg-gold text-ink-strong text-xs font-bold px-4 py-2 rounded-full">
            {summary.open} waiting for a reply
          </span>
        )}
      </header>

      {summary.total === 0 ? (
        <div className="bg-white border-2 border-line rounded-2xl p-10 text-center">
          <ChatCircleText size={40} weight="bold" className="mx-auto text-ink-muted" />
          <p className="font-display text-xl font-semibold text-ink-strong mt-3">No comments yet</p>
          <p className="text-sm text-ink-muted mt-1 max-w-[440px] mx-auto">
            When students ask a question or comment under one of your lessons, it shows up here and you get a notification.
          </p>
        </div>
      ) : (
        <>
          <section className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="grid grid-cols-3 sm:flex gap-1 p-1 rounded-2xl sm:rounded-full bg-bg-soft border border-line sm:self-start" role="tablist" aria-label="Show">
              {tabs.map((t) => (
                <button
                  key={t.label}
                  type="button"
                  role="tab"
                  aria-selected={status === t.value}
                  onClick={() => setStatus(t.value)}
                  className={`inline-flex items-center justify-center gap-1.5 px-2 sm:px-4 py-2 rounded-full text-xs font-bold leading-tight text-center sm:whitespace-nowrap border-none cursor-pointer transition-colors ${
                    status === t.value ? "bg-ink-strong text-white" : "bg-transparent text-ink-muted hover:text-ink-strong"
                  }`}
                >
                  {t.label}
                  <span className={`min-w-5 px-1.5 rounded-full text-[0.65rem] ${status === t.value ? "bg-gold text-ink-strong" : "bg-white text-ink-muted"}`}>{t.count}</span>
                </button>
              ))}
            </div>
            <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-3">
              <label className="relative">
                <span className="sr-only">Search comments</span>
                <MagnifyingGlass size={15} weight="bold" className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-muted pointer-events-none" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search comments, students, lessons"
                  className="w-full sm:w-[260px] border-2 border-line rounded-full bg-white pl-9 pr-4 py-2 text-xs text-ink-strong placeholder:text-ink-muted focus:border-gold focus:outline-none"
                />
              </label>
              <select
                value={course}
                onChange={(e) => setCourse(e.target.value)}
                aria-label="Course"
                className="w-full sm:w-auto border-2 border-line rounded-full bg-white px-4 py-2 text-xs font-bold text-ink-strong cursor-pointer hover:border-gold focus:border-gold focus:outline-none"
              >
                <option value="">All courses</option>
                {summary.courses.map((c) => <option key={c.slug} value={c.slug}>{c.title} ({c.count})</option>)}
              </select>
            </div>
          </section>

          {results.length ? (
            <ul className="list-none p-0 m-0 flex flex-col gap-4">
              {results.map((t) => (
                <li key={t.id} id={`thread-${t.id}`} className="scroll-mt-28">
                  <ThreadCard
                    thread={t}
                    highlighted={t.id === linked}
                    onReplied={(reply) => replied(t, reply)}
                    onDelete={(message) => setDeleting({ message, thread: t })}
                    onError={(m) => push(m, "error")}
                  />
                </li>
              ))}
            </ul>
          ) : (
            <div className="text-center py-12">
              {status === "open" && !course && !q ? (
                <>
                  <CheckCircle size={36} weight="bold" className="mx-auto text-emerald-600" />
                  <p className="font-semibold text-ink-strong mt-2">You&apos;re all caught up</p>
                  <p className="text-sm text-ink-muted mt-1">Every comment has an answer from you.</p>
                </>
              ) : (
                <p className="text-sm text-ink-muted">Nothing matches these filters.</p>
              )}
            </div>
          )}
        </>
      )}

      <ConfirmDialog
        open={deleting !== null}
        title={deleting && deleting.message.id === deleting.thread.id && deleting.thread.replies.length ? "Delete this comment and its replies?" : "Delete this comment?"}
        message="It disappears from under the video for everyone. This can't be undone."
        confirmLabel="Delete"
        busy={busy}
        icon={<Trash size={22} weight="bold" />}
        onConfirm={remove}
        onCancel={() => setDeleting(null)}
      />
    </div>
  );
}

function ThreadCard({ thread: t, highlighted, onReplied, onDelete, onError }: {
  thread: Thread;
  highlighted: boolean;
  onReplied: (reply: Message) => void;
  onDelete: (message: Message) => void;
  onError: (message: string) => void;
}) {
  const { user } = useAuth();
  const [writing, setWriting] = useState(false);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const first = t.author.name.split(" ")[0];

  const cancel = () => {
    setDraft("");
    setWriting(false);
  };

  const send = async () => {
    const body = draft.trim();
    if (!body || sending) return;
    setSending(true);
    try {
      const reply = await api<Message>(`/learning/lessons/${t.lesson.id}/comments/`, { method: "POST", body: { body, parent: t.id } });
      onReplied(reply);
      cancel();
    } catch (err) {
      onError(errorMessage(err));
    } finally {
      setSending(false);
    }
  };

  return (
    <article className={`bg-white border-2 rounded-2xl overflow-hidden transition-shadow ${
      highlighted ? "border-gold shadow-elevated" : t.needs_reply ? "border-gold/50" : "border-line"
    }`}>
      <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 bg-bg-soft border-b border-line">
        <Link href={`/teach/courses/${t.course.slug}`} className="min-w-0 flex items-center gap-2 text-xs no-underline group">
          <PlayCircle size={16} weight="bold" className="text-gold-dark flex-shrink-0" />
          <span className="font-bold text-ink-strong truncate group-hover:underline">{t.lesson.title}</span>
          <span className="text-ink-muted truncate hidden sm:inline">· {t.course.title}</span>
        </Link>
        {t.needs_reply ? (
          <span className="text-[0.65rem] font-bold uppercase tracking-wider bg-gold text-ink-strong px-2.5 py-1 rounded-full">Waiting for you</span>
        ) : (
          <span className="inline-flex items-center gap-1 text-[0.65rem] font-bold uppercase tracking-wider bg-emerald-50 text-emerald-700 px-2.5 py-1 rounded-full">
            <CheckCircle size={12} weight="bold" /> Answered
          </span>
        )}
      </div>

      <div className="p-5">
        <MessageRow message={t} onDelete={onDelete} />

        {t.replies.length > 0 && (
          <div className="mt-4 ml-5 pl-5 border-l-2 border-line flex flex-col gap-4">
            {t.replies.map((r) => <MessageRow key={r.id} message={r} small onDelete={onDelete} />)}
          </div>
        )}

        <div className="mt-4 ml-5 pl-5">
          {t.needs_reply || writing ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                send();
              }}
              className="flex gap-3"
            >
              {user && <UserAvatar name={user.name} src={user.avatar} color={user.avatarColor} className="w-8 h-8 text-xs mt-1" />}
              <div className="flex-1 min-w-0">
                <textarea
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  onFocus={() => setWriting(true)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) send();
                    if (e.key === "Escape") cancel();
                  }}
                  rows={writing ? 3 : 1}
                  maxLength={BODY_MAX}
                  autoFocus={writing && !t.needs_reply}
                  placeholder={`Reply to ${first}…`}
                  aria-label={`Reply to ${t.author.name}`}
                  className="w-full resize-none px-4 py-2.5 bg-bg-soft border-2 border-line rounded-xl text-sm text-ink-strong placeholder:text-ink-muted focus:border-gold focus:bg-white focus:outline-none transition-colors"
                />
                {writing && (
                  <div className="flex items-center justify-end gap-2 mt-2">
                    <span className="mr-auto text-xs text-ink-muted hidden sm:inline">Ctrl + Enter to send</span>
                    <button type="button" onClick={cancel} disabled={sending} className="btn btn-sm btn-outline-neutral">
                      Cancel
                    </button>
                    <button type="submit" disabled={!draft.trim() || sending} className="btn btn-sm btn-primary disabled:opacity-50">
                      {sending ? "Sending…" : "Send reply"}
                    </button>
                  </div>
                )}
              </div>
            </form>
          ) : (
            <button type="button" onClick={() => setWriting(true)} className="inline-flex items-center gap-2 text-sm font-bold text-gold-dark bg-transparent border-none cursor-pointer p-0 hover:underline">
              <ArrowBendDownRight size={16} weight="bold" /> Reply again
            </button>
          )}
        </div>
      </div>
    </article>
  );
}

function MessageRow({ message: m, small = false, onDelete }: { message: Message; small?: boolean; onDelete: (m: Message) => void }) {
  return (
    <div className="flex gap-3 group">
      <UserAvatar name={m.author.name} src={m.author.avatar} color={m.author.avatar_color} className={small ? "w-8 h-8 text-xs" : "w-10 h-10 text-sm"} />
      <div className="flex-1 min-w-0">
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs m-0">
          <span className={`font-bold ${m.is_instructor ? "bg-ink-strong text-white px-2 py-0.5 rounded-full" : "text-ink-strong"}`}>
            {m.is_instructor ? "You" : m.author.name}
          </span>
          {m.is_instructor && <span className="font-bold text-gold-dark uppercase tracking-wider text-[0.6rem]">Instructor</span>}
          <time dateTime={m.created_at} title={new Date(m.created_at).toLocaleString()} className="text-ink-muted">
            {timeAgo(m.created_at)}
          </time>
        </p>
        <p className="mt-1 mb-0 text-sm text-ink leading-relaxed whitespace-pre-line break-words">{m.body}</p>
      </div>
      {m.can_delete && (
        <button
          type="button"
          onClick={() => onDelete(m)}
          aria-label={m.is_instructor ? "Delete your reply" : `Delete ${m.author.name}'s comment`}
          className="self-start p-1.5 rounded-full text-ink-muted bg-transparent border-none cursor-pointer hover:text-red-600 hover:bg-red-soft opacity-60 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity"
        >
          <Trash size={15} weight="bold" />
        </button>
      )}
    </div>
  );
}
