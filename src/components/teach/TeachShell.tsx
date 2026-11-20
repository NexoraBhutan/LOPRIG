"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { SquaresFour, BookOpen, PlusCircle, Exam, ChatCircleText, Star } from "@phosphor-icons/react";
import PortalShell, { type PortalNavItem } from "@/components/portal/PortalShell";
import { api } from "@/lib/api";
import { COMMENTS_CHANGED, type TeachSummary } from "@/lib/teach";

const NAV: PortalNavItem[] = [
  { href: "/teach", label: "Dashboard", icon: SquaresFour },
  {
    href: "/teach/courses",
    label: "My courses",
    icon: BookOpen,
    match: (p) => p.startsWith("/teach/courses") && p !== "/teach/courses/new",
  },
  { href: "/teach/courses/new", label: "New course", icon: PlusCircle },
  { href: "/teach/reviews", label: "Reviews", icon: Exam },
  { href: "/teach/comments", label: "Comments", icon: ChatCircleText },
  { href: "/teach/feedback", label: "Feedback", icon: Star },
];

// A teacher still on an emailed temporary password never reaches this shell: PasswordSetupGuard
// sends them to /set-password first.
export default function TeachShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [pending, setPending] = useState(0);
  const [newFeedback, setNewFeedback] = useState(0);
  const [openComments, setOpenComments] = useState(0);

  // Answers waiting to be marked; refreshed on every page change so it drops as the teacher marks them.
  useEffect(() => {
    api<TeachSummary>("/teach/summary/").then((s) => setPending(s.pending_reviews)).catch(() => undefined);
    // Feedback students sent that the teacher hasn't seen yet.
    api<{ count: number }>("/feedback/received/unread/").then((r) => setNewFeedback(r.count)).catch(() => undefined);
  }, [pathname]);

  // Comment threads waiting for the teacher's answer: on every page change, and after each reply.
  useEffect(() => {
    const load = () => api<{ count: number }>("/learning/comments/received/open/").then((r) => setOpenComments(r.count)).catch(() => undefined);
    load();
    window.addEventListener(COMMENTS_CHANGED, load);
    return () => window.removeEventListener(COMMENTS_CHANGED, load);
  }, [pathname]);

  const badges: Record<string, number> = { "/teach/reviews": pending, "/teach/comments": openComments, "/teach/feedback": newFeedback };
  const nav = NAV.map((item) => (item.href in badges ? { ...item, badge: badges[item.href] } : item));
  return (
    <PortalShell label="Teacher portal" home="/teach" nav={nav} theme="warm">
      {children}
    </PortalShell>
  );
}
