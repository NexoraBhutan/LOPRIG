"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { MagnifyingGlass, List, X, Fire } from "@phosphor-icons/react";
import { usesSiteChrome } from "@/utils/routes";
import { useAuth } from "@/context/AuthContext";
import { useEnrollment } from "@/context/EnrollmentContext";
import Logo from "@/components/Logo";
import UserAvatar from "@/components/UserAvatar";
import NotificationBell from "@/components/NotificationBell";
import SiteSearch from "@/components/SiteSearch";
import type { NavLinkItem } from "@/types";

const PUBLIC_LINKS: NavLinkItem[] = [
  { to: "/", label: "Home" },
  { to: "/courses", label: "Courses" },
  { to: "/categories", label: "Categories" },
  { to: "/about", label: "About" },
];

// Signed-in students get their own home and the help centre instead of the marketing pages.
const LEARNER_LINKS: NavLinkItem[] = [
  { to: "/dashboard", label: "Home" },
  { to: "/courses", label: "Courses" },
  { to: "/categories", label: "Categories" },
  { to: "/feedback", label: "Feedback" },
  { to: "/help", label: "Help" },
];

/**
 * react-router's NavLink had an `isActive` render prop; App Router has no
 * equivalent, so active state is derived from usePathname instead.
 */
function useIsActive() {
  const pathname = usePathname() ?? "/";
  return useCallback(
    (to: string, end = false) => {
      if (end) return pathname === to;
      return pathname === to || pathname.startsWith(`${to}/`);
    },
    [pathname]
  );
}

