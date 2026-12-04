import { useEffect, useRef, useState } from 'react';
import { useInView } from 'framer-motion';
import { ArrowRight, BadgeCheck, Globe2, HandHeart, Heart, LineChart, ShieldCheck, Users, Star } from 'lucide-react';
import Button from '../common/Button';
import { Reveal, SectionHeading } from '../common/Section';
import { CardSkeleton } from '../common/Loader';
import { EmptyState, ErrorState } from '../common/States';
import CampaignCard from '../campaigns/CampaignCard';
import { ProgramCard, StoryCard } from '../campaigns/ContentCards';
import { formatMoney, formatNumber } from '../../utils/format';

export function Intro({ org }) {
  const pillars = [
    { icon: HandHeart, title: 'We Care', text: 'Meeting urgent needs with dignity — food, healthcare and shelter when families need it most.', color: 'text-care-red bg-care-red/10' },
    { icon: ShieldCheck, title: 'We Protect', text: 'Safe spaces, child protection and disaster response that keep communities secure.', color: 'text-navy bg-navy/10' },
    { icon: LineChart, title: 'We Empower', text: 'Education, livelihoods and sustainable solutions that communities own for the long term.', color: 'text-care-green bg-care-green/10' },
  ];
  return (
    <section className="section">
      <div className="container-page grid items-center gap-14 lg:grid-cols-2">
        <Reveal>
          <span className="eyebrow">Who we are</span>
          <h2 className="mt-3 text-3xl font-semibold leading-tight sm:text-4xl text-balance">An international NGO built on care, protection and empowerment</h2>
          <div className="gold-divider mt-5" />
          <p className="mt-6 text-lg leading-8 text-muted">{org.mission}</p>
          <p className="mt-4 leading-7 text-muted">{org.vision}</p>
          <Button to="/about" variant="outline" className="mt-8" iconRight={ArrowRight}>
            Our story
          </Button>
        </Reveal>
        <div className="grid gap-5">
          {pillars.map((p, i) => (
            <Reveal key={p.title} delay={i * 0.1}>
              <div className="card flex gap-5 p-6 transition hover:shadow-card">
                <span className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl ${p.color}`}>
                  <p.icon className="h-6 w-6" />
                </span>
                <div>
                  <h3 className="text-xl font-semibold">{p.title}</h3>
                  <p className="mt-2 text-sm leading-6 text-muted">{p.text}</p>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

function CountUp({ value, format = formatNumber }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true });
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!inView) return undefined;
    const target = Number(value) || 0;
    const start = performance.now();
    let raf;
    const tick = (t) => {
      const p = Math.min(1, (t - start) / 1400);
      setN(target * (1 - Math.pow(1 - p, 3)));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [inView, value]);
  return <span ref={ref}>{format(Math.round(n))}</span>;
}

export function ImpactStats({ stats, loading }) {
  const items = stats
    ? [
        { icon: Heart, label: 'Verified donations', value: Number(stats.total_raised), format: (n) => formatMoney(n, stats.base_currency, { compact: n >= 100000 }) },
        { icon: Users, label: 'Generous donors', value: stats.donors },
        { icon: Globe2, label: 'Donor countries', value: stats.donor_countries },
        { icon: BadgeCheck, label: 'Active programs', value: stats.programs },
        ...(stats.impact_metrics || []).map((m) => ({ icon: Star, label: m.label, value: m.value, suffix: m.suffix })),
      ]
    : [];
  return (
    <section className="relative overflow-hidden bg-navy section text-white">
      <div className="absolute inset-0 bg-grid opacity-20" />
      <div className="container-page relative">
        <SectionHeading eyebrow="Our impact" title="Transparent, verified and growing" subtitle="These figures are calculated live from payment-provider-verified donations and our programme records." light />
        {loading ? (
          <div className="h-32 animate-pulse rounded-card bg-white/5" />
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
            {items.slice(0, 8).map((it) => (
              <div key={it.label} className="rounded-card border border-white/10 bg-white/5 p-6 text-center backdrop-blur transition hover:bg-white/10">
                <it.icon className="mx-auto h-6 w-6 text-care-gold" />
                <p className="mt-4 font-serif text-3xl font-semibold text-white sm:text-4xl">
                  <CountUp value={it.value} format={it.format} />
                  {it.suffix}
                </p>
                <p className="mt-2 text-sm text-white/65">{it.label}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

export function FeaturedPrograms({ state }) {
  return (
    <section className="section bg-sky">
      <div className="container-page">
        <SectionHeading align="left" eyebrow="What we do" title="Programs that change lives" subtitle="Long-term work designed with communities, measured and reported openly." action={<Button to="/programs" variant="outline" iconRight={ArrowRight}>All programs</Button>} />
        {state.loading ? (
          <CardSkeleton />
        ) : state.error ? (
          <ErrorState error={state.error} onRetry={state.reload} />
        ) : !state.data?.length ? (
          <EmptyState title="Programs coming soon" message="Our programme pages are being prepared." />
        ) : (
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {state.data.slice(0, 6).map((p, i) => (
              <Reveal key={p.id} delay={i * 0.06}>
                <ProgramCard program={p} index={i} />
              </Reveal>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

export function FeaturedCampaigns({ state }) {
  return (
    <section className="section">
      <div className="container-page">
        <SectionHeading align="left" eyebrow="Urgent appeals" title="Featured campaigns" subtitle="Choose a cause and follow its progress — every total is updated from verified payments." action={<Button to="/campaigns" variant="outline" iconRight={ArrowRight}>All campaigns</Button>} />
        {state.loading ? (
          <CardSkeleton />
        ) : state.error ? (
          <ErrorState error={state.error} onRetry={state.reload} />
        ) : !state.data?.length ? (
          <EmptyState title="No active campaigns" message="New appeals will be published soon." action={<Button to="/donate">Give to the general fund</Button>} />
        ) : (
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {state.data.slice(0, 3).map((c, i) => (
              <Reveal key={c.id} delay={i * 0.08}>
                <CampaignCard campaign={c} />
              </Reveal>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

export function VolunteerCTA() {
  return (
    <section className="section">
      <div className="container-page">
        <Reveal>
          <div className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-navy via-royal to-navy-800 px-6 py-14 text-white sm:px-14">
            <div className="absolute inset-0 bg-grid opacity-25" />
            <div className="absolute -right-16 -top-16 h-64 w-64 rounded-full bg-care-gold/25 blur-3xl" />
            <div className="relative grid items-center gap-10 lg:grid-cols-3">
              <div className="lg:col-span-2">
                <span className="eyebrow text-care-gold">Join us</span>
                <h2 className="mt-3 text-3xl font-semibold text-white sm:text-4xl text-balance">Give your time and skills where they matter most</h2>
                <p className="mt-4 max-w-xl text-white/75">From health camps to classrooms and emergency response, our volunteers are the heart of MY PEOPLE. Apply in minutes — we will match you with the right role.</p>
              </div>
              <div className="flex flex-wrap gap-4 lg:justify-end">
                <Button to="/volunteer" variant="gold" size="lg" icon={Users}>
                  Become a volunteer
                </Button>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

export function StoriesSection({ state }) {
  if (!state.loading && !state.error && !state.data?.length) return null;
  return (
    <section className="section bg-sky">
      <div className="container-page">
        <SectionHeading eyebrow="Impact stories" title="Real people. Real change." subtitle="Stories shared with consent by the families and communities we serve." />
        {state.loading ? (
          <CardSkeleton />
        ) : state.error ? (
          <ErrorState error={state.error} onRetry={state.reload} />
        ) : (
          <>
            <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
              {state.data.slice(0, 3).map((s, i) => (
                <Reveal key={s.id} delay={i * 0.08}>
                  <StoryCard story={s} index={i} />
                </Reveal>
              ))}
            </div>
            <div className="mt-12 text-center">
              <Button to="/impact" variant="outline" iconRight={ArrowRight}>
                More impact stories
              </Button>
            </div>
          </>
        )}
      </div>
    </section>
  );
}

export function Testimonials({ state }) {
  if (state.loading || state.error || !state.data?.length) return null;
  return (
    <section className="section">
      <div className="container-page">
        <SectionHeading eyebrow="Voices" title="What our community says" />
        <div className="grid gap-6 md:grid-cols-3">
          {state.data.slice(0, 3).map((t, i) => (
            <Reveal key={t.id} delay={i * 0.08}>
              <figure className="card flex h-full flex-col p-8">
                <div className="flex gap-1 text-care-gold">
                  {Array.from({ length: t.rating || 5 }).map((_, k) => (
                    <Star key={k} className="h-4 w-4 fill-current" />
                  ))}
                </div>
                <blockquote className="mt-5 flex-1 font-serif text-lg leading-8 text-ink">“{t.quote}”</blockquote>
                <figcaption className="mt-6 flex items-center gap-3">
                  <span className="flex h-11 w-11 items-center justify-center overflow-hidden rounded-full bg-navy text-sm font-semibold text-white">
                    {t.avatar_url ? <img src={t.avatar_url} alt="" className="h-full w-full object-cover" /> : t.name.slice(0, 1)}
                  </span>
                  <span>
                    <span className="block text-sm font-semibold">{t.name}</span>
                    {t.role && <span className="block text-xs text-muted">{t.role}</span>}
                  </span>
                </figcaption>
              </figure>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
