import { useState } from 'react';
import { ArrowLeft, CreditCard, Landmark, RotateCw, ShieldAlert } from 'lucide-react';
import { motion, useReducedMotion } from 'framer-motion';
import { Link } from 'react-router-dom';
import useDocumentTitle from '../../hooks/useDocumentTitle';

const cardBrands = {
  visa: {
    name: 'Visa',
    background: 'linear-gradient(135deg, #071629 0%, #0B1F3A 54%, #173B62 100%)',
    accent: '#E8EDF4',
    number: '•••• •••• •••• ••••',
  },
  mastercard: {
    name: 'Mastercard',
    background: 'linear-gradient(135deg, #071629 0%, #10243D 58%, #302A26 100%)',
    accent: '#E5C47A',
    number: '•••• •••• •••• ••••',
  },
};

function CardChip() {
  return (
    <span className="relative block h-9 w-12 overflow-hidden rounded-md border border-[#E6D6A4]/70 bg-gradient-to-br from-[#FFF3C7] via-[#C4A95D] to-[#F5E9BA]" aria-hidden="true">
      <span className="absolute left-1/2 top-0 h-full w-px -translate-x-1/2 bg-[#8F783B]/50" />
      <span className="absolute left-0 top-1/2 h-px w-full -translate-y-1/2 bg-[#8F783B]/50" />
      <span className="absolute left-1 top-1 h-3 w-4 rounded-sm border border-[#8F783B]/40" />
      <span className="absolute bottom-1 right-1 h-3 w-4 rounded-sm border border-[#8F783B]/40" />
    </span>
  );
}

function BrandMark({ brand }) {
  if (brand === 'mastercard') {
    return (
      <span className="relative flex h-9 w-14 items-center" aria-label="Mastercard">
        <span className="absolute left-0 h-7 w-7 rounded-full bg-[#EB001B]" />
        <span className="absolute left-5 h-7 w-7 rounded-full bg-[#F79E1B]/95" />
      </span>
    );
  }

  return (
    <span className="flex h-9 w-12 items-center justify-end text-white" aria-label="Credit card">
      <CreditCard className="h-8 w-8" strokeWidth={1.8} aria-hidden="true" />
    </span>
  );
}

