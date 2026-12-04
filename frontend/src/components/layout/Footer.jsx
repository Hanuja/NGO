import { Link } from 'react-router-dom';
import { Facebook, Instagram, Linkedin, Youtube, Mail, MapPin, Phone, Twitter, ShieldCheck } from 'lucide-react';
import Logo from './Logo';
import { useOrg } from '../../context/SiteContext';

const SOCIAL = [
  ['facebook', Facebook, 'Facebook'],
  ['instagram', Instagram, 'Instagram'],
  ['linkedin', Linkedin, 'LinkedIn'],
  ['youtube', Youtube, 'YouTube'],
  ['x', Twitter, 'X'],
];

const COLUMNS = [
  {
    title: 'Organisation',
    links: [
      ['/about', 'About us'],
      ['/compaign', 'Comapigns'],
      ['/Event', 'Events'],
      ['/Donation', 'Donation'],
    ],
  },
  {
    title: 'Get involved',
    links: [
      ['/donate', 'Donate'],
      ['/campaigns', 'Campaigns'],
      ['/volunteer', 'Volunteer'],
      ['/contact', 'Partner with us'],
    ],
  },
  {
    title: 'Legal',
    links: [
      ['/privacy-policy', 'Privacy policy'],
      ['/terms', 'Terms & conditions'],
      ['/contact', 'Contact'],
    ],
  },
];

export default function Footer() {
  const org = useOrg();
  const socials = SOCIAL.filter(([key]) => org.social?.[key]);

  return (
    <footer className="relative overflow-hidden bg-navy-900 text-white">
      <div className="h-1 bg-gradient-to-r from-care-red via-care-gold to-care-green" />
      <div className="absolute inset-0 bg-grid opacity-20" />
      <div className="container-page relative grid gap-12 py-16 lg:grid-cols-12 lg:gap-16">
        <div className="lg:col-span-3">
          <Logo light />
          <p className="mt-6 max-w-[15rem] text-sm leading-7 text-white/70">{org.mission || 'Caring for vulnerable communities, protecting children and families, and empowering people to build dignified futures.'}</p>
          {socials.length > 0 && (
            <div className="mt-6 flex gap-3">
              {socials.map(([key, Icon, label]) => (
                <a key={key} href={org.social[key]} target="_blank" rel="noopener noreferrer" aria-label={label} className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 transition hover:bg-care-gold hover:text-ink">
                  <Icon className="h-4 w-4" />
                </a>
              ))}
            </div>
          )}
        </div>
        {COLUMNS.map((col) => {
          const involved = col.title === 'Get involved';
          return (
            <div key={col.title} className={involved ? 'lg:col-span-3' : 'lg:col-span-2'}>
              <h4 className="font-sans text-sm font-semibold uppercase tracking-[0.18em] text-care-gold">{col.title}</h4>
              <ul className={involved ? 'mt-5 grid grid-cols-2 gap-x-6 gap-y-2.5' : 'mt-5 space-y-3'}>
                {col.links.map(([to, label]) => (
                  <li key={label}>
                    <Link to={to} className="whitespace-nowrap text-sm text-white/70 transition hover:text-white">
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
        <div className="lg:col-span-2">
          <h4 className="font-sans text-sm font-semibold uppercase tracking-[0.18em] text-care-gold">Contact</h4>
          <ul className="mt-5 space-y-3 text-sm text-white/70">
            {org.address && (
              <li className="flex gap-2">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0" /> {org.address}
              </li>
            )}
            {org.email && (
              <li className="flex gap-2">
                <Mail className="mt-0.5 h-4 w-4 shrink-0" />
                <a href={`mailto:${org.email}`} className="break-all hover:text-white">{org.email}</a>
              </li>
            )}
            {org.phone && (
              <li className="flex gap-2">
                <Phone className="mt-0.5 h-4 w-4 shrink-0" />
                <a href={`tel:${org.phone.replace(/\s/g, '')}`} className="hover:text-white">{org.phone}</a>
              </li>
            )}
          </ul>
        </div>
      </div>
      <div className="relative border-t border-white/10">
        <div className="container-page flex flex-col items-center justify-between gap-3 py-6 text-sm text-white/60 sm:flex-row">
          <p>© {new Date().getFullYear()} {org.name}. {org.registration_number ? `Registered charity ${org.registration_number}. ` : ''}All rights reserved.</p>
          <p className="flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5" /> Card details are handled only by our payment provider
          </p>
        </div>
      </div>
    </footer>
  );
}
