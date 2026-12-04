import { motion } from 'framer-motion';
import { ShieldCheck } from 'lucide-react';

export default function AuthLayout({ title, subtitle, children }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-gradient-to-br from-navy-900 via-navy to-royal p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="absolute -right-24 -top-24 h-96 w-96 rounded-full bg-care-gold/20 blur-3xl" />
        <div className="relative flex items-center gap-3">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-white shadow-sm"><img src="/logo.png" alt="OUR PEOPLE logo" className="h-full w-full object-contain" /></span>
          <p className="font-serif text-xl font-bold tracking-wide">OUR PEOPLE</p>
        </div>
        <div className="relative">
          <h2 className="max-w-md text-4xl font-semibold leading-tight text-white">Together We Build a Better Tomorrow.</h2>
          <div className="mt-5 h-1 w-16 rounded-full bg-care-gold" />
          <p className="mt-6 max-w-md text-white/75">Manage campaigns, donations, volunteers and stories from one secure console.</p>
        </div>
        <p className="relative flex items-center gap-2 text-xs text-white/60">
          <ShieldCheck className="h-4 w-4" /> Authorised staff only. Activity is recorded in the audit log.
        </p>
      </div>
      <div className="flex items-center justify-center p-6">
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-md">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-white shadow-sm"><img src="/logo.png" alt="OUR PEOPLE logo" className="h-full w-full object-contain" /></span>
            <p className="font-serif text-lg font-bold text-navy">OUR PEOPLE</p>
          </div>
          <div className="card p-8">
            <h1 className="text-2xl font-semibold">{title}</h1>
            {subtitle && <p className="mt-2 text-sm text-muted">{subtitle}</p>}
            <div className="mt-6">{children}</div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
