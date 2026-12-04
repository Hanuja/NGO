import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import {
  CalendarDays,
  Eye,
  Globe2,
  HandHeart,
  Headset,
  MapPin,
  ShieldCheck,
  User,
  Users,
} from 'lucide-react';
import { countryName } from '../../utils/countries';
import { formatAmount, formatDate, formatMoney, formatNumber } from '../../utils/format';
import { useOrg } from '../../context/SiteContext';

const EASE = [0.22, 1, 0.36, 1];

const STATUS_STYLE = {
  active: { label: 'Active', className: 'border-white/20 bg-[#0B1F3A]/90 text-white' },
  paused: { label: 'Pending', className: 'border-white/20 bg-[#142F50]/90 text-white' },
  completed: { label: 'Completed', className: 'border-white/20 bg-[#1E416B]/90 text-white' },
};

function MetaRow({ icon: Icon, children }) {
  return (
    <span className="flex items-center gap-2 text-sm text-[#EAF1F8]/75">
      <Icon className="h-3.5 w-3.5 shrink-0 text-[#EAF1F8]" aria-hidden="true" />
      {children}
    </span>
  );
}

function InfoBox({ icon: Icon, title, text, href }) {
  const className = 'flex items-center gap-3 rounded-2xl border border-white/10 bg-[#142F50] p-4 transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#1E416B]';
  const body = (
    <>
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#315F91] text-white">
        <Icon className="h-4 w-4" aria-hidden="true" />
      </span>
      <span className="min-w-0">
        <span className="block text-sm font-bold text-white">{title}</span>
        <span className="mt-0.5 block text-xs leading-5 text-[#EAF1F8]/70">{text}</span>
      </span>
    </>
  );

  if (href?.startsWith('/')) return <Link to={href} className={className}>{body}</Link>;
  if (href) return <a href={href} className={className}>{body}</a>;
  return <div className={className}>{body}</div>;
}

export default function DonationSummary({ campaign, cause, amount, currency, frequency, form, paymentCategory, paymentMethod, fee = 0 }) {
  const reducedMotion = useReducedMotion();
  const org = useOrg();
  const target = Number(campaign?.goal_amount) || 0;
  const raised = Number(campaign?.raised_amount) || 0;
  const percentage = target > 0 ? (raised / target) * 100 : 0;
  const displayPercentage = Math.min(Math.max(percentage, 0), 100);
  const remaining = Math.max(target - raised, 0);
  const amountNumber = Number(amount) || 0;
  const feeNumber = Number(fee) || 0;
  const campaignCurrency = campaign?.currency || currency;
  const status = STATUS_STYLE[campaign?.status] || STATUS_STYLE.active;
  const supportEmail = org?.email || org?.official_email || '';
  const supportHref = supportEmail ? `mailto:${supportEmail}` : '/contact';
  const supportText = supportEmail || 'Contact our support team';

  const rows = [
    ['Donor type', form.donor_type === 'organization' ? 'Organization / Corporate' : 'Individual'],
    ['Country', countryName(form.country) || 'Not selected'],
    ['Payment category', paymentCategory === 'local' ? 'Local donation' : paymentCategory === 'international' ? 'International donation' : '—'],
    ['Payment method', paymentMethod || '—'],
    ['Frequency', frequency === 'monthly' ? 'Monthly' : 'One-time'],
    ['Currency', currency || '—'],
    ['Donation amount', amountNumber > 0 ? formatMoney(amountNumber, currency) : '—'],
    ['Processing fee', formatMoney(feeNumber, currency)],
  ];

  return (
    <aside className="lg:sticky lg:top-28 lg:self-start" aria-labelledby="donation-summary-heading">
      <motion.div
        initial={reducedMotion ? false : { opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55, ease: EASE }}
        className="overflow-hidden rounded-[24px] bg-[#07172B] shadow-[0_24px_60px_-36px_rgba(7,23,43,0.6)]"
      >
        <div className="p-6 sm:p-7">
          {/* Campaign / Cause header */}
          <div className="mb-5">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#EAF1F8]/60">Donation summary</p>
            <h3 id="donation-summary-heading" className="mt-2 font-serif text-xl font-semibold text-white">
              {campaign?.title || cause || 'Your donation'}
            </h3>
            {campaign && (
              <div className="mt-4">
                <div className="flex items-center justify-between text-xs text-[#EAF1F8]/70">
                  <span>{formatMoney(raised, campaignCurrency)} raised</span>
                  <span>Goal {formatMoney(target, campaignCurrency)}</span>
                </div>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/10">
                  <motion.div
                    className="h-full rounded-full bg-gradient-to-r from-[#315F91] to-[#EAF1F8]"
                    initial={reducedMotion ? false : { width: 0 }}
                    animate={{ width: `${displayPercentage}%` }}
                    transition={{ duration: 0.9, ease: EASE }}
                  />
                </div>
                <p className="mt-2 text-xs text-[#EAF1F8]/60">
                  {displayPercentage.toFixed(0)}% funded{remaining > 0 ? ` · ${formatMoney(remaining, campaignCurrency)} to go` : ''}
                </p>
              </div>
            )}
          </div>

          {/* Detail rows */}
          <dl className="mt-5 space-y-2.5">
            {rows.map(([label, value]) => (
              <div key={label} className="flex items-center justify-between gap-3 text-sm">
                <dt className="text-[#EAF1F8]/60">{label}</dt>
                <dd className="text-right font-medium text-[#EAF1F8]">{value}</dd>
              </div>
            ))}
          </dl>

          {/* Trust badges */}
          <div className="mt-6 space-y-3 border-t border-white/10 pt-5">
            <InfoBox icon={ShieldCheck} title="Secure payment" text="Encrypted and processed by a trusted provider." />
            <InfoBox icon={Headset} title="Need help?" text={supportText} href={supportHref} />
          </div>
        </div>
      </motion.div>
    </aside>
  );
}
