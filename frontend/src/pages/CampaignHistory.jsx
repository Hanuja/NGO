import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowLeft, Heart, Loader2, Users } from 'lucide-react';
import { API_BASE_URL } from '../services/api';
import { formatMoney, formatDate } from '../utils/format';

export default function CampaignHistory() {
  const { id: campaignRef } = useParams();
  const reduced = useReducedMotion();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/demo-donations?action=public-history&campaign=${encodeURIComponent(campaignRef)}`);
        const json = await res.json();
        if (!res.ok || !json.success) throw new Error(json.message || 'Could not load donation history.');
        setData(json.data);
      } catch (e) { setError(e.message); }
      finally { setLoading(false); }
    })();
  }, [campaignRef]);

  const donations = data?.donations || [];
  const total = donations.reduce((s, d) => s + Number(d.amount || 0), 0);

  return (
    <div className="min-h-screen bg-white px-4 py-10">
      <div className="mx-auto max-w-2xl">
        <Link to={`/campaign/${campaignRef}`} className="mb-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[#1D4ED8] hover:text-[#071629]"><ArrowLeft className="h-4 w-4" /> Back to campaign</Link>
        <motion.div initial={reduced ? false : { opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="rounded-3xl border border-[#E2E8F0] bg-white p-7 shadow-[0_20px_60px_-24px_rgba(7,22,41,0.25)]">
          {loading ? (
            <div className="flex justify-center py-10"><Loader2 className="h-7 w-7 animate-spin text-[#1D4ED8]" /></div>
          ) : error ? (
            <p className="py-6 text-center text-sm text-[#B02A2A]">{error}</p>
          ) : (
            <>
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#071629] text-white"><Heart className="h-5 w-5" /></span>
                <div>
                  <h1 className="font-serif text-2xl font-bold text-[#071629]">Donation History</h1>
                  <p className="text-sm text-[#64748B]">{data.campaign.title} · public donations only</p>
                </div>
              </div>
              <div className="mt-5 grid grid-cols-2 gap-3">
                <div className="rounded-2xl bg-[#EFF6FF] p-4 text-center">
                  <p className="flex items-center justify-center gap-1 text-2xl font-bold text-[#071629]"><Users className="h-4 w-4 text-[#1D4ED8]" /> {donations.length}</p>
                  <p className="text-xs text-[#64748B]">public donations</p>
                </div>
                <div className="rounded-2xl bg-[#EFF6FF] p-4 text-center">
                  <p className="text-2xl font-bold text-[#071629]">{formatMoney(total, donations[0]?.currency || 'USD')}</p>
                  <p className="text-xs text-[#64748B]">shown total</p>
                </div>
              </div>
              {donations.length === 0 ? (
                <p className="mt-6 rounded-2xl bg-[#F8FAFC] p-5 text-center text-sm text-[#64748B]">No public donations yet. Be the first to give — your name stays private unless you choose to share it.</p>
              ) : (
                <ul className="mt-5 divide-y divide-[#E2E8F0]">
                  {donations.map((d, i) => (
                    <motion.li key={i} initial={reduced ? false : { opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.03 }} className="flex items-center justify-between py-3 text-sm">
                      <div className="flex items-center gap-3">
                        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#EFF6FF] text-xs font-bold text-[#1D4ED8]">{(d.name || 'A').charAt(0).toUpperCase()}</span>
                        <div>
                          <p className="font-semibold text-[#071629]">{d.name}</p>
                          <p className="text-[11px] text-[#64748B]">{formatDate(d.at)}</p>
                        </div>
                      </div>
                      <span className="font-bold text-[#071629]">{formatMoney(d.amount, d.currency)}</span>
                    </motion.li>
                  ))}
                </ul>
              )}
              <p className="mt-5 text-center text-[11px] text-[#94A3B8]">Only donors who chose to share their donation appear here. Private donations are never shown.</p>
            </>
          )}
        </motion.div>
      </div>
    </div>
  );
}
