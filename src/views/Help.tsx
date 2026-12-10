"use client";

import { useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  CaretDown, Compass, Wallet, PlayCircle, Certificate, UserCircle, EnvelopeSimple, GraduationCap, Scroll,
} from "@phosphor-icons/react";
import LearnerHero from "@/components/learner/LearnerHero";

// Where students write to; set NEXT_PUBLIC_SUPPORT_EMAIL to a dedicated support inbox.
const SUPPORT_EMAIL = process.env.NEXT_PUBLIC_SUPPORT_EMAIL || "loprig26@gmail.com";

const TOPICS = [
  {
    id: "start", title: "Getting started", icon: Compass,
    faqs: [
      { q: "How do I join a course?", a: "Open Courses, pick a course and press Enroll. Free courses open straight away; paid ones open after your payment is checked. Every course you join is listed in My Learning." },
      { q: "Why do I have to log in to see a course?", a: "A course page lists its lessons, and the videos belong to the teachers who made them. Logging in keeps them safe and lets Lop-rig remember your progress." },
      { q: "Can I learn on my phone?", a: "Yes. Lop-rig works in the browser on phones, tablets and computers. Your progress follows you to whichever device you use." },
    ],
  },
  {
    id: "payments", title: "Payments", icon: Wallet,
    faqs: [
      { q: "How do I pay for a course?", a: "At checkout, pay straight from your bank account through the RMA payment gateway, or scan Lop-rig's QR code with mBoB, mPAY, DK Bank or any Bhutanese bank app and send the journal number with a screenshot." },
      { q: "I paid. When does my course open?", a: "An admin checks each payment against the bank statement, usually within a day. You'll get an email and a notification, and the course opens in My Learning, where it shows as “Unlocking” until then." },
      { q: "My payment wasn't accepted. What now?", a: "My Learning shows a red note with the reason. Check the journal number and amount, then press Try again to send it once more." },
      { q: "Is my bank T-PIN stored?", a: "No. Your T-PIN goes to the bank only. Lop-rig never stores it, and keeps only the last four digits of your account number on the receipt." },
    ],
  },
  {
    id: "learning", title: "Lessons and videos", icon: PlayCircle,
    faqs: [
      { q: "A video won't play.", a: "Refresh the page and check your connection. If it still won't play, the teacher may still be uploading it; try again later or write to us with the course and lesson name." },
      { q: "Can I watch without internet?", a: "Yes, for courses you're enrolled in. Press Download for offline in the lesson to save it inside Lop-rig for offline viewing. It plays only in Lop-rig's own player and is kept for a limited time." },
      { q: "What are streaks and XP?", a: "Your streak counts the days in a row you've learned something. You earn 10 XP for every lesson you finish and 100 XP for each course you complete. Both are shown at the top of your Home and My Learning." },
    ],
  },
  {
    id: "certificates", title: "Certificates", icon: Certificate,
    faqs: [
      { q: "How do I get a certificate?", a: "Finish every lesson in the course and pass its chapter quizzes. The certificate is issued automatically; open it from My Learning with the Certificate button." },
      { q: "Can someone check my certificate is real?", a: "Yes. Every certificate has its own code and page on Lop-rig, so an employer or school can open the link and see it." },
    ],
  },
  {
    id: "account", title: "Your account", icon: UserCircle,
    faqs: [
      { q: "How do I change my name, photo or password?", a: "Open Profile from the menu under your name. You can update your details and password there." },
      { q: "I forgot my password.", a: "On the login page press Forgot password? and we'll email you a code to set a new one." },
    ],
  },
] as const;