export default function Navbar() {
  const { user } = useAuth();
  const { streak } = useEnrollment();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const pathname = usePathname() ?? "/";
  const isActive = useIsActive();
  const isTeacher = user?.role === "TEACHER";
  const isAdmin = user?.role === "ADMIN";
  const isStudent = user?.role === "STUDENT";

  // The phone menu adds what this role uses: learners get their learning pages, teachers and
  // admins their portal, and everyone their profile (where logging out is).
  const accountLinks = isAdmin
    ? [{ to: "/admin", label: "Admin dashboard" }]
    : isTeacher
      ? [{ to: "/teach", label: "Teacher portal" }]
      : [
          { to: "/dashboard", label: "Home" },
          { to: "/my-learning", label: "My Learning" },
        ];
  const menuLinks = [...accountLinks, { to: "/profile", label: "Profile" }];

  useEffect(() => {
    const sentinel = document.createElement("div");
    sentinel.style.cssText = "position:absolute;top:12px;height:1px;width:1px;pointer-events:none;";
    document.body.prepend(sentinel);
    const io = new IntersectionObserver(([e]) => setScrolled(!e.isIntersecting));
    io.observe(sentinel);
    return () => { io.disconnect(); sentinel.remove(); };
  }, []);

  // Focus trap for mobile menu
  useEffect(() => {
    if (!menuOpen) return;
    const menuEl = menuRef.current;
    const focusable = menuEl?.querySelectorAll<HTMLElement>('a, button, [tabindex]:not([tabindex="-1"])');
    if (focusable?.length) focusable[0].focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") { setMenuOpen(false); return; }
      if (e.key !== "Tab" || !menuEl || !focusable?.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last?.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first?.focus(); }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [menuOpen]);

  const closeSearch = useCallback(() => setSearchOpen(false), []);

  const closeMenu = useCallback(() => setMenuOpen(false), []);
  const NAV_LINKS = isStudent ? LEARNER_LINKS : PUBLIC_LINKS;
  const homeHref = isStudent ? "/dashboard" : "/";
  const navClass = (to: string, end = false) =>
    `px-4 py-2 rounded-full text-sm font-medium transition-colors ${isActive(to, end) ? (isStudent ? "bg-[#10213a] text-white" : "bg-ink-strong text-white") : "text-ink hover:bg-white"}`;
  const mobileNavClass = (to: string, end = false) =>
    `px-5 py-3.5 rounded-xl text-base font-medium transition-colors no-underline ${isActive(to, end) ? "bg-gold-soft text-gold-dark" : "text-ink hover:bg-bg-soft"}`;

  if (!usesSiteChrome(pathname)) return null;

  return (
    <header className="fixed top-4 left-0 right-0 z-50 flex justify-center px-3 sm:px-4 pointer-events-none">
      {/* data-site-nav: the Profile badge's lanyard hangs from this bar's bottom edge. */}
      <div data-site-nav className={`pointer-events-auto w-full max-w-[1280px] flex items-center justify-between h-[64px] pl-4 pr-2 sm:pl-5 sm:pr-3 rounded-full transition-all duration-500 ${scrolled ? "aw-glass-pill shadow-elevated" : "bg-white/50 backdrop-blur-md border border-white/50 shadow-soft"}`}>
        {/* A smaller logo on narrow phones, so search, bell, profile and the menu button all still fit. */}
        <Link href={homeHref} className="flex-shrink-0" onClick={closeMenu}>
          <span className="min-[400px]:hidden"><Logo size="sm" tone="gold" /></span>
          <span className="hidden min-[400px]:inline"><Logo tone="gold" /></span>
        </Link>

        <nav className="hidden lg:flex items-center gap-1 bg-white/45 rounded-full p-1" aria-label="Primary">
          {NAV_LINKS.map((link) => (
            <Link key={link.to} href={link.to} className={navClass(link.to, link.to === homeHref)}>
              {link.label}
            </Link>
          ))}
          {user && isAdmin && (
            <Link href="/admin" className={navClass("/admin")}>
              Admin
            </Link>
          )}
          {user && !isAdmin && (isTeacher ? (
            <Link href="/teach" className={navClass("/teach")}>
              Teach
            </Link>
          ) : (
            <Link href="/my-learning" className={navClass("/my-learning")}>
              My Learning
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-0.5 sm:gap-2">
          <button className="w-10 h-10 rounded-full flex items-center justify-center text-ink-strong hover:bg-white/60 transition-colors bg-transparent border-none cursor-pointer" aria-label="Search courses" aria-expanded={searchOpen} onClick={() => { setSearchOpen((s) => !s); setMenuOpen(false); }}>
            <MagnifyingGlass size={16} weight="bold" />
          </button>

          {user ? (
            <>
              {isStudent && <div className="hidden sm:flex items-center gap-2" aria-label="Learning streak">
                <span className="inline-flex items-center gap-1.5 bg-gold-soft text-gold-dark text-xs font-bold px-3 py-1.5 rounded-full" title={`${streak}-day streak`}>
                  <Fire size={14} weight="fill" /> {streak}
                </span>
              </div>}
              <NotificationBell />
              {/* Straight to the profile page; logging out lives there, behind a confirmation. */}
              <Link
                href="/profile"
                onClick={closeMenu}
                aria-label={`Your profile, ${user.name}`}
                className={`flex items-center gap-2 px-1 sm:px-2 py-1 rounded-full no-underline transition-colors ${isActive("/profile") ? "bg-white ring-2 ring-[#10213a]/15" : "hover:bg-bg-soft"}`}
              >
                <UserAvatar name={user.name} src={user.avatar} color={user.avatarColor} className="w-8 h-8 text-xs" />
                <span className="hidden sm:block text-sm font-medium text-ink-strong pr-1">{user.name.split(" ")[0]}</span>
              </Link>
            </>
          ) : (
            <div className="hidden lg:flex items-center gap-2">
              <Link href="/login" className="inline-flex items-center rounded-full bg-white px-5 py-2.5 text-xs font-bold text-ink-strong border border-line-strong hover:border-ink-strong transition-colors no-underline">Log In</Link>
              <Link href="/signup" className="inline-flex items-center bg-ink-strong text-white rounded-full px-5 py-2.5 text-xs font-bold border border-ink-strong hover:bg-black transition-colors no-underline">Sign Up</Link>
            </div>
          )}

          <button className="lg:hidden w-10 h-10 rounded-full flex items-center justify-center text-ink-strong hover:bg-white/60 transition-colors bg-transparent border-none cursor-pointer" aria-label="Toggle menu" onClick={() => { setMenuOpen((m) => !m); setSearchOpen(false); }}>
            {menuOpen ? <X size={18} weight="bold" /> : <List size={18} weight="bold" />}
          </button>
        </div>
      </div>

      {/* Search Panel */}
      <AnimatePresence>
        {searchOpen && (
          <motion.div
            initial={{ opacity: 0, y: -10, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.98 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="absolute top-[76px] left-4 right-4 mx-auto max-w-[760px] bg-white/97 backdrop-blur-xl border border-line rounded-3xl shadow-elevated z-40 overflow-y-auto max-h-[75dvh] pointer-events-auto"
          >
            <SiteSearch onClose={closeSearch} />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Mobile Menu — with focus trap */}
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            ref={menuRef}
            initial={{ opacity: 0, y: -12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -12, scale: 0.98 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="absolute top-[76px] left-4 right-4 mx-auto max-w-[1280px] bg-white/95 backdrop-blur-xl border border-line rounded-2xl shadow-elevated z-40 lg:hidden overflow-y-auto pointer-events-auto max-h-[70dvh]"
          >
            <nav className="flex flex-col p-6 gap-1">
              {NAV_LINKS.map((link) => (
                <Link key={link.to} href={link.to} onClick={closeMenu} className={mobileNavClass(link.to, link.to === homeHref)}>
                  {link.label}
                </Link>
              ))}
              {user ? (
                <>
                  {menuLinks.filter(({ to }) => !NAV_LINKS.some((n) => n.to === to)).map(({ to, label }) => (
                    <Link key={to} href={to} onClick={closeMenu} className={mobileNavClass(to)}>{label}</Link>
                  ))}
                </>
              ) : (
                <div className="flex flex-col gap-3 mt-4">
                  <Link href="/login" className="w-full text-center border-2 border-line-strong rounded-[4px] bg-white px-5 py-3 text-xs font-bold text-ink-strong hover:border-gold transition-colors no-underline" onClick={closeMenu}>Log In</Link>
                  <Link href="/signup" className="w-full text-center bg-gold text-ink-strong rounded-[4px] px-5 py-3 text-xs font-bold border-2 border-gold hover:bg-gold-dark hover:border-gold-dark transition-colors no-underline" onClick={closeMenu}>Sign Up</Link>
                </div>
              )}
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}