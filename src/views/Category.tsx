"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { motion } from "framer-motion";
import {
  Book, Code, ChartBar, Calculator, Briefcase, Palette, Megaphone,
  Shield, Globe, Rocket, ArrowRight, CheckCircle,
  TreeStructure, ChartLineUp, Browser, Robot, Database, ShieldCheck, Lightbulb, Coins, PenNib,
  MathOperations, Translate, Camera,
} from "@phosphor-icons/react";
import CourseCard from "@/components/CourseCard";
import FilterSidebar, { applyFilters, DEFAULT_FILTERS } from "@/components/FilterSidebar";
import EmptyState from "@/components/EmptyState";
import PageLoader from "@/components/PageLoader";
import LearnerHero from "@/components/learner/LearnerHero";
import { useAuth } from "@/context/AuthContext";
import { useCatalog } from "@/context/CatalogContext";
import { useEnrollment } from "@/context/EnrollmentContext";
import type { IconName } from "@/types";

import { photo } from "@/lib/photos";
const ICONS: Record<string, typeof Code> = {
  Code, ChartBar, Calculator, Briefcase, Palette, Bullhorn: Megaphone,
  ShieldAlt: Shield, Globe, Language: Globe, Rocket, Book,
};

export function categoryIcon(name: IconName) {
  return ICONS[name] || Code;
}

// A fitting icon picked from the category's name, so no two subjects share a picture; the first
// match wins. Categories that match none fall back to the icon chosen in the admin.
const ICON_BY_NAME: [RegExp, typeof Code][] = [
  [/algorithm/, TreeStructure],
  [/data.?science|analytic|statistic/, ChartLineUp],
  [/web/, Browser],
  [/\bai\b|artificial|machine.?learning|robot/, Robot],
  [/database|sql/, Database],
  [/program|coding|software|develop/, Code],
  [/cyber|security/, ShieldCheck],
  [/marketing/, Megaphone],
  [/entrepreneur|startup/, Lightbulb],
  [/business|management/, Briefcase],
  [/financ|account|econom/, Coins],
  [/design|art|graphic/, PenNib],
  [/math/, MathOperations],
  [/language|english|dzongkha|translat/, Translate],
  [/photo/, Camera],
];

export function iconForCategory(cat: { id: string; title: string; icon: IconName }) {
  const text = `${cat.id} ${cat.title}`.toLowerCase();
  return ICON_BY_NAME.find(([re]) => re.test(text))?.[1] ?? categoryIcon(cat.icon);
}

const fadeUp = { hidden: { opacity: 0, y: 30 }, visible: { opacity: 1, y: 0 } };
const stagger = { visible: { transition: { staggerChildren: 0.06 } } };