export default function Help() {
  const [open, setOpen] = useState<string>("start-0");

  return (
    <main className="overflow-x-hidden w-full max-w-full bg-[#f3f5f9] pb-24 md:pb-32">
      <LearnerHero
        eyebrow="Help centre"
        title="How can we help?"
        subtitle="Answers about joining courses, paying, watching lessons and certificates. Can't find yours? Write to us at the bottom of the page."
      >
        <nav aria-label="Help topics" className="flex flex-wrap gap-2 mt-8">
          {TOPICS.map(({ id, title, icon: Icon }) => (
            <a key={id} href={`#${id}`} className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white border border-[#e3e8f0] text-sm font-semibold text-ink-strong no-underline shadow-[0_4px_14px_rgba(16,33,58,0.05)] hover:border-[#1d4f91] hover:text-[#1d4f91] transition-colors">
              <Icon size={15} weight="bold" /> {title}
            </a>
          ))}
        </nav>
      </LearnerHero>

      <div id="faq" className="box-content max-w-[1180px] mx-auto px-5 sm:px-8 lg:px-16 pt-10 grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-8 items-start">
        <div className="flex flex-col gap-6">
          {TOPICS.map(({ id, title, icon: Icon, faqs }) => (
            <section key={id} id={id} className="scroll-mt-28 bg-white rounded-2xl border border-[#e3e8f0] overflow-hidden">
              <h2 className="flex items-center gap-3 px-6 pt-5 pb-4 border-b border-[#e3e8f0] font-display text-xl font-semibold text-ink-strong">
                {/* A plain outline icon, like the navbar search and bell icons. */}
                <Icon size={24} weight="bold" className="text-ink flex-shrink-0" />
                {title}
              </h2>
              <ul className="list-none p-0 m-0 divide-y divide-[#eef1f6]">
                {faqs.map((f, i) => {
                  const key = `${id}-${i}`;
                  const isOpen = open === key;
                  return (
                    <li key={key}>
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        aria-controls={`${key}-answer`}
                        onClick={() => setOpen(isOpen ? "" : key)}
                        className="w-full flex items-center justify-between gap-4 px-6 py-4 text-left bg-transparent border-none cursor-pointer text-[0.95rem] font-semibold text-ink-strong hover:text-[#1d4f91] transition-colors"
                      >
                        {f.q}
                        <CaretDown size={16} className={`flex-shrink-0 text-ink-muted transition-transform duration-300 ${isOpen ? "rotate-180" : ""}`} />
                      </button>
                      <AnimatePresence initial={false}>
                        {isOpen && (
                          <motion.div
                            id={`${key}-answer`}
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: "auto", opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                            className="overflow-hidden"
                          >
                            <p className="px-6 pb-5 text-sm leading-relaxed text-ink">{f.a}</p>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>

        <aside className="lg:sticky lg:top-28 flex flex-col gap-4">
          <section id="contact" className="scroll-mt-28 rounded-2xl bg-[#10213a] text-white p-6 relative overflow-hidden">
            <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(ellipse_at_100%_0%,rgba(255,182,6,0.2)_0%,transparent_60%)]" />
            <div className="relative">
              <EnvelopeSimple size={34} weight="bold" className="text-gold mb-3" />
              <h2 className="font-display text-xl font-semibold text-white">Still need help?</h2>
              <p className="text-sm text-white/65 mt-2">Write to us with your name, the course and what went wrong. A screenshot helps. We reply as soon as we can.</p>
              <a href={`mailto:${SUPPORT_EMAIL}`} className="flex items-center justify-center gap-2 w-full mt-5 py-3 rounded-full bg-gold text-ink-strong text-sm font-bold no-underline hover:bg-gold-light transition-colors">
                <EnvelopeSimple size={16} weight="bold" /> Email Lop-rig
              </a>
              <p className="text-xs text-white/50 mt-3 text-center break-all">{SUPPORT_EMAIL}</p>
            </div>
          </section>
          <nav aria-label="Useful pages" className="bg-white rounded-2xl border border-[#e3e8f0] p-2">
            {[
              { href: "/my-learning", label: "My Learning", icon: GraduationCap },
              { href: "/profile", label: "Profile and password", icon: UserCircle },
              { href: "/rules", label: "Rules and terms", icon: Scroll },
            ].map(({ href, label, icon: Icon }) => (
              <Link key={href} href={href} className="flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold text-ink-strong no-underline hover:bg-[#f3f5f9] hover:text-[#1d4f91] transition-colors">
                <Icon size={18} weight="bold" className="text-ink-strong" /> {label}
              </Link>
            ))}
          </nav>
        </aside>
      </div>
    </main>
  );
}
