import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, Heart } from 'lucide-react';
import Button from '../common/Button';
import { PageHeader } from '../common/Section';

export default function Hero({ showActions = true }) {
  const reducedMotion = useReducedMotion();
  const enter = (delay = 0) => ({
    initial: reducedMotion ? false : { opacity: 0, y: 20 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: reducedMotion ? 0 : 0.65, delay: reducedMotion ? 0 : delay, ease: [0.22, 1, 0.36, 1] },
  });

  return (
    <PageHeader
      headingId="home-hero-heading"
      eyebrow="Building a Better Future"
      title="Together, We Build a Stronger and Better Tomorrow."
      subtitle="Join MY PEOPLE in empowering communities, supporting families and creating meaningful opportunities for a brighter future. Every contribution brings positive change."
      image="/images/home-hero.jpg"
      imageAlt="Smiling South Asian community officer sharing a warm moment with an elderly woman outdoors"
      imagePosition="center 42%"
    >
      {/* Floating Glass Particles */}
      {!reducedMotion && (
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          {[...Array(15)].map((_, i) => (
            <motion.div
              key={i}
              className="absolute w-1.5 h-1.5 bg-gradient-to-br from-white/20 to-white/10 rounded-full backdrop-blur-sm"
              style={{
                left: `${Math.random() * 100}%`,
                top: `${Math.random() * 100}%`,
              }}
              animate={{
                y: [0, -15, 0],
                x: [0, Math.random() * 8 - 4, 0],
                opacity: [0.2, 0.5, 0.2],
              }}
              transition={{
                duration: 3 + Math.random() * 2,
                repeat: Infinity,
                delay: Math.random() * 2,
                ease: 'easeInOut',
              }}
            />
          ))}
        </div>
      )}

      {/* Navy Blue Gradient Accents */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-0 left-0 w-80 h-80 bg-gradient-to-br from-white/5 to-transparent rounded-full blur-3xl" />
        <div className="absolute bottom-0 right-0 w-80 h-80 bg-gradient-to-tl from-white/5 to-transparent rounded-full blur-3xl" />
      </div>

      {showActions && (
        <motion.div {...enter(0.18)} className="mt-8 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center relative z-10">
          <Button
            to="/campaigns"
            iconRight={ArrowRight}
            className="group w-full !bg-gradient-to-r !from-[#D6B46A] !to-[#C7CED8] !px-7 !text-[#071629] shadow-[0_14px_30px_-14px_rgba(214,180,106,0.7)] hover:-translate-y-0.5 hover:shadow-[0_18px_35px_-14px_rgba(214,180,106,0.8)] sm:w-auto"
          >
            Explore Campaigns
          </Button>
          <Button
            to="/donate"
            variant="gold"
            icon={Heart}
            className="w-full !px-7 sm:w-auto"
          >
            Donate Now
          </Button>
        </motion.div>
      )}

    </PageHeader>
  );
}
