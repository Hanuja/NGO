import { useEffect, useState } from 'react';
import { Navigate, useSearchParams } from 'react-router-dom';
import { Heart, HelpCircle, Home, RefreshCw, XCircle } from 'lucide-react';
import Loader from '../components/common/Loader';
import Button from '../components/common/Button';
import useDocumentTitle from '../hooks/useDocumentTitle';
import { donationService } from '../services/donationService';
import { formatMoney } from '../utils/format';

export default function DonationFailed() {
  useDocumentTitle('Payment not completed');
  const [params] = useSearchParams();
  const reference = params.get('reference') || '';
  const [donation, setDonation] = useState(null);
  const [loading, setLoading] = useState(!!reference);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!reference) return;
    donationService.verify(reference)
      .then((response) => setDonation(response.data))
      .catch((requestError) => setError(requestError.message || 'Could not check the donation status.'))
      .finally(() => setLoading(false));
  }, [reference]);

  if (donation && ['successful', 'partially_refunded'].includes(donation.status)) {
    return <Navigate to={`/donation-success?reference=${encodeURIComponent(reference)}`} replace />;
  }

  const pending = donation && ['pending', 'processing'].includes(donation.status);

  return (
    <>
      <section className="relative overflow-hidden bg-[#07172B] pb-20 pt-32 text-white sm:pt-40" aria-labelledby="payment-status-heading">
        <div className="absolute inset-0 bg-grid opacity-20" aria-hidden="true" />
        <div className="absolute -bottom-24 left-1/2 h-48 w-[120%] -translate-x-1/2 rounded-[100%] bg-[#F4F7FB]" aria-hidden="true" />
        <div className="container-page relative pb-10 text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#9AB9DB]">Donation status</p>
          <h1 id="payment-status-heading" className="mx-auto mt-4 max-w-3xl text-4xl font-semibold leading-tight sm:text-5xl">Your payment was not completed</h1>
          <p className="mx-auto mt-5 max-w-2xl text-base leading-7 text-white/70">Card payments are currently unavailable. You can still donate by bank transfer and upload your receipt.</p>
        </div>
      </section>

      <section className="bg-[#F4F7FB] pb-20 pt-4 sm:pb-24">
        <div className="container-page max-w-2xl">
          {loading ? (
            <div className="rounded-[24px] border border-[#142F50]/10 bg-white"><Loader label="Checking your donation status…" /></div>
          ) : (
            <div className="rounded-[24px] border border-[#142F50]/10 bg-white p-7 text-center shadow-[0_24px_60px_-40px_rgba(7,23,43,.4)] sm:p-10">
              <XCircle className="mx-auto h-16 w-16 text-[#315F91]" />
              <h2 className="mt-5 text-2xl font-semibold text-[#0B1F3A]">
                {pending ? 'Your donation is still being confirmed' : donation?.status === 'cancelled' ? 'Your checkout was cancelled' : 'No completed donation was recorded'}
              </h2>
              <p className="mx-auto mt-3 max-w-lg text-sm leading-6 text-[#315F91]">
                {pending
                  ? 'Please wait for confirmation before submitting another donation.'
                  : error || 'Return to the donation form and choose Upload Receipt to continue by bank transfer.'}
              </p>
              {donation && (
                <p className="mx-auto mt-6 inline-block rounded-2xl bg-[#EAF1F8] px-5 py-3 text-sm text-[#0B1F3A]">
                  <span className="font-semibold">{formatMoney(donation.amount, donation.currency)}</span> · {donation.campaign || donation.cause || 'General Fund'} · Ref {donation.reference}
                </p>
              )}

              <div className="mt-8 flex flex-wrap justify-center gap-3">
                {pending && <Button to={`/donation-success?reference=${encodeURIComponent(reference)}`} icon={RefreshCw}>Check donation status</Button>}
                <Button to="/donate" icon={Heart}>Return to donation form</Button>
                <Button to="/contact" variant="outline" icon={HelpCircle}>Get help</Button>
                <Button to="/" variant="secondary" icon={Home}>Return home</Button>
              </div>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
