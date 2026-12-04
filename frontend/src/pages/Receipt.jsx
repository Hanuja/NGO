import { useEffect, useRef, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import { ArrowLeft, Check, Download, FileText, Home, Loader2, Printer, Share2 } from 'lucide-react';
import { API_BASE_URL } from '../services/api';
import { formatMoney } from '../utils/format';

function Row({ label, value, mono }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-1.5">
      <span className="text-[11px] uppercase tracking-wide text-[#64748B]">{label}</span>
      <span className={`text-right text-[13px] font-bold text-[#071629] ${mono ? 'font-mono text-[11px]' : ''}`}>{value || '—'}</span>
    </div>
  );
}

export default function Receipt() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const reduced = useReducedMotion();
  const id = params.get('id') || '';
  const receiptRef = useRef(null);
  const [receipt, setReceipt] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [thermal] = useState(false);
  const [busy, setBusy] = useState('');
  const [toast, setToast] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/demo-donations?action=receipt&id=${encodeURIComponent(id)}`);
        const json = await res.json();
        if (!res.ok || !json.success) throw new Error(json.message || 'Receipt not found.');
        setReceipt(json.data);
      } catch (e) { setError(e.message); }
      finally { setLoading(false); }
    })();
  }, [id]);

  const notify = (msg) => { setToast(msg); setTimeout(() => setToast(''), 3000); };

  const capture = async (scale = 2) => {
    const canvas = await html2canvas(receiptRef.current, { scale, backgroundColor: '#ffffff', useCORS: true });
    return canvas;
  };

  const downloadPdf = async () => {
    setBusy('pdf');
    try {
      const canvas = await capture(2);
      const img = canvas.toDataURL('image/jpeg', 0.95);
      const pdf = new jsPDF({ unit: 'mm', format: 'a4' });
      const w = pdf.internal.pageSize.getWidth();
      const h = (canvas.height * w) / canvas.width;
      pdf.addImage(img, 'JPEG', 0, 0, w, h);
      pdf.save(`NGO_Donation_Receipt_${receipt.receipt_id}.pdf`);
      notify('PDF downloaded');
    } catch { notify('PDF generation failed'); }
    finally { setBusy(''); }
  };

  const downloadPng = async () => {
    setBusy('png');
    try {
      const canvas = await capture(3);
      const a = document.createElement('a');
      a.href = canvas.toDataURL('image/png');
      a.download = `NGO_Donation_Receipt_${receipt.receipt_id}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      notify('PNG downloaded');
    } catch { notify('PNG generation failed'); }
    finally { setBusy(''); }
  };

  const printReceipt = () => window.print();

  const shareReceipt = async () => {
    const text = `Donation Receipt ${receipt.receipt_id} — ${formatMoney(receipt.amount, receipt.currency)} (${receipt.status})`;
    if (navigator.share) {
      try { await navigator.share({ title: 'Donation Receipt', text }); notify('Shared'); return; } catch { /* cancelled */ }
    }
    try {
      const canvas = await capture(2);
      const a = document.createElement('a');
      a.href = canvas.toDataURL('image/png');
      a.download = `NGO_Donation_Receipt_${receipt.receipt_id}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      notify('Receipt image downloaded for sharing');
    } catch { notify('Share failed'); }
  };

  if (loading) {
    return <div className="flex min-h-screen items-center justify-center bg-white"><Loader2 className="h-8 w-8 animate-spin text-[#1D4ED8]" /></div>;
  }
  if (error || !receipt) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-white px-4">
        <div className="w-full max-w-md rounded-3xl border border-[#E2E8F0] bg-white p-8 text-center shadow-soft">
          <p className="text-[#B02A2A]">{error || 'Receipt not found.'}</p>
          <button type="button" onClick={() => navigate(-1)} className="mt-4 rounded-xl bg-[#071629] px-5 py-2.5 text-sm font-semibold text-white">Go Back</button>
        </div>
      </div>
    );
  }

  const org = receipt.org || {};

  return (
    <div className="min-h-screen bg-white px-4 py-8 print:bg-white">
      {toast && <div className="fixed left-1/2 top-4 z-50 -translate-x-1/2 rounded-xl bg-[#071629] px-4 py-2.5 text-sm font-semibold text-white shadow-lg">{toast}</div>}
      <div className="mx-auto flex max-w-6xl flex-col items-center gap-6">
        {/* Receipt preview */}
        <motion.div initial={reduced ? false : { opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="print:hidden">
          <button type="button" onClick={() => navigate(-1)} className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-[#1D4ED8] hover:text-[#071629]"><ArrowLeft className="h-4 w-4" /> Back</button>
        </motion.div>

        <div ref={receiptRef} className="w-full max-w-xl rounded-2xl border border-[#DCE4EE] bg-white p-8 font-mono text-center shadow-[0_20px_60px_-24px_rgba(7,22,41,0.25)]">
          {/* Header */}
          <div className={`border-b-2 ${thermal ? 'border-dashed border-[#999]' : 'border-[#071629]'} pb-3 text-center`}>
            <div className="flex flex-col items-center gap-2">
              <img src="/logo.png" alt="Logo" className="h-14 w-14 object-contain" />
              <div>
                <p className={`font-bold text-[#071629] ${thermal ? 'text-sm' : 'font-serif text-xl'}`}>{org.name || 'OUR PEOPLE'}</p>
                {org.reg && <p className="text-[10px] text-[#64748B]">Reg: {org.reg}</p>}
              </div>
            </div>
            <div className={`mt-2 space-y-0.5 text-[10px] text-[#64748B] ${thermal ? 'font-mono' : ''}`}>
              {org.address && <p>{org.address}</p>}
              {org.phone && <p>Tel: {org.phone}</p>}
              {org.email && <p>Email: {org.email}</p>}
            </div>
          </div>

          <div className="my-3 text-center">
            <p className={`font-bold uppercase tracking-widest text-[#071629] ${thermal ? 'text-xs' : 'text-sm'}`}>Donation Receipt</p>
            <p className="font-mono text-[11px] text-[#64748B]">{receipt.receipt_id}</p>
            <span className="mt-1 inline-block rounded-full bg-[#ECFDF5] px-2.5 py-0.5 text-[10px] font-bold text-[#16A34A]">{receipt.status}</span>
            {receipt.demo && <span className="ml-1 inline-block rounded-full bg-[#EFF6FF] px-2.5 py-0.5 text-[10px] font-bold text-[#1D4ED8]">DEMO</span>}
          </div>

          {/* Donor */}
          <div className={thermal ? '' : 'rounded-xl bg-[#F8FAFC] p-4 text-[#071629]'}>
            <p className="mb-1 text-[10px] font-bold uppercase tracking-widest text-[#102A43]">Donor</p>
            <Row label="Name" value={receipt.donor?.name} />
            <Row label="Email" value={receipt.donor?.email} />
            <Row label="Phone" value={receipt.donor?.phone} />
            <Row label="Country" value={receipt.donor?.country} />
          </div>

          {/* Donation */}
          <div className={`mt-4 ${thermal ? '' : 'rounded-xl border border-[#E2E8F0] p-4'}`}>
            <p className="mb-1 text-[10px] font-bold uppercase tracking-widest text-[#102A43]">Donation</p>
            <Row label="Type" value={receipt.donation_type} />
            <Row label="Campaign" value={receipt.campaign} />
            <Row label="Donation ID" value={receipt.donation_id} mono />
            <Row label="Transaction ID" value={receipt.transaction_id} mono />
            <Row label="Date" value={new Date(receipt.verified_at).toLocaleString()} />
          </div>

          {/* Payment */}
          <div className={`mt-4 ${thermal ? '' : 'rounded-xl border border-[#E2E8F0] p-4'}`}>
            <p className="mb-1 text-[10px] font-bold uppercase tracking-widest text-[#102A43]">Payment</p>
            <Row label="Method" value={receipt.payment_method} />
            <Row label="Card" value={receipt.card_masked} mono />
          </div>

          {/* Total */}
          <div className={`mt-4 flex items-baseline justify-between border-t-2 ${thermal ? 'border-dashed border-[#999] pt-2' : 'border-[#071629] pt-3'}`}>
            <span className="text-xs font-bold uppercase tracking-widest text-[#102A43]">Total Donated</span>
            <span className="font-serif text-2xl font-bold text-[#071629]">{formatMoney(receipt.amount, receipt.currency)}</span>
          </div>

          <div className="mt-4 border-t border-dashed border-[#DCE4EE] pt-3 text-center text-[10px] text-[#64748B]">
            <p>Thank you for supporting our mission.</p>
            {receipt.demo && <p className="mt-1 font-semibold text-[#1D4ED8]">DEMO RECEIPT — no real payment was processed.</p>}
            <p className="mt-1">Generated {new Date().toLocaleString()}</p>
          </div>
        </div>

        {/* Actions */}
        <motion.div initial={reduced ? false : { opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }} className="grid w-full max-w-xl grid-cols-1 gap-3 sm:grid-cols-2 print:hidden">
          <button type="button" onClick={downloadPdf} disabled={!!busy} className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#071629] px-4 py-3.5 text-sm font-semibold text-white shadow-lg transition hover:bg-[#102A43] disabled:opacity-60">{busy === 'pdf' ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileText className="h-4 w-4" />} Download PDF</button>
          <button type="button" onClick={downloadPng} disabled={!!busy} className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#071629] bg-white px-4 py-3.5 text-sm font-semibold text-[#071629] transition hover:bg-[#EFF6FF] disabled:opacity-60">{busy === 'png' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />} Download</button>
          <button type="button" onClick={printReceipt} className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#DCE4EE] bg-white px-4 py-3.5 text-sm font-semibold text-[#071629] transition hover:bg-[#F8FAFC]"><Printer className="h-4 w-4" /> Print Receipt</button>
          <button type="button" onClick={shareReceipt} className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#DCE4EE] bg-white px-4 py-3.5 text-sm font-semibold text-[#071629] transition hover:bg-[#F8FAFC]"><Share2 className="h-4 w-4" /> Share Receipt</button>
          <div className="rounded-xl bg-[#EFF6FF] p-3 text-center text-xs text-[#102A43]"><Check className="mr-1 inline h-3.5 w-3.5 text-[#16A34A]" />{receipt.status} · {receipt.receipt_id}</div>
          <button type="button" onClick={() => navigate('/')} className="flex w-full items-center justify-center gap-2 rounded-xl bg-white px-4 py-3 text-sm font-semibold text-[#64748B] transition hover:text-[#071629]"><Home className="h-4 w-4" /> Return to Home</button>
        </motion.div>
      </div>
      <style>{`@media print { .print\\:hidden { display: none !important; } body { background: #fff; } }`}</style>
    </div>
  );
}
