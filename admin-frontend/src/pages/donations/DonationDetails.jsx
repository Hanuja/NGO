import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Download, Loader2, Mail, RotateCcw } from 'lucide-react';
import Page from '../../components/common/Page';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import StatusBadge from '../../components/common/StatusBadge';
import { Field } from '../../components/common/Form';
import useFetch from '../../hooks/useFetch';
import { donationService } from '../../services/donationService';
import { useToast } from '../../context/ToastContext';
import { useAuth } from '../../context/AuthContext';
import { formatDate, formatMoney, parseDate } from '../../utils/format';
import { countryName } from '../../utils/countries';

const when = (v) => (v ? parseDate(v)?.toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' }) : '—');

function Info({ title, rows }) {
  return (
    <section className="card p-6">
      <h2 className="mb-4 font-sans text-base font-semibold">{title}</h2>
      <dl className="space-y-3 text-sm">
        {rows.filter(Boolean).map(([k, v]) => (
          <div key={k} className="flex flex-wrap justify-between gap-x-6 gap-y-1 border-b border-navy-50 pb-2">
            <dt className="text-muted">{k}</dt>
            <dd className="break-all text-right font-medium">{v ?? '—'}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

export default function DonationDetails() {
  const { id } = useParams();
  const notify = useToast();
  const { can } = useAuth();
  const { data: d, loading, error, reload } = useFetch(() => donationService.get(id), [id]);
  const [refundOpen, setRefundOpen] = useState(false);
  const [refund, setRefund] = useState({ amount: '', reason: '' });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState('');

  if (loading && !d) return <Page title="Donation"><div className="flex justify-center py-20"><Loader2 className="h-6 w-6 animate-spin text-navy" /></div></Page>;
  if (error) {
    return (
      <Page title="Donation">
        <div className="card p-10 text-center">
          <p className="text-muted">{error.message}</p>
          <Button to="/admin/donations" className="mt-4">Back to donations</Button>
        </div>
      </Page>
    );
  }

  const verified = ['successful', 'partially_refunded'].includes(d.status);
  const remaining = (Number(d.amount) - Number(d.refunded_amount)).toFixed(2);

  const run = async (key, fn) => {
    setBusy(key);
    try {
      const res = await fn();
      if (res?.message) notify(res.message);
      reload();
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setBusy('');
    }
  };

  const submitRefund = async () => {
    setBusy('refund');
    setErrors({});
    try {
      const res = await donationService.refund(d.id, refund);
      notify(res.message);
      setRefundOpen(false);
      reload();
    } catch (err) {
      setErrors(err.errors?.amount || err.errors?.reason ? err.errors : { form: err.message });
    } finally {
      setBusy('');
    }
  };

  return (
    <Page
      title={d.reference}
      subtitle={`Created ${when(d.created_at)}`}
      actions={
        <>
          <Button to="/admin/donations" variant="ghost" icon={ArrowLeft}>Back</Button>
          {verified && <Button variant="secondary" icon={Download} loading={busy === 'pdf'} onClick={() => run('pdf', async () => { await donationService.receipt(d.id); })}>PDF receipt</Button>}
          {verified && <Button variant="secondary" icon={Mail} loading={busy === 'mail'} onClick={() => run('mail', () => donationService.resendReceipt(d.id))}>Email receipt</Button>}
          {verified && can('refunds') && d.gateway !== 'bank_transfer' && <Button variant="danger" icon={RotateCcw} onClick={() => { setRefund({ amount: remaining, reason: '' }); setErrors({}); setRefundOpen(true); }}>Refund</Button>}
        </>
      }
    >
      <div className="card mb-6 flex flex-wrap items-center justify-between gap-4 p-6">
        <div>
          <p className="text-3xl font-bold text-navy">{formatMoney(d.amount, d.currency)}<span className="ml-2 text-base font-medium text-muted">{d.frequency === 'monthly' ? 'monthly' : 'one-time'}</span></p>
          <p className="mt-1 text-sm text-muted">
            {d.amount_base ? `≈ ${formatMoney(d.amount_base, d.base_currency)} at the rate captured when the donation was made` : 'No reporting exchange rate was configured for this currency'}
          </p>
        </div>
        {d.gateway === 'bank_transfer' && d.donor_type === 'organization' && d.release_status === 'pending_admin_approval' && (
          <div className="mb-6 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            This bank credit has been verified. Complete organization approval or the documented manual refund workflow from the Organization Donation Approval page. No transfer is initiated by this application.
          </div>
        )}
        <div className="flex items-center gap-3">
          {d.gateway_mode === 'sandbox' && <span className="rounded-full bg-care-orange/10 px-3 py-1 text-xs font-semibold text-[#B25E00]">Sandbox test</span>}
          <StatusBadge status={d.status} />
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Info
          title="Donor"
          rows={[
            ['Name', `${d.first_name} ${d.last_name}`],
            ['Email', <a href={`mailto:${d.email}`} className="text-royal hover:underline">{d.email}</a>],
            ['Phone', d.phone || '—'],
            ['Country', countryName(d.country)],
            ['Type', d.donor_type === 'organization' ? 'Organization' : 'Individual'],
            d.organization_name && ['Organization', d.organization_name],
            ['Anonymous', d.is_anonymous ? 'Yes' : 'No'],
            d.message && ['Message', d.message],
          ]}
        />
        <Info
          title="Payment"
          rows={[
            ['Supporting', d.campaign_title || d.category_name || 'General Fund'],
            ['Payment route', d.payment_method_type === 'bank_transfer' ? 'Bank transfer' : `${d.gateway === 'stripe' ? 'International card payment' : d.gateway.replace('_', ' ')} (${d.gateway_mode})`],
            ['Session ID', d.gateway_session_id],
            ['Transaction ID', d.gateway_transaction_id],
            d.payment_method_type !== 'bank_transfer' && ['Card', d.card_last4 ? `${d.card_brand || 'Card'} •••• ${d.card_last4}` : '—'],
            ['Paid at', when(d.paid_at)],
            ['Receipt number', d.receipt_number],
            ['Receipt emailed', when(d.receipt_sent_at)],
            Number(d.refunded_amount) > 0 && ['Refunded', `${formatMoney(d.refunded_amount, d.currency)} on ${formatDate(d.refunded_at)}`],
            d.failure_reason && ['Failure reason', <span className="text-care-red">{d.failure_reason}</span>],
            d.recurring && ['Monthly plan', <StatusBadge status={d.recurring.status} />],
          ]}
        />

        <section className="card p-6 lg:col-span-2">
          <h2 className="mb-4 font-sans text-base font-semibold">Transaction history</h2>
          {d.transactions.length ? (
            <ol className="relative space-y-5 border-l-2 border-navy-100 pl-6">
              {d.transactions.map((t) => (
                <li key={t.id} className="relative">
                  <span className="absolute -left-[31px] top-1 h-3 w-3 rounded-full bg-royal ring-4 ring-white" />
                  <p className="text-sm font-semibold capitalize">{t.type} · {t.status.replaceAll('_', ' ')}{t.amount ? ` · ${formatMoney(t.amount, t.currency || d.currency)}` : ''}</p>
                  <p className="text-xs text-muted">{when(t.created_at)}{t.gateway_reference ? ` · ${t.gateway_reference}` : ''}{t.admin_name ? ` · by ${t.admin_name}` : ''}</p>
                </li>
              ))}
            </ol>
          ) : (
            <p className="text-sm text-muted">No gateway activity recorded.</p>
          )}
        </section>

        <section className="card p-6">
          <h2 className="mb-4 font-sans text-base font-semibold">Webhook events</h2>
          {d.webhooks.length ? (
            <ul className="space-y-3 text-sm">
              {d.webhooks.map((w) => (
                <li key={w.id} className="rounded-xl bg-sky p-3">
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-semibold">{w.event_type}</span>
                    <StatusBadge status={!w.signature_valid ? 'rejected' : w.processed ? 'processed' : 'pending'} />
                  </div>
                  <p className="mt-1 break-all text-xs text-muted">{w.event_id} · {when(w.received_at)}</p>
                  {w.error && <p className="mt-1 text-xs text-care-red">{w.error}</p>}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted">No webhooks received.</p>
          )}
        </section>

        <section className="card p-6">
          <h2 className="mb-4 font-sans text-base font-semibold">Emails and donor history</h2>
          {d.emails.map((m) => (
            <div key={m.id} className="mb-3 flex items-start justify-between gap-3 text-sm">
              <div>
                <p className="font-medium">{m.subject}</p>
                <p className="text-xs text-muted">{when(m.created_at)}{m.status === 'logged' ? ' · saved to disk (mail driver: log)' : ''}</p>
              </div>
              <StatusBadge status={m.status} />
            </div>
          ))}
          {!d.emails.length && <p className="text-sm text-muted">No emails sent for this donation.</p>}
          {d.donor_history.length > 0 && (
            <>
              <h3 className="mb-2 mt-5 text-xs font-semibold uppercase tracking-wider text-muted">Other donations by this donor</h3>
              <ul className="space-y-2 text-sm">
                {d.donor_history.map((h) => (
                  <li key={h.id} className="flex items-center justify-between gap-3">
                    <Link to={`/admin/donations/${h.id}`} className="text-royal hover:underline">{h.reference}</Link>
                    <span>{formatMoney(h.amount, h.currency)}</span>
                    <StatusBadge status={h.status} />
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>
      </div>

      <Modal
        open={refundOpen}
        onClose={() => setRefundOpen(false)}
        title="Refund donation"
        maxWidth="max-w-md"
        footer={
          <>
            <Button variant="secondary" onClick={() => setRefundOpen(false)}>Cancel</Button>
            <Button variant="danger" loading={busy === 'refund'} onClick={submitRefund} disabled={!refund.amount || refund.reason.trim().length < 3}>Confirm refund</Button>
          </>
        }
      >
        <p className="mb-4 text-sm text-muted">
          Up to <b className="text-ink">{formatMoney(remaining, d.currency)}</b> can be refunded. {d.gateway_mode === 'sandbox' ? 'This is a sandbox transaction.' : 'The refund is sent to the payment provider and cannot be undone. If the provider requires manual refunds, also process it in the merchant portal.'}
        </p>
        {errors.form && <div className="mb-3 rounded-xl bg-care-red/10 px-3 py-2 text-sm text-care-red">{errors.form}</div>}
        <div className="space-y-3">
          <Field label={`Amount (${d.currency})`} name="amount" error={errors.amount}>
            <input id="amount" type="number" min="0.01" max={remaining} step="0.01" className="input" value={refund.amount} onChange={(e) => setRefund({ ...refund, amount: e.target.value })} />
          </Field>
          <Field label="Reason" name="reason" error={errors.reason}>
            <textarea id="reason" rows={3} className="input" value={refund.reason} onChange={(e) => setRefund({ ...refund, reason: e.target.value })} />
          </Field>
        </div>
      </Modal>
    </Page>
  );
}
