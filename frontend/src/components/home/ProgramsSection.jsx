import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, Heart } from 'lucide-react';
import { HOME_PROGRAMS } from '../../constants/programs';

const EASE = [0.22, 1, 0.36, 1];
// Section palette
const C = { navy: '#0B1F3A', white: '#FFFFFF' }; // white background, navy text and accents

/** One program card: photo, category, title, description, icon and "Learn more" link. */
export function ProgramFeatureCard({ program, index = 0 }) {
  const reduced = useReducedMotion();
  const [failed, setFailed] = useState(false);
  const Icon = program.icon;
  const showImage = program.image && !failed;
  const number = String(index + 1).padStart(2, '0');

  const card = {
    hidden: { opacity: 0, y: reduced ? 0 : 32 },
    visible: { opacity: 1, y: 0, transition: { duration: reduced ? 0 : 0.7, delay: reduced ? 0 : (index % 3) * 0.1, ease: EASE } },
    hover: { y: reduced ? 0 : -6, transition: { duration: 0.35, ease: EASE } },
  };
  const zoom = { visible: { scale: 1 }, hover: { scale: reduced ? 1 : 1.07, transition: { duration: 0.5, ease: EASE } } };
  const arrow = { visible: { x: 0 }, hover: { x: reduced ? 0 : 5, transition: { duration: 0.3, ease: EASE } } };

  return (
    <motion.article
      variants={card}
      initial="hidden"
      whileInView="visible"
      whileHover="hover"
      viewport={{ once: true, amount: 0.25 }}
      className="group relative flex h-full flex-col rounded-[22px] border border-[#0B1F3A]/15 bg-white p-3 shadow-[0_1px_2px_rgba(11,31,58,0.04),0_12px_32px_-24px_rgba(11,31,58,0.35)] transition-[box-shadow,border-color] duration-300 hover:border-[#0B1F3A]/35 hover:shadow-[0_2px_4px_rgba(11,31,58,0.05),0_26px_50px_-28px_rgba(11,31,58,0.45)]"
    >
      <div className="relative aspect-video overflow-hidden rounded-[16px] bg-[#0B1F3A]/[0.04]">
        {showImage ? (
          <motion.img
            variants={zoom}
            src={program.image}
            alt={program.alt}
            loading="lazy"
            onError={() => setFailed(true)}
            className="h-full w-full object-cover"
            style={{ objectPosition: program.position || 'center' }}
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center" role="img" aria-label={program.alt}>
            <Icon className="h-12 w-12 text-[#0B1F3A]/25" strokeWidth={1.3} aria-hidden="true" />
          </div>
        )}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B1F3A]/25 via-transparent to-transparent" aria-hidden="true" />
        <span className="absolute left-3 top-3 rounded-full bg-white/90 px-3 py-1 text-xs font-semibold uppercase tracking-[0.14em] text-[#0B1F3A] backdrop-blur">
          {program.category}
        </span>
      </div>

      <div className="flex flex-1 flex-col px-3 pb-3 pt-6">
        <div className="flex items-start justify-between gap-4">
          <h3 className="font-sans text-2xl font-bold leading-snug tracking-tight text-[#0B1F3A]">{program.title}</h3>
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#0B1F3A]/15 text-[#0B1F3A] transition-colors duration-300 group-hover:border-[#0B1F3A]/40 group-hover:bg-[#0B1F3A]/[0.06]">
            <Icon className="h-[18px] w-[18px]" strokeWidth={1.8} aria-hidden="true" />
          </span>
        </div>
        <p className="mb-6 mt-3 text-base leading-7 text-[#0B1F3A]/75">{program.description}</p>

        <div className="mt-auto flex items-center justify-between border-t border-[#0B1F3A]/15 pt-4">
          <Link
            to={`/programs/${program.slug}`}
            className="inline-flex min-h-[44px] items-center gap-2 text-sm font-semibold text-[#0B1F3A] transition-colors duration-300 hover:text-[#0B1F3A]/65 focus-visible:text-[#0B1F3A]/65"
            aria-label={`Learn more about ${program.title}`}
          >
            Learn more
            <motion.span variants={arrow} className="inline-flex" aria-hidden="true">
              <ArrowRight className="h-4 w-4" />
            </motion.span>
          </Link>
          <span className="font-serif text-sm italic text-[#0B1F3A]/50" aria-hidden="true">{number}</span>
        </div>
      </div>
    </motion.article>
  );
}

