import {
  GraduationCap, HeartPulse, Wheat, LifeBuoy, Sprout, HandHeart, ShieldCheck, Users, Globe2, Heart,
} from 'lucide-react';

/** Website branding (shown in the navbar, footer, page titles and legal pages). */
export const BRAND_NAME = 'MY PEOPLE';
export const BRAND_TAGLINE = 'Together We Build a Better Tomorrow.';

export const NAV_LINKS = [
  { to: '/', label: 'Home' },
  { to: '/about', label: 'About' },
  { to: '/campaigns', label: 'Campaigns' },
  { to: '/Events', label: 'Event' },
  { to: '/Donation', label: 'Donation' },
  { to: '/contact', label: 'Contact' },
];

/** Whitelisted icon names that can be stored in the database. */
export const ICONS = { GraduationCap, HeartPulse, Wheat, LifeBuoy, Sprout, HandHeart, ShieldCheck, Users, Globe2, Heart };
export const iconFor = (name) => ICONS[name] || HandHeart;

export const CURRENCY_NAMES = {
  USD: 'US Dollar', LKR: 'Sri Lankan Rupee', GBP: 'British Pound', EUR: 'Euro', CAD: 'Canadian Dollar',
  AUD: 'Australian Dollar', INR: 'Indian Rupee', AED: 'UAE Dirham', SGD: 'Singapore Dollar', JPY: 'Japanese Yen',
};

export const VOLUNTEER_INTERESTS = [
  { value: 'education', label: 'Education' },
  { value: 'healthcare', label: 'Healthcare' },
  { value: 'food', label: 'Food security' },
  { value: 'disaster-relief', label: 'Disaster relief' },
  { value: 'sustainable-living', label: 'Sustainable living' },
  { value: 'child-protection', label: 'Child protection' },
  { value: 'fundraising', label: 'Fundraising' },
  { value: 'events', label: 'Events' },
  { value: 'communications', label: 'Communications' },
  { value: 'technology', label: 'Technology' },
  { value: 'administration', label: 'Administration' },
];

export const AVAILABILITY = [
  { value: 'weekdays', label: 'Weekdays' },
  { value: 'weekends', label: 'Weekends' },
  { value: 'flexible', label: 'Flexible' },
  { value: 'remote', label: 'Remote only' },
  { value: 'full_time', label: 'Full-time placement' },
];
