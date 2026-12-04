import { Clock, GraduationCap, HeartHandshake, Laptop, Stethoscope, Truck } from 'lucide-react';
import { PageHeader, Reveal } from '../components/common/Section';
import VolunteerForm from '../components/volunteer/VolunteerForm';
import useDocumentTitle from '../hooks/useDocumentTitle';

const ROLES = [
  { icon: Stethoscope, title: 'Health camps', text: 'Doctors, nurses and helpers for mobile clinics.' },
  { icon: GraduationCap, title: 'Education', text: 'Tutoring, mentoring and learning-centre support.' },
  { icon: Truck, title: 'Emergency response', text: 'Logistics and distribution during disasters.' },
  { icon: Laptop, title: 'Skills-based', text: 'Design, IT, communications and fundraising.' },
];

const STEPS = [
  ['Apply online', 'Tell us about your interests, skills and availability.'],
  ['Conversation', 'Our volunteer team contacts you to discuss suitable roles.'],
  ['Orientation', 'Complete safeguarding and role-specific training.'],
  ['Make an impact', 'Join a project and see the difference you make.'],
];

export default function Volunteer() {
  useDocumentTitle('Volunteer');
  return (
    <>
      <PageHeader eyebrow="Volunteer" title="Lend your hands, share your heart" subtitle="Whether you have an afternoon a month or a few weeks, there is a place for you at MY PEOPLE." />
      <section className="section pt-4">
        <div className="container-page grid gap-12 lg:grid-cols-5">
          <div className="space-y-8 lg:col-span-2">
            <Reveal>
              <h2 className="text-2xl font-semibold">Ways to help</h2>
              <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
                {ROLES.map((r) => (
                  <div key={r.title} className="card p-5">
                    <r.icon className="h-6 w-6 text-royal" />
                    <h3 className="mt-3 font-sans text-base font-semibold">{r.title}</h3>
                    <p className="mt-1 text-sm text-muted">{r.text}</p>
                  </div>
                ))}
              </div>
            </Reveal>
            <Reveal delay={0.1}>
              <div className="card p-6">
                <h2 className="flex items-center gap-2 text-xl font-semibold">
                  <HeartHandshake className="h-5 w-5 text-care-red" /> How it works
                </h2>
                <ol className="mt-5 space-y-5">
                  {STEPS.map(([t, d], i) => (
                    <li key={t} className="flex gap-4">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-navy text-sm font-semibold text-white">{i + 1}</span>
                      <div>
                        <p className="font-semibold">{t}</p>
                        <p className="text-sm text-muted">{d}</p>
                      </div>
                    </li>
                  ))}
                </ol>
                <p className="mt-6 flex items-center gap-2 rounded-xl bg-sky px-4 py-3 text-sm text-muted">
                  <Clock className="h-4 w-4 text-royal" /> We reply to every application within a few working days.
                </p>
              </div>
            </Reveal>
          </div>
          <div className="lg:col-span-3">
            <h2 className="mb-6 text-2xl font-semibold">Volunteer application</h2>
            <VolunteerForm />
          </div>
        </div>
      </section>
    </>
  );
}