function CardPreview({ brand, flipped, onFlip, reduceMotion }) {
  const card = cardBrands[brand];
  const mastercard = brand === 'mastercard';

  return (
    <div className="mx-auto w-full max-w-lg">
      <button
        type="button"
        onClick={onFlip}
        aria-label={flipped ? 'Show the front of the sample card' : 'Show the back of the sample card'}
        aria-pressed={flipped}
        className="block w-full appearance-none rounded-2xl border-0 bg-transparent p-0 text-left focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-[#315F91]"
        style={{ perspective: '1400px' }}
      >
        <motion.span
          className="relative block w-full"
          style={{ aspectRatio: '1.586 / 1', transformStyle: 'preserve-3d' }}
          animate={{ rotateY: flipped ? 180 : 0 }}
          transition={{ duration: reduceMotion ? 0 : 0.7, ease: [0.4, 0, 0.2, 1] }}
        >
          <span
            className="absolute inset-0 overflow-hidden rounded-2xl p-5 text-white shadow-[0_24px_50px_-18px_rgba(7,22,41,.65)] sm:p-7"
            style={{
              backfaceVisibility: 'hidden',
              WebkitBackfaceVisibility: 'hidden',
              background: card.background,
            }}
          >
            <span className="pointer-events-none absolute -right-10 -top-20 h-56 w-56 rounded-full border border-white/10 bg-white/[0.03]" />
            <span className="pointer-events-none absolute -bottom-28 left-1/4 h-48 w-72 rotate-[-18deg] rounded-full border border-white/[0.08] bg-gradient-to-r from-white/[0.06] to-transparent" />
            {mastercard && <span className="pointer-events-none absolute bottom-0 right-0 h-2/3 w-1/2 bg-gradient-to-tl from-[#D5AF55]/10 to-transparent" />}

            <span className="relative flex items-start justify-between">
              <CardChip />
              <BrandMark brand={brand} />
            </span>
            <span className="relative mt-5 block whitespace-nowrap font-mono text-[clamp(0.8rem,3.8vw,1.35rem)] tracking-[0.12em]" style={{ color: card.accent }}>
              {card.number}
            </span>
            <span className="relative mt-5 flex items-end justify-between gap-3 text-[10px] uppercase tracking-[0.16em]" style={{ color: `${card.accent}B8` }}>
              <span className="min-w-0">
                <span className="block text-[8px] tracking-[0.18em] opacity-70">Cardholder</span>
                <span className="mt-1 block truncate text-xs font-semibold tracking-[0.12em]" style={{ color: card.accent }}>CARDHOLDER NAME</span>
              </span>
              <span className="shrink-0 text-right">
                <span className="block text-[8px] tracking-[0.18em] opacity-70">Expires</span>
                <span className="mt-1 block text-xs font-semibold tracking-[0.12em]" style={{ color: card.accent }}>MM/YY</span>
              </span>
            </span>
          </span>

          <span
            className="absolute inset-0 overflow-hidden rounded-2xl text-white shadow-[0_24px_50px_-18px_rgba(7,22,41,.65)]"
            style={{
              backfaceVisibility: 'hidden',
              WebkitBackfaceVisibility: 'hidden',
              transform: 'rotateY(180deg)',
              background: card.background,
            }}
          >
            <span className="pointer-events-none absolute inset-0 bg-gradient-to-br from-white/[0.08] via-transparent to-[#D5AF55]/[0.08]" />
            <span className="relative mt-7 block h-11 w-full bg-black shadow-inner sm:mt-8 sm:h-12" />
            <span className="relative mx-5 mt-5 flex h-10 items-center justify-between rounded bg-gradient-to-r from-[#F9FAFC] to-[#E8E9E8] px-3 sm:mx-7 sm:h-11">
              <span className="text-[8px] italic text-[#667085]">Authorized signature</span>
              <span className="font-mono text-sm font-bold tracking-[0.22em] text-[#17191D]">•••</span>
            </span>
            <span className="relative mt-3 block px-5 text-[8px] leading-relaxed text-white/65 sm:px-7">
              For your security, never share your card details or security code.
            </span>
          </span>
        </motion.span>
      </button>
      <p className="mt-4 flex items-center justify-center gap-1.5 text-xs text-[#315F91]/80">
        <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
        Select the sample card to flip it
      </p>
    </div>
  );
}

function DisabledCardForm() {
  const disabledInputClass = 'mt-1.5 block w-full cursor-not-allowed rounded-xl border border-[#142F50]/15 bg-[#F8FAFC] px-3.5 py-3 text-sm text-[#315F91]/60 placeholder:text-[#315F91]/50';

  return (
    <fieldset disabled className="min-w-0">
      <legend className="mb-1 text-lg font-semibold text-[#0B1F3A]">Card details</legend>
      <p className="mb-5 text-sm leading-6 text-[#315F91]">Secure card entry will be available when our payment provider is connected.</p>
      <div className="space-y-4 opacity-75">
        <label className="block text-sm font-medium text-[#0B1F3A]">
          Cardholder name
          <input className={disabledInputClass} placeholder="Unavailable until setup is complete" autoComplete="off" />
        </label>
        <label className="block text-sm font-medium text-[#0B1F3A]">
          Card number
          <input className={disabledInputClass} placeholder="•••• •••• •••• ••••" inputMode="numeric" autoComplete="off" />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="block text-sm font-medium text-[#0B1F3A]">
            Expiry date
            <input className={disabledInputClass} placeholder="MM/YY" autoComplete="off" />
          </label>
          <label className="block text-sm font-medium text-[#0B1F3A]">
            Security code
            <input className={disabledInputClass} placeholder="•••" inputMode="numeric" autoComplete="off" />
          </label>
        </div>
      </div>
      <button type="button" disabled className="mt-6 inline-flex w-full cursor-not-allowed items-center justify-center gap-2 rounded-xl bg-[#0B1F3A]/50 px-5 py-3.5 text-sm font-semibold text-white">
        <CreditCard className="h-4 w-4" aria-hidden="true" />
        Card payment unavailable
      </button>
      <p className="mt-3 text-center text-xs text-[#315F91]/75">No card details are requested, stored, or sent.</p>
    </fieldset>
  );
}

