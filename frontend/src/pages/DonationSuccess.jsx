import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { CheckCircle2, Clock, Download, ExternalLink, Heart, Home, Mail, XCircle } from 'lucide-react';
import Loader from '../components/common/Loader';
import Button from '../components/common/Button';
import Hero from '../components/home/Hero';
import useDocumentTitle from '../hooks/useDocumentTitle';
import { donationService } from '../services/donationService';
import { formatDate, formatMoney } from '../utils/format';

const paymentMethodLabel = (donation) => {
  const method = donation.payment_method || donation.payment_method_type;
  if (!method) return 'Secure payment';
  if (['bank_transfer', 'physical_bank_transfer'].includes(String(method).toLowerCase())) return 'Bank transfer';
  return String(method)
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
};

export default function DonationSuccess() {
  useDocumentTitle('Donation confirmation');
  const [params] = useSearchParams();
  const reference = params.get('reference') || sessionStorage.getItem('cp_last_donation') || '';
  const [state, setState] = useState({ loading: true, data: null, error: null });
  const attempts = useRef(0);

  useEffect(() => {
    if (!reference) {
      setState({ loading: false, data: null, error: { message: 'No donation reference was provided.' } });
      return undefined;
    }
    let timer;
    let cancelled = false;
    const check = async () => {
      try {
        const res = await donationService.verify(reference);
        if (cancelled) return;
        setState({ loading: false, data: res.data, error: null });
        const bankReceiptStatus = res.data.gateway === 'bank_transfer';
        if (!bankReceiptStatus && ['pending', 'processing'].includes(res.data.status) && attempts.current < 10) {
          attempts.current += 1;
          timer = setTimeout(check, 3000);
        }
      } catch (error) {
        if (!cancelled) setState({ loading: false, data: null, error });
      }
    };
    check();
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [reference]);

  const d = state.data;
  const verified = d && ['successful', 'partially_refunded'].includes(d.status);
  const receiptPending = d?.gateway === 'bank_transfer' && d?.receipt_status === 'pending_verification';
  const receiptRejected = d?.gateway === 'bank_transfer' && d?.receipt_status === 'rejected';
  const pending = d && ['pending', 'processing'].includes(d.status) && !receiptPending && !receiptRejected;
  const cancelled = d?.status === 'cancelled';
  const failed = d?.status === 'failed';
  const refunded = d?.status === 'refunded';
  const refundProcessing = d?.release_status === 'refund_processing' || d?.receipt_status === 'refund_processing';
  const orgPendingApproval = verified && d?.donor_type === 'organization' && d?.release_status === 'pending_admin_approval';
  const orgApproved = verified && d?.donor_type === 'organization' && d?.release_status === 'approved';
  const title = receiptPending ? 'Donation Submitted — Receipt Pending Verification' : receiptRejected ? 'Receipt Not Verified' : refundProcessing ? 'Refund Processing' : orgPendingApproval ? 'Payment Verified — Pending Admin Approval' : orgApproved ? 'Donation Approved' : verified ? 'Thank you for your generosity' : pending ? 'Confirming your payment…' : cancelled ? 'Payment cancelled' : refunded ? 'Payment refunded' : failed ? 'Payment failed' : 'Donation status';
  const payoutStatus = d?.release_status === 'pending_admin_approval'
    ? 'Pending admin approval'
    : d?.release_status === 'approved'
      ? 'Approved; no transfer was initiated by this application'
      : d?.release_status === 'refund_processing'
        ? 'Refund processing by bank transfer'
      : d?.release_status === 'refunded'
        ? 'Refunded'
        : null;
  const retryUrl = d?.campaign_id
    ? `/donate?campaign=${encodeURIComponent(d.campaign_id)}`
    : `/donate?cause=${encodeURIComponent(d?.cause_slug || 'general-fund')}`;
  const details = d ? [
    ['Donor', d.donor_type === 'organization' ? d.organization_name : `${d.first_name || ''} ${d.last_name || ''}`.trim()],
    ['Contact', d.donor_type === 'organization' ? `${d.first_name || ''} ${d.last_name || ''}`.trim() : null],
    ['Supporting', d.campaign || d.cause || 'General Fund'],
    ['Amount', `${formatMoney(d.amount, d.currency)}${d.frequency === 'monthly' ? ' / month' : ''}`],
    ['Payment method', paymentMethodLabel(d)],
    ['Payment category', d.payment_category === 'local' ? 'Local donation' : 'International donation'],
    ['Organization approval', d.donor_type === 'organization' ? payoutStatus : null],
    ['Transaction ID', verified ? d.transaction_id : null],
    ['Reported transfer reference (unverified)', receiptPending ? d.reported_transfer_reference : null],
    ['Date', formatDate(verified ? d.paid_at : d.receipt_submitted_at || d.created_at)],
    ['Donation ID', d.reference],
    ['Payment status', receiptPending ? 'Receipt Submitted – Pending Verification' : receiptRejected ? 'Receipt Rejected' : refundProcessing ? 'Refund Processing' : orgPendingApproval ? 'Payment Verified – Pending Admin Approval' : orgApproved ? 'Approved' : verified ? 'Payment Verified' : d.payment_status],
    ['Receipt number', verified ? d.receipt_number : null],
  ].filter(([, value]) => value) : [];

  return (
    <>
      <Hero showActions={false} />

      <section className="bg-white pb-20 pt-8 sm:pb-24" aria-labelledby="donation-status-heading">
        <div className="container-page max-w-3xl">
          <div className="mb-8 text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#315F91]">Donation confirmation</p>
            <h2 id="donation-status-heading" className="mx-auto mt-3 max-w-3xl text-3xl font-semibold leading-tight text-[#0B1F3A] sm:text-4xl">{title}</h2>
            <p className="mx-auto mt-4 max-w-2xl text-sm leading-6 text-[#315F91]">{receiptPending || receiptRejected ? 'Your receipt status is recorded by our server. A receipt upload is not treated as proof that the bank received funds.' : 'Your payment status is confirmed by bank verification or directly with the payment provider, never from a browser success response alone.'}</p>
          </div>
          {state.loading ? (
            <div className="rounded-[24px] border border-[#142F50]/10 bg-white"><Loader label="Verifying your payment with our provider…" /></div>
          ) : state.error ? (
            <div className="rounded-[24px] border border-[#142F50]/10 bg-white p-10 text-center">
              <XCircle className="mx-auto h-14 w-14 text-[#315F91]" />
              <h2 className="mt-5 text-2xl font-semibold text-[#0B1F3A]">We could not find this donation</h2>
              <p className="mt-3 text-sm leading-6 text-[#315F91]">{state.error.message}</p>
              <Button to="/donate" className="mt-6" icon={Heart}>Choose a campaign</Button>
            </div>
          ) : (
            <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="overflow-hidden rounded-[24px] border border-[#142F50]/10 bg-white shadow-[0_24px_60px_-40px_rgba(7,23,43,.4)]">
              <div className="bg-[#EAF1F8] px-6 py-9 text-center sm:px-10 sm:py-11">
                {verified && <CheckCircle2 className="mx-auto h-16 w-16 text-[#315F91]" />}
                {receiptRejected && <XCircle className="mx-auto h-16 w-16 text-amber-600" />}
                {(pending || receiptPending || refundProcessing) && <Clock className="mx-auto h-16 w-16 animate-pulse text-[#315F91]" />}
                {cancelled && <XCircle className="mx-auto h-16 w-16 text-[#315F91]" />}
                {refunded && <XCircle className="mx-auto h-16 w-16 text-[#315F91]" />}
                {failed && <XCircle className="mx-auto h-16 w-16 text-[#315F91]" />}
                <h2 className="mt-5 text-2xl font-semibold text-[#0B1F3A]">
                  {receiptPending && 'Your receipt is pending bank verification'}
                  {receiptRejected && 'The uploaded receipt was not verified'}
                  {refundProcessing && 'Your bank refund is being processed'}
                  {verified && !refundProcessing && `Thank you, ${d.first_name}!`}
                  {pending && 'Your payment is being confirmed'}
                  {cancelled && 'Your payment was cancelled'}
                  {refunded && 'Your payment has been refunded'}
                  {failed && 'Your payment was not completed'}
                </h2>
                <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-[#315F91]">
                  {receiptPending && 'Your receipt has been submitted. An administrator must independently confirm the actual bank credit before this donation is marked as paid.'}
                  {receiptRejected && 'The bank credit could not be verified from this receipt. Please contact our team before making another transfer.'}
                  {refundProcessing && 'An administrator has recorded the outgoing bank transfer. The donation will show as refunded only after the transfer is confirmed against the bank statement.'}
                  {verified && !refundProcessing && `Your ${d.frequency === 'monthly' ? 'monthly ' : ''}donation has been verified. ${d.receipt_emailed ? `A receipt has been emailed to ${d.email_masked}.` : 'Your PDF receipt is available below.'}`}
                  {pending && 'We are waiting for confirmation from the payment provider. This usually takes a few seconds — this page refreshes automatically.'}
                  {cancelled && 'You cancelled the payment. No successful donation has been recorded.'}
                  {refunded && (d.gateway === 'bank_transfer' ? 'The outgoing bank transfer has been confirmed against the bank statement.' : 'The payment provider confirms this payment was refunded.')}
                  {failed && (d.failure_reason || 'The payment was declined. No successful donation has been recorded.')}
                  {orgPendingApproval && 'The bank credit has been verified and your organization donation is awaiting admin approval. This application does not hold or release funds.'}
                  {orgApproved && 'Your organization donation has been approved after bank verification. No payout or bank transfer was initiated by this application.'}
                </p>
              </div>

              <dl className="grid gap-px bg-[#142F50]/10 sm:grid-cols-2">
                {details.map(([label, value]) => (
                  <div key={label} className="bg-white px-6 py-4">
                    <dt className="text-xs uppercase tracking-[0.12em] text-[#315F91]">{label}</dt>
                    <dd className="mt-1 break-all text-sm font-semibold text-[#0B1F3A]">{value}</dd>
                  </div>
                ))}
              </dl>

              <div className="flex flex-wrap justify-center gap-3 p-6 sm:p-8">
                {verified && d.receipt_available && <Button href={donationService.receiptUrl(d.reference)} icon={Download}>Download receipt</Button>}
                {verified && d.campaign_id && <Button to={`/campaign/${d.campaign_id}`} variant="secondary" icon={ExternalLink}>View campaign</Button>}
                {(failed || cancelled) && <Button to={retryUrl} icon={Heart}>Try again</Button>}
                <Button to="/" variant="outline" icon={Home}>Return home</Button>
              </div>

              {d.mode === 'sandbox' && <p className="border-t border-[#142F50]/10 bg-[#EAF1F8] px-6 py-3 text-center text-xs text-[#315F91]">Sandbox mode: this was a test payment and no funds were transferred.</p>}
              {verified && d.receipt_emailed && (
                <p className="flex items-center justify-center gap-2 border-t border-[#142F50]/10 px-6 py-4 text-sm text-[#315F91]">
                  <Mail className="h-4 w-4" /> Didn’t receive your receipt? Check spam or <a href="/contact" className="font-semibold text-[#0B1F3A] underline">contact us</a>.
                </p>
              )}
            </motion.div>
          )}
        </div>
      </section>
    </>
  );
}