export function CategoryIndex() {
  const { categories } = useCatalog();
  const { user } = useAuth();
  const { enrolledCourses } = useEnrollment();

  if (user) {
    // How many of the student's own courses sit in each category.
    const mine = enrolledCourses.reduce<Record<string, number>>((n, c) => ({ ...n, [c.category]: (n[c.category] ?? 0) + 1 }), {});
    return (
      <main className="overflow-x-clip w-full max-w-full bg-[#f3f5f9] pb-24 md:pb-32">
        <LearnerHero
          eyebrow="Categories"
          title="Choose a subject"
          subtitle={`${categories.length} subjects to learn from. Pick one to see its courses.`}
        />
        <div className="max-w-[1180px] mx-auto px-5 sm:px-8 lg:px-0 pt-10">
          <motion.ul
            initial="hidden" animate="visible" variants={stagger}
            className="list-none p-0 m-0 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
          >
            {categories.map((cat) => {
              const Icon = iconForCategory(cat);
              return (
                <motion.li key={cat.id} variants={fadeUp}>
                  <Link
                    href={`/categories/${cat.id}`}
                    className="group flex items-center gap-4 h-full p-5 bg-white border border-[#e3e8f0] rounded-2xl no-underline hover:border-[#1d4f91] hover:shadow-[0_12px_32px_rgba(16,33,58,0.10)] transition-all duration-300"
                  >
                    <span className="w-9 flex items-center justify-center flex-shrink-0 text-ink transition-colors duration-300 group-hover:text-[#1d4f91]">
                      <Icon size={30} weight="bold" />
                    </span>
                    <span className="flex-1 min-w-0">
                      <span className="block font-semibold text-ink-strong truncate group-hover:text-[#1d4f91]">{cat.title}</span>
                      <span className="block text-xs text-ink-muted mt-0.5">{cat.count} course{cat.count !== 1 ? "s" : ""}</span>
                      {mine[cat.id] > 0 && (
                        <span className="inline-flex items-center gap-1 mt-1.5 text-[0.65rem] font-bold uppercase tracking-wider text-emerald-700">
                          <CheckCircle size={11} weight="fill" /> {mine[cat.id]} of yours
                        </span>
                      )}
                    </span>
                    <ArrowRight size={16} className="text-ink-muted group-hover:text-[#1d4f91] group-hover:translate-x-0.5 transition-transform" />
                  </Link>
                </motion.li>
              );
            })}
          </motion.ul>
        </div>
      </main>
    );
  }

  return (
    <main className="overflow-x-clip w-full max-w-full">
      <section className="px-8 lg:px-16 pt-36 pb-16 bg-white aw-gold-wash">
        <div className="max-w-[1280px] mx-auto w-full">
          <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}>
            <h1 className="aw-hero-h1 font-display text-ink-strong w-full max-w-5xl" style={{ fontSize: "clamp(2.2rem,4vw,3.8rem)" }}>Browse categories</h1>
            <p className="text-ink-muted text-lg mt-4 max-w-[520px]">Ten disciplines. One catalog. Choose where your next skill comes from.</p>
          </motion.div>
        </div>
      </section>

      {/* Gapless bento: 5 cols x 2 rows = 10 cells, 10 categories at 1x1 each. Zero voids. */}
      <section className="pb-32 md:pb-48 px-8 lg:px-16 bg-white">
        <div className="max-w-[1280px] mx-auto">
          <motion.div
            initial="hidden" whileInView="visible" viewport={{ once: true, margin: "-100px" }}
            variants={stagger}
            className="grid grid-cols-2 md:grid-cols-5 auto-rows-[minmax(170px,220px)] gap-4 grid-flow-dense"
          >
            {categories.map((cat) => {
              const Icon = iconForCategory(cat);
              return (
                <motion.div key={cat.id} variants={fadeUp}>
                  <Link
                    href={`/categories/${cat.id}`}
                    className="group flex flex-col justify-between h-full p-6 bg-bg-soft border border-line rounded-xl hover:border-gold hover:-translate-y-1 transition-all duration-300"
                  >
                    <Icon size={26} weight="bold" className="text-gold-dark transition-transform duration-500 group-hover:scale-110" />
                    <div>
                      <h3 className="text-sm font-bold text-ink-strong">{cat.title}</h3>
                      <span className="text-xs text-ink-muted">{cat.count} course{cat.count !== 1 ? "s" : ""}</span>
                    </div>
                  </Link>
                </motion.div>
              );
            })}
          </motion.div>
        </div>
      </section>
    </main>
  );
}