/** Homepage "Programs that change lives" section with closing call to action. */
export default function ProgramsSection() {
  const reduced = useReducedMotion();
  const rise = (delay = 0) => ({
    initial: { opacity: 0, y: reduced ? 0 : 24 },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true, amount: 0.4 },
    transition: { duration: reduced ? 0 : 0.7, delay: reduced ? 0 : delay, ease: EASE },
  });

  return (
    <section className="relative overflow-hidden bg-white py-20 sm:py-24 lg:py-28" aria-labelledby="programs-heading">
      <div className="container-page">
        {/* Introduction */}
        <div className="grid items-end gap-8 lg:grid-cols-12 lg:gap-12">
          <motion.div {...rise(0)} className="lg:col-span-7">
            <p className="flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.24em] text-[#0B1F3A]">
              <span className="h-px w-10 bg-[#0B1F3A]" aria-hidden="true" />
              What we do
            </p>
            <h2 id="programs-heading" className="mt-5 font-serif text-4xl font-semibold leading-[1.08] tracking-tight text-[#0B1F3A] sm:text-5xl lg:text-[3.5rem]">
              Programs that{' '}
              <span className="relative inline-block whitespace-nowrap italic text-[#0B1F3A]">
                change lives
                <svg className="absolute -bottom-2 left-0 h-3 w-full text-[#0B1F3A]/35" viewBox="0 0 200 12" preserveAspectRatio="none" fill="none" aria-hidden="true">
                  <path d="M2 8.5C40 3 90 2 198 6.5" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
                </svg>
              </span>
            </h2>
          </motion.div>
          <motion.div {...rise(0.12)} className="lg:col-span-5 lg:pb-2">
            <p className="border-l-2 border-[#0B1F3A]/40 pl-5 text-lg leading-8 text-[#0B1F3A]/75">
              Long-term work designed with communities, measured and reported openly.
            </p>
            <Link to="/programs" className="group mt-5 inline-flex min-h-[44px] items-center gap-2 pl-5 text-sm font-semibold text-[#0B1F3A] transition-colors hover:text-[#0B1F3A]/65">
              View all programs
              <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" aria-hidden="true" />
            </Link>
          </motion.div>
        </div>

        {/* Program cards */}
        <ul className="mt-14 grid gap-7 sm:mt-16 md:grid-cols-2 lg:grid-cols-3 lg:gap-8" role="list">
          {HOME_PROGRAMS.map((program, index) => (
            <li key={program.slug} className="h-full">
              <ProgramFeatureCard program={program} index={index} />
            </li>
          ))}
        </ul>

        {/* Call to action */}
        <motion.div
          {...rise(0)}
          className="relative mt-16 overflow-hidden rounded-[28px] border border-[#0B1F3A]/15 bg-white px-6 py-12 sm:mt-20 sm:px-12 sm:py-14 lg:px-16"
        >
          <svg className="pointer-events-none absolute -right-6 -top-6 h-40 w-40 text-[#0B1F3A]/15 sm:h-56 sm:w-56" viewBox="0 0 120 120" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
            <path d="M60 116C60 80 62 44 96 8" />
            <path d="M62 92c-16-2-30-14-34-32 18 1 31 13 34 32Z" />
            <path d="M66 66c14-6 24-19 24-36-14 4-23 17-24 36Z" />
            <path d="M80 34c-11-3-19-12-21-24 12 1 20 10 21 24Z" />
          </svg>
          <svg className="pointer-events-none absolute -bottom-8 left-4 h-32 w-32 rotate-180 text-[#0B1F3A]/10" viewBox="0 0 120 120" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
            <path d="M60 116C60 80 62 44 96 8" />
            <path d="M62 92c-16-2-30-14-34-32 18 1 31 13 34 32Z" />
            <path d="M66 66c14-6 24-19 24-36-14 4-23 17-24 36Z" />
          </svg>

          <div className="relative flex flex-col items-start gap-8 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-2xl">
              <p className="font-serif text-lg italic text-[#0B1F3A]">Every gift, every hand, every day —</p>
              <h3 className="mt-3 font-serif text-3xl font-semibold leading-tight text-[#0B1F3A] sm:text-4xl">
                Together, we can build a kinder, healthier and more hopeful world.
              </h3>
              <svg className="mt-4 h-3 w-40 text-[#0B1F3A]/50" viewBox="0 0 160 12" fill="none" aria-hidden="true">
                <path d="M2 7c20-6 36 4 56-1s36-6 56 0 30 4 44-1" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              </svg>
            </div>
            <motion.div whileHover={reduced ? undefined : { y: -2 }} whileTap={reduced ? undefined : { scale: 0.98 }}>
              <Link
                to="/donate"
                className="inline-flex min-h-[52px] items-center gap-2.5 rounded-full bg-[#0B1F3A] px-8 py-4 text-base font-semibold text-white shadow-[0_14px_30px_-14px_rgba(11,31,58,0.55)] transition-colors duration-300 hover:bg-[#0B1F3A]/90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0B1F3A]"
              >
                Support Our Mission
                <Heart className="h-5 w-5 fill-white" aria-hidden="true" />
              </Link>
            </motion.div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
