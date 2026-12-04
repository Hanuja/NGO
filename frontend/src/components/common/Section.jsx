import { motion, useReducedMotion } from 'framer-motion';

/** Fade-and-rise animation when an element scrolls into view. */
export function Reveal({ children, delay = 0, className = '' }) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.6, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}

export function SectionHeading({ eyebrow, title, subtitle, align = 'center', light = false, action }) {
  const centered = align === 'center';
  return (
    <div className={`mb-12 flex flex-col gap-6 ${centered ? 'items-center text-center' : 'md:flex-row md:items-end md:justify-between'}`}>
      <div className={centered ? 'max-w-3xl' : 'max-w-3xl'}>
        {eyebrow && <span className={`eyebrow ${light ? 'text-care-gold' : ''}`}>{eyebrow}</span>}
        <h2 className={`mt-3 text-3xl font-semibold leading-tight sm:text-4xl text-balance ${light ? 'text-white' : ''}`}>{title}</h2>
        <div className={`gold-divider mt-5 ${centered ? 'mx-auto' : ''}`} />
        {subtitle && <p className={`mt-5 text-base leading-7 sm:text-lg ${light ? 'text-white/75' : 'text-muted'}`}>{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export function ProgressBar({ value = 0, className = '' }) {
  const pct = Math.max(0, Math.min(100, Number(value) || 0));
  return (
    <div className={`h-2 w-full overflow-hidden rounded-full bg-navy-50 ${className}`} role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
      <motion.div
        className="h-full rounded-full bg-gradient-to-r from-royal to-care-green"
        initial={{ width: 0 }}
        whileInView={{ width: `${pct}%` }}
        viewport={{ once: true }}
        transition={{ duration: 1.1, ease: 'easeOut' }}
      />
    </div>
  );
}

export function PageHeader({ eyebrow, title, subtitle, children, image, imageAlt = '', imagePosition = 'center', headingId }) {
  const reducedMotion = useReducedMotion();

  return (
    <section className="relative flex h-[640px] items-center overflow-hidden bg-hero pb-16 pt-28 text-white sm:h-[680px] sm:pb-20 sm:pt-36 lg:h-[720px] lg:pb-24 lg:pt-40" aria-labelledby={headingId}>
      {image && (
        <div className="absolute inset-0" role={imageAlt ? 'img' : undefined} aria-label={imageAlt || undefined}>
          <img
            src={image}
            alt=""
            width={1600}
            height={1000}
            loading="eager"
            fetchpriority="high"
            onError={(event) => { event.currentTarget.hidden = true; }}
            className="h-full w-full object-cover"
            style={{ objectPosition: imagePosition }}
          />
          <div className="absolute inset-0 bg-[#061F4D]/70" />
          <div className="absolute inset-0 bg-gradient-to-b from-[#061F4D]/45 via-[#0B3D91]/60 to-[#0B3D91]/85" />
        </div>
      )}
      <div className="absolute inset-0 bg-grid opacity-30" aria-hidden="true" />
      <div className="absolute -bottom-24 left-1/2 h-48 w-[120%] -translate-x-1/2 rounded-[100%] bg-white" aria-hidden="true" />
      <div className="container-page relative pb-10 text-center">
        {eyebrow && <span className="eyebrow text-care-gold">{eyebrow}</span>}
        <motion.h1
          id={headingId}
          initial={reducedMotion ? false : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: reducedMotion ? 0 : 0.6 }}
          className="mx-auto mt-4 max-w-3xl text-4xl font-semibold leading-tight text-white sm:text-5xl lg:text-4xl text-balance"
        >
          {title}
        </motion.h1>
        {subtitle && <p className="mx-auto mt-5 max-w-2xl text-base leading-7 text-white/75 sm:text-lg">{subtitle}</p>}
        {children}
      </div>
    </section>
  );
}
