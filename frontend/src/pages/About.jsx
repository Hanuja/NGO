import { Compass, Eye, HandHeart, Scale, ShieldCheck, Sprout, Users } from 'lucide-react';
import { PageHeader, Reveal, SectionHeading } from '../components/common/Section';
import SmartImage from '../components/common/SmartImage';
import Button from '../components/common/Button';
import { ImpactStats, VolunteerCTA } from '../components/home/HomeSections';
import useFetch from '../hooks/useFetch';
import useDocumentTitle from '../hooks/useDocumentTitle';
import { siteService } from '../services/contactService';
import { useOrg } from '../context/SiteContext';

const VALUES = [
  { icon: HandHeart, title: 'Compassion', text: 'We put the dignity and wellbeing of every person at the centre of our work.' },
  { icon: ShieldCheck, title: 'Safeguarding', text: 'Children and vulnerable adults are protected by strict safeguarding policies.' },
  { icon: Scale, title: 'Accountability', text: 'Verified donations, audited processes and open reporting to our supporters.' },
  { icon: Users, title: 'Partnership', text: 'Programmes are designed with communities, local leaders and authorities.' },
  { icon: Sprout, title: 'Sustainability', text: 'We invest in solutions communities can own long after we leave.' },
  { icon: Compass, title: 'Integrity', text: 'We act honestly, use resources responsibly and report what we achieve.' },
];

export default function About() {
  useDocumentTitle('About us');
  const org = useOrg();
  const stats = useFetch(() => siteService.stats(), []);

  return (
    <>
      <PageHeader eyebrow="About us" title={`${org.name}: ${org.tagline}`} subtitle="We are an international non-governmental organisation working with vulnerable communities to meet urgent needs and build lasting resilience." />

      <section className="section">
        <div className="container-page grid items-center gap-14 lg:grid-cols-2">
          <Reveal>
            <SmartImage src="/images/about.jpg" alt="MY PEOPLE team working with a community" className="aspect-[4/3] rounded-[28px] shadow-card" icon={Users} />
          </Reveal>
          <Reveal delay={0.1}>
            <span className="eyebrow">Our story</span>
            <h2 className="mt-3 text-3xl font-semibold sm:text-4xl">Care that protects. Protection that empowers.</h2>
            <div className="gold-divider mt-5" />
            <p className="mt-6 leading-8 text-muted">
              MY PEOPLE began with a simple conviction: that every child deserves safety, every family deserves dignity, and every community deserves the chance to shape its own future. Today we bring together donors, volunteers and local partners to deliver education, healthcare, food security, disaster relief and sustainable livelihoods.
            </p>
            <p className="mt-4 leading-8 text-muted">
              We are committed to accountability. Every donation is confirmed by our payment provider before it is recorded, every action in our management system is logged, and the progress you see on our website comes directly from those verified records.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button to="/programs">Our programs</Button>
              <Button to="/contact" variant="outline">
                Partner with us
              </Button>
            </div>
          </Reveal>
        </div>
      </section>

      <section className="section bg-sky">
        <div className="container-page grid gap-6 md:grid-cols-2">
          {[
            { icon: Compass, title: 'Our mission', text: org.mission },
            { icon: Eye, title: 'Our vision', text: org.vision },
          ].map((b, i) => (
            <Reveal key={b.title} delay={i * 0.1}>
              <div className="card h-full p-8 sm:p-10">
                <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-navy text-white">
                  <b.icon className="h-6 w-6" />
                </span>
                <h3 className="mt-6 text-2xl font-semibold">{b.title}</h3>
                <p className="mt-4 text-lg leading-8 text-muted">{b.text}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="section">
        <div className="container-page">
          <SectionHeading eyebrow="Our values" title="What guides every decision" />
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {VALUES.map((v, i) => (
              <Reveal key={v.title} delay={i * 0.05}>
                <div className="card h-full p-7 transition hover:shadow-card">
                  <v.icon className="h-7 w-7 text-royal" />
                  <h3 className="mt-5 text-xl font-semibold">{v.title}</h3>
                  <p className="mt-2 text-sm leading-6 text-muted">{v.text}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <ImpactStats stats={stats.data} loading={stats.loading} />
      <div className="pt-20">
        <VolunteerCTA />
      </div>
    </>
  );
}