export default function Category() {
  const params = useParams<{ id: string }>();
  const id = params?.id ?? "";
  const { user } = useAuth();
  const { categories, courses, ready } = useCatalog();
  const category = categories.find((c) => c.id === id);
  const [filters, setFilters] = useState(DEFAULT_FILTERS);

  const scoped = useMemo(() => {
    if (!category) return [];
    return applyFilters(
      courses.filter((c) => c.category === category.id),
      filters,
      "popular"
    );
  }, [category, courses, filters]);

  if (!ready) return <PageLoader />;

  if (!category) {
    return (
      <div className="min-h-[60dvh] flex items-center justify-center px-8">
        <EmptyState
          pose="sad"
          title="Category not found"
          ctaLabel="Browse all categories"
          ctaTo="/categories"
        />
      </div>
    );
  }

  const Icon = iconForCategory(category);

  const listing = (
    <div className="grid grid-cols-1 lg:grid-cols-[260px_1fr] gap-10">
      {/* Stays in view while the courses scroll; scrolls on its own when taller than the screen. */}
      <div className="lg:sticky lg:top-28 lg:self-start lg:max-h-[calc(100dvh-8.5rem)] lg:overflow-y-auto overscroll-contain rounded-xl [scrollbar-width:thin]">
        <FilterSidebar filters={filters} setFilters={setFilters} resultCount={scoped.length} />
      </div>

      <div>
        {scoped.length ? (
          <motion.div
            initial="hidden" whileInView="visible" viewport={{ once: true, margin: "-50px" }}
            variants={stagger}
            className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6"
          >
            {scoped.map((c) => (
              <motion.div key={c.id} variants={fadeUp}>
                <CourseCard course={c} />
              </motion.div>
            ))}
          </motion.div>
        ) : (
          <EmptyState
            pose="sad"
            title="No courses match your filters"
            description="Try adjusting your filters to see more results."
            ctaLabel="Clear filters"
            ctaOutlined
            ctaOnClick={() => setFilters(DEFAULT_FILTERS)}
          />
        )}
      </div>
    </div>
  );

  if (user) {
    return (
      <main className="overflow-x-clip w-full max-w-full bg-[#f3f5f9] pb-24 md:pb-32">
        <LearnerHero
          eyebrow="Category"
          title={category.title}
          subtitle={`${category.count} course${category.count !== 1 ? "s" : ""} in this subject.`}
          above={
            <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-white/50 mb-6">
              <Link href="/categories" className="text-white/50 hover:text-gold no-underline transition-colors">Categories</Link>
              <span aria-hidden="true">/</span>
              <span className="text-white/80">{category.title}</span>
            </nav>
          }
          aside={
            <span className="hidden md:flex text-white/85 flex-shrink-0">
              <Icon size={64} weight="regular" />
            </span>
          }
        />
        <div className="max-w-[1180px] mx-auto px-5 sm:px-8 lg:px-0 pt-10">{listing}</div>
      </main>
    );
  }

  return (
    <main className="overflow-x-clip w-full max-w-full">

      {/* ATTENTION — Ink section with oversized numerals, image on right */}
      <section className="relative px-8 lg:px-16 pt-36 pb-20 bg-ink-strong overflow-hidden aw-grain">
        <div className="absolute inset-0">
          <img src={photo(`cat${category.id}`)} alt="" aria-hidden="true" className="w-full h-full object-cover opacity-25 grayscale contrast-125" />
          <div className="absolute inset-0 aw-dark-wash" />
        </div>
        <div className="max-w-[1280px] mx-auto w-full relative">
          <motion.nav
            aria-label="Breadcrumb"
            initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}
            className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-white/50 mb-7"
          >
            <Link href="/categories" className="hover:text-gold transition-colors">Categories</Link>
            <span aria-hidden="true">/</span>
            <span className="text-white/80">{category.title}</span>
          </motion.nav>
          <div className="grid grid-cols-1 lg:grid-cols-[1.25fr_0.75fr] gap-14 items-end">
            <div>
              <motion.div
                initial={{ opacity: 0, scale: 0.85 }} animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                className="flex mb-8 text-gold"
              >
                <Icon size={60} weight="bold" />
              </motion.div>
              <motion.h1
                initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.7, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
                className="aw-hero-h1 font-display text-white"
                style={{ fontSize: "clamp(2.4rem,5vw,4.6rem)" }}
              >
                {category.title}
              </motion.h1>
              <motion.p
                initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.7, delay: 0.2 }}
                className="text-white/65 text-lg mt-5 max-w-[520px]"
              >
                {category.count} course{category.count !== 1 ? "s" : ""} designed by Bhutanese practitioners, from first principles to portfolio-ready projects.
              </motion.p>
            </div>
            <div className="hidden lg:block">
              <motion.div
                initial={{ opacity: 0, y: 50 }} animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8, delay: 0.15 }}
                className="flex flex-col items-end"
              >
                <span className="font-display font-bold leading-none text-[12rem] text-white/5 select-none">
                  {String(categories.indexOf(category) + 1).padStart(2, "0")}
                </span>
              </motion.div>
            </div>
          </div>
        </div>
      </section>

      {/* BODY — Same editorial listing pattern as /courses */}
      <section className="pb-32 md:pb-48 px-8 lg:px-16 bg-bg-soft">
        <div className="max-w-[1280px] mx-auto pt-16">{listing}</div>
      </section>

      {/* ACTION — Slim banner */}
      <section className="pb-32 md:pb-48 px-8 lg:px-16 bg-bg-soft">
        <div className="max-w-[1280px] mx-auto">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-6 p-10 bg-ink-strong rounded-2xl relative overflow-hidden aw-grain">
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_15%_20%,rgba(255,182,6,0.22)_0%,transparent_55%)]" />
            <h3 className="font-display text-xl font-semibold text-white relative">Cannot decide? Browse every category.</h3>
            <Link href="/categories" className="btn btn-primary btn-lg relative flex-shrink-0">All categories</Link>
          </div>
        </div>
      </section>
    </main>
  );
}