export default function PremiumCheckout() {
  useDocumentTitle('Card payments unavailable');
  const reduceMotion = useReducedMotion();
  const [flipped, setFlipped] = useState(false);

  return (
    <main className="min-h-[65vh] bg-[#F4F7FB] py-10 sm:py-16">
      <div className="container-page max-w-6xl">
        <Link to="/donate" className="inline-flex items-center gap-2 rounded-xl border border-[#142F50]/15 bg-white px-4 py-2 text-sm font-semibold text-[#0B1F3A] hover:bg-[#EAF1F8]">
          <ArrowLeft className="h-4 w-4" />
          Back to donation
        </Link>

        <section className="mt-6 rounded-[24px] border border-[#142F50]/10 bg-white p-5 shadow-[0_24px_60px_-40px_rgba(7,23,43,.4)] sm:p-9">
          <div className="mx-auto max-w-2xl text-center">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-50 text-amber-700">
              <ShieldAlert className="h-6 w-6" />
            </span>
            <h1 className="mt-4 text-3xl font-semibold text-[#0B1F3A]">Online card payments aren’t connected yet</h1>
            <p className="mt-3 text-sm leading-6 text-[#315F91]">
              The payment provider is not connected, so card donations are unavailable. The card below is a visual sample only; card details are not collected or sent.
            </p>
            <div role="status" className="mt-5 inline-flex items-center gap-2 rounded-full bg-amber-50 px-4 py-2 text-xs font-semibold text-amber-800">
              <span className="h-2 w-2 rounded-full bg-amber-500" aria-hidden="true" />
              Payment backend not connected
            </div>
          </div>

          <div className="checkout-payment-layout mt-9">
            <div className="checkout-payment-form rounded-2xl border border-[#142F50]/10 bg-white p-5 sm:p-6">
              <div className="mb-5">
                <h2 className="font-semibold text-[#0B1F3A]">Payment method</h2>
                <p className="mt-1 text-xs text-[#315F91]">Card entry is disabled until secure provider-hosted fields are configured.</p>
              </div>
              <DisabledCardForm />
            </div>

            <div className="checkout-card-preview rounded-2xl border border-[#142F50]/10 bg-[#F8FAFC] p-5 sm:p-7">
              <div className="mb-5 flex items-center justify-between gap-3">
                <div>
                  <h2 className="font-semibold text-[#0B1F3A]">3D card preview</h2>
                </div>
                <CreditCard className="h-5 w-5 shrink-0 text-[#315F91]" aria-hidden="true" />
              </div>
              <CardPreview
                brand="mastercard"
                flipped={flipped}
                onFlip={() => setFlipped((value) => !value)}
                reduceMotion={reduceMotion}
              />
            </div>
          </div>

          <div className="mt-8 flex flex-col items-center gap-3 border-t border-[#142F50]/10 pt-6 text-center">
            <p className="flex items-center gap-2 text-sm font-medium text-[#315F91]">
              <Landmark className="h-4 w-4" aria-hidden="true" />
              You can still donate by bank transfer.
            </p>
            <Link to="/donate" className="text-sm font-semibold text-[#0B1F3A] underline decoration-[#315F91]/40 underline-offset-4 hover:text-[#315F91]">
              Return to the donation form and choose Upload Receipt
            </Link>
          </div>
        </section>
      </div>
    </main>
  );
}
