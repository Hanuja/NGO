import { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ArrowRight,
  BadgeCheck,
  Globe2,
  Heart,
  HeartHandshake,
  ShieldCheck,
} from 'lucide-react';
import Button from '../common/Button';
import { PageHeader } from '../common/Section';

const EASE = [0.22, 1, 0.36, 1];

const TRUST_ITEMS = [
  { icon: HeartHandshake, value: 50000, suffix: '+', label: 'Lives Impacted', counter: true },
  { icon: ShieldCheck, value: 100, suffix: '%', label: 'Secure Donations', counter: true },
  { icon: Globe2, label: 'Trusted by Global Supporters' },
  { icon: BadgeCheck, label: 'Charity Transparency Certified' },
];

function CountUp({ value, suffix = '', duration = 1400 }) {
  const reducedMotion = useReducedMotion();
  const ref = useRef(null);
  const [display, setDisplay] = useState(reducedMotion ? value : 0);

  useEffect(() => {
    if (reducedMotion) {
      setDisplay(value);
      return undefined;
    }

    let frame;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      const startedAt = performance.now();
      const tick = (now) => {
        const progress = Math.min(1, (now - startedAt) / duration);
        const eased = 1 - Math.pow(1 - progress, 3);
        setDisplay(Math.round(value * eased));
        if (progress < 1) frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    }, { threshold: 0.35 });

    if (ref.current) observer.observe(ref.current);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [duration, reducedMotion, value]);

  const formatted = display.toLocaleString('en-US');
  return (
    <span ref={ref}>
      <span aria-hidden="true">{formatted}{suffix}</span>
      <span className="sr-only">{value.toLocaleString('en-US')}{suffix}</span>
    </span>
  );
}

export default function DonationHero() {
  const reducedMotion = useReducedMotion();
  const enter = (delay = 0) => ({
    initial: reducedMotion ? false : { opacity: 0, y: 24 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: reducedMotion ? 0 : 0.7, delay: reducedMotion ? 0 : delay, ease: EASE },
  });

  const scrollToForm = () => {
    const form = document.getElementById('donation-checkout') || document.getElementById('donate-campaigns');
    if (!form) return;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const top = Math.max(0, form.getBoundingClientRect().top + window.scrollY - 96);
    window.scrollTo({ top, behavior: reduceMotion ? 'auto' : 'smooth' });
  };

  return (
    <PageHeader
      headingId="donation-hero-heading"
      eyebrow="Compassion in Action"
      title="Your Small Act of Kindness Can Change a Life Forever"
      subtitle="Join thousands of supporters helping provide education, healthcare, food, and hope to communities in need. Every donation creates a lasting impact."
      image="/images/donation-hero.jpg"
      imageAlt="Smiling South Asian mother holding her young son in traditional attire"
      imagePosition="center 38%"
    >
      <motion.div {...enter(0.18)} className="mt-8 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center">
        <Button
          onClick={scrollToForm}
          variant="gold"
          size="lg"
          icon={Heart}
          className="w-full !px-7 sm:w-auto"
        >
          Donate Now
        </Button>
        <Button to="/impact" variant="ghostLight" size="lg" iconRight={ArrowRight} className="w-full !border-white/35 !px-7 !text-white hover:!bg-white/10 sm:w-auto">
          See Our Impact
        </Button>
      </motion.div>

      <motion.dl {...enter(0.28)} className="mx-auto mt-9 grid max-w-4xl grid-cols-2 gap-3 text-left sm:grid-cols-4">
        {TRUST_ITEMS.map(({ icon: Icon, value, suffix, label, counter }) => (
          <div key={label} className="flex min-h-[78px] items-center gap-3 rounded-2xl border border-white/15 bg-white/10 p-3.5 backdrop-blur">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#D4A843]/15 text-[#D4A843]">
              <Icon className="h-4 w-4" strokeWidth={1.8} aria-hidden="true" />
            </span>
            <div>
              {counter && <dd className="font-serif text-xl font-semibold leading-none text-white"><CountUp value={value} suffix={suffix} /></dd>}
              <dt className={`${counter ? 'mt-1.5' : ''} text-xs font-semibold leading-5 text-white/70`}>{label}</dt>
            </div>
          </div>
        ))}
      </motion.dl>
    </PageHeader>
  );
}
