import { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, HandHeart } from 'lucide-react';
import { formatAmount } from '../../utils/format';

const NAVY = '#0B1F3A';
const EASE = [0.22, 1, 0.36, 1];

/**
 * Donation campaign card (navy #0B1F3A and white only).
 * Every figure comes from the API: raised_amount is the sum of verified donations,
 * and the percentage / remaining amount are calculated from it here.
 */
export default function DonationCampaignCard({ campaign, index = 0, onDonate }) {
  const reduced = useReducedMotion();
  const [imgFailed, setImgFailed] = useState(false);

  const currency = campaign.currency || 'LKR';
  const target = Number(campaign.goal_amount) || 0;
  const raised = Number(campaign.raised_amount) || 0;
  const percentage = target > 0 ? (raised / target) * 100 : 0;
  const displayPercentage = Math.min(percentage, 100);
  const remaining = Math.max(target - raised, 0);
  const accepting = campaign.accepting_donations !== false && campaign.status === 'active';
  const closedLabel = campaign.status === 'completed' ? 'Campaign completed' : 'Donations paused';

  const card = {
    hidden: { opacity: 0, y: reduced ? 0 : 28 },
    visible: { opacity: 1, y: 0, transition: { duration: reduced ? 0 : 0.6, delay: reduced ? 0 : (index % 3) * 0.08, ease: EASE } },
    hover: { y: reduced ? 0 : -6, transition: { duration: 0.3, ease: EASE } },
  };
  const image = { visible: { scale: 1 }, hover: { scale: reduced ? 1 : 1.06, transition: { duration: 0.7, ease: EASE } } };

  return (
    <motion.article
      variants={card}
      initial="hidden"
      whileInView="visible"
      whileHover="hover"
      viewport={{ once: true, amount: 0.2 }}
      className="flex h-full flex-col rounded-[26px] border border-[#0B1F3A]/15 bg-white p-3 shadow-[0_18px_40px_-28px_rgba(11,31,58,0.45)] transition-shadow duration-300 hover:shadow-[0_28px_55px_-30px_rgba(11,31,58,0.55)]"
    >
      <div className="relative aspect-[4/3] overflow-hidden rounded-[20px] bg-[#0B1F3A]/[0.04]">
        {campaign.image_url && !imgFailed ? (
          <motion.img
            variants={image}
            src={campaign.image_url}
            alt={campaign.title}
            loading="lazy"
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center" role="img" aria-label={campaign.title}>
            <HandHeart className="h-12 w-12 text-[#0B1F3A]/30" strokeWidth={1.4} />
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col px-3 pb-3 pt-5">
        <span className="inline-flex w-fit items-center rounded-full border border-[#0B1F3A]/20 bg-white px-3 py-1 text-xs font-semibold uppercase tracking-[0.12em] text-[#0B1F3A]">
          {campaign.category_name || 'General'}
        </span>

        <h3 className="mt-3 font-serif text-xl font-semibold leading-snug text-[#0B1F3A]">{campaign.title}</h3>

        <p className="mt-2 line-clamp-3 min-h-[4.5rem] text-sm leading-6 text-[#0B1F3A]/70" title={campaign.summary || undefined}>
          {campaign.summary || ''}
        </p>

        <div className="mt-5 border-t border-[#0B1F3A]/10 pt-5">
          <p className="text-[15px] font-bold tabular-nums text-[#0B1F3A]">
            {formatAmount(raised, currency)} <span className="font-medium text-[#0B1F3A]/70">raised</span>
          </p>
          <p className="mt-1 text-sm tabular-nums text-[#0B1F3A]/70">
            {target > 0 ? <>of {formatAmount(target, currency)} target</> : 'No fixed target'}
          </p>

          {target > 0 && (
            <>
              <span className="mt-4 inline-flex items-center rounded-full bg-[#0B1F3A] px-3 py-1 text-xs font-semibold text-white">
                {Math.floor(percentage)}% Fund Collected
              </span>
              <div
                className="mt-3 h-2 overflow-hidden rounded-full bg-[#0B1F3A]/10"
                role="progressbar"
                aria-label={`${campaign.title}: ${Math.floor(percentage)}% of target collected`}
                aria-valuenow={Math.round(displayPercentage)}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <motion.div
                  className="h-full rounded-full"
                  style={{ backgroundColor: NAVY }}
                  initial={{ width: reduced ? `${displayPercentage}%` : 0 }}
                  whileInView={{ width: `${displayPercentage}%` }}
                  viewport={{ once: true }}
                  transition={{ duration: reduced ? 0 : 1.1, delay: reduced ? 0 : 0.2, ease: EASE }}
                />
              </div>
              <p className="mt-2 text-xs font-medium tabular-nums text-[#0B1F3A]/70">{formatAmount(remaining, currency)} remaining</p>
            </>
          )}
        </div>

        <div className="mt-auto pt-6">
          {accepting ? (
            <motion.button
              type="button"
              onClick={() => onDonate?.(campaign)}
              whileHover={reduced ? undefined : { scale: 1.015 }}
              whileTap={reduced ? undefined : { scale: 0.985 }}
              className="group inline-flex w-full items-center justify-center gap-2 rounded-full bg-care-gold px-6 py-3.5 text-sm font-semibold uppercase tracking-[0.12em] text-ink transition hover:brightness-95 focus-visible:outline-[#0B1F3A]"
              aria-label={`Donate now to ${campaign.title}`}
            >
              Donate Now
              <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" aria-hidden="true" />
            </motion.button>
          ) : (
            <span className="inline-flex w-full items-center justify-center rounded-full border border-[#0B1F3A]/20 px-6 py-3.5 text-sm font-semibold uppercase tracking-[0.12em] text-[#0B1F3A]/50">
              {closedLabel}
            </span>
          )}
        </div>
      </div>
    </motion.article>
  );
}
