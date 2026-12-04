import { Clock, Mail, MapPin, Phone } from 'lucide-react';
import { PageHeader } from '../components/common/Section';
import ContactForm from '../components/contact/ContactForm';
import useDocumentTitle from '../hooks/useDocumentTitle';
import { useOrg } from '../context/SiteContext';

export default function Contact() {
  useDocumentTitle('Contact');
  const org = useOrg();
  const items = [
    org.address && { icon: MapPin, label: 'Visit us', value: org.address },
    org.email && { icon: Mail, label: 'Email', value: org.email, href: `mailto:${org.email}` },
    org.phone && { icon: Phone, label: 'Call', value: org.phone, href: `tel:${org.phone.replace(/\s/g, '')}` },
    { icon: Clock, label: 'Office hours', value: 'Monday – Friday, 9:00 – 17:00' },
  ].filter(Boolean);

  return (
    <>
      <PageHeader eyebrow="Contact" title="We would love to hear from you" subtitle="Questions about donations, partnerships, volunteering or media — our team is here to help." />
      <section className="section pt-4">
        <div className="container-page grid gap-10 lg:grid-cols-3">
          <aside className="space-y-4">
            {items.map((it) => (
              <div key={it.label} className="card flex gap-4 p-5">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-navy text-white">
                  <it.icon className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted">{it.label}</p>
                  {it.href ? (
                    <a href={it.href} className="mt-1 block break-all font-semibold text-ink hover:text-navy">{it.value}</a>
                  ) : (
                    <p className="mt-1 font-semibold text-ink">{it.value}</p>
                  )}
                </div>
              </div>
            ))}
          </aside>
          <div className="lg:col-span-2">
            <ContactForm />
          </div>
        </div>
      </section>
    </>
  );
}
