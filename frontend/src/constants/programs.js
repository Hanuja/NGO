import { BookOpen, HandHeart, HeartPulse, House, Leaf, ShieldCheck } from 'lucide-react';

/**
 * Homepage "Programs that change lives" cards.
 * `slug` is the program's slug in the database (used by /programs/:slug).
 * `image` is a local photo in frontend/public/images; null shows a neutral panel until a photo is added.
 */
export const HOME_PROGRAMS = [
  {
    slug: 'education',
    category: 'Education',
    title: 'Education for All',
    description: 'Scholarships, learning centres and teacher support for children in under-served communities.',
    icon: BookOpen,
    image: '/images/campaign-school.jpg',
    alt: 'Students writing in their notebooks at their desks in a classroom',
    position: 'center 55%',
  },
  {
    slug: 'healthcare',
    category: 'Community Health',
    title: 'Healthcare',
    description: 'Preventive care, maternal health and mobile clinics for families without easy access to hospitals.',
    icon: HeartPulse,
    image: '/images/campaign-healthcare.jpg',
    alt: 'A doctor listening to an elderly patient’s heart with a stethoscope',
    position: 'center 40%',
  },
  {
    slug: 'food-security',
    category: 'Food',
    title: 'Food Security',
    description: 'Emergency rations, school meals and home-garden support to end hunger.',
    icon: HandHeart,
    image: 'https://i.pinimg.com/736x/cb/03/4d/cb034dd7f06c21bca543cffb8de1adc4.jpg',
    alt: 'Volunteers distributing food packages to families',
    position: 'center',
  },
  {
    slug: 'disaster-response',
    category: 'Disaster Relief',
    title: 'Disaster Response',
    description: 'Rapid emergency response, shelter and recovery support after disasters.',
    icon: House,
    image: 'https://i.pinimg.com/1200x/32/41/9a/32419a463c26b63b3d7d0740633d9265.jpg',
    alt: 'Relief workers helping families affected by a disaster',
    position: 'center',
  },
  {
    slug: 'sustainable-living',
    category: 'Sustainability',
    title: 'Sustainable Living',
    description: 'Clean water, renewable energy and livelihood training for resilient communities.',
    icon: Leaf,
    image: '/images/campaign-water.jpg',
    alt: 'Children drinking clean water from a village hand pump',
    position: 'center 45%',
  },
  {
    slug: 'child-protection',
    category: 'General Fund',
    title: 'Child Protection',
    description: 'Safe spaces, awareness and support services that protect children from harm.',
    icon: ShieldCheck,
    image: '/images/donation-hero.jpg',
    alt: 'A smiling mother holding her young son close',
    position: 'center 30%',
  },
];

/** Friendly program URLs mapped to the slugs stored in the database. */
export const PROGRAM_SLUG_ALIASES = {
  education: 'education-for-all',
  healthcare: 'community-health',
};
