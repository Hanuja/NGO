import { useState } from 'react';
import { Bar, BarChart, CartesianGrid, Cell, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { BarChart3, Table2 } from 'lucide-react';
import { formatMoney, formatNumber } from '../../utils/format';
import { countryName } from '../../utils/countries';

const SERIES = '#1E5AA8';
const GRID = '#E3EDFC';
const AXIS = { fontSize: 12, fill: '#5A6C7D' };

/** Reserved status colours; every bar also carries a text label, so colour is never the only cue. */
const STATUS_COLORS = {
  successful: '#2E7D32', pending: '#FF8F00', processing: '#1E5AA8', failed: '#E53935',
  cancelled: '#7B8794', refunded: '#6D28D9', partially_refunded: '#8B5CF6',
};
const pretty = (s) => s.replaceAll('_', ' ').replace(/^\w/, (c) => c.toUpperCase());
const short = (s, n = 22) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

export function ChartCard({ title, subtitle, table, empty, children, className = '' }) {
  const [asTable, setAsTable] = useState(false);
  return (
    <section className={`card flex flex-col p-5 ${className}`}>
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h2 className="font-sans text-base font-semibold">{title}</h2>
          {subtitle && <p className="text-xs text-muted">{subtitle}</p>}
        </div>
        {!empty && table && (
          <button onClick={() => setAsTable(!asTable)} className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-navy hover:bg-sky" aria-pressed={asTable}>
            {asTable ? <BarChart3 className="h-3.5 w-3.5" /> : <Table2 className="h-3.5 w-3.5" />}
            {asTable ? 'Chart' : 'Table'}
          </button>
        )}
      </div>
      {empty ? (
        <div className="flex h-64 items-center justify-center rounded-xl border-2 border-dashed border-navy-100 px-6 text-center text-sm text-muted">{empty}</div>
      ) : asTable ? (
        <div className="max-h-72 overflow-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-navy-100 text-left text-xs uppercase tracking-wider text-muted">
                {table.headers.map((h, i) => (
                  <th key={h} className={`py-2 ${i ? 'text-right' : ''}`}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {table.rows.map((r, i) => (
                <tr key={i} className="border-b border-navy-50">
                  {r.map((cell, k) => (
                    <td key={k} className={`py-2 ${k ? 'text-right tabular-nums' : ''}`}>{cell}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        children
      )}
    </section>
  );
}

function TooltipBox({ active, payload, render }) {
  if (!active || !payload?.length) return null;
  const [title, ...lines] = render(payload[0].payload);
  return (
    <div className="rounded-xl bg-white px-3.5 py-2.5 text-xs shadow-card ring-1 ring-navy-100">
      <p className="font-semibold text-ink">{title}</p>
      {lines.map((l) => (
        <p key={l} className="mt-0.5 text-muted">{l}</p>
      ))}
    </div>
  );
}

export function MonthlyChart({ data, currency, className }) {
  const rows = data.map((d) => ({ ...d, value: Number(d.total), short: d.label.split(' ')[0] }));
  const hasData = rows.some((r) => r.value > 0);
  return (
    <ChartCard
      className={className}
      title="Monthly donations"
      subtitle={`Verified net donations, last 12 months (${currency})`}
      empty={!hasData && 'No verified donations yet. This chart fills in as payments are confirmed.'}
      table={{ headers: ['Month', 'Net total', 'Donations'], rows: rows.map((r) => [r.label, formatMoney(r.value, currency), r.count]) }}
    >
      <ResponsiveContainer width="100%" height={280}>
        <BarChart data={rows} margin={{ top: 8, right: 4, left: 0, bottom: 0 }} barCategoryGap="28%">
          <CartesianGrid stroke={GRID} vertical={false} />
          <XAxis dataKey="short" tick={AXIS} tickLine={false} axisLine={{ stroke: '#C3D6F5' }} />
          <YAxis tick={AXIS} tickLine={false} axisLine={false} width={56} tickFormatter={(v) => formatMoney(v, currency, { compact: true })} />
          <Tooltip cursor={{ fill: 'rgba(30,90,168,0.07)' }} content={<TooltipBox render={(d) => [d.label, `${formatMoney(d.value, currency)} net`, `${d.count} donations · ${d.donors} donors`]} />} />
          <Bar dataKey="value" fill={SERIES} radius={[4, 4, 0, 0]} maxBarSize={36} />
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}

function HorizontalBars({ rows, nameKey, render, format, colorFor }) {
  return (
    <ResponsiveContainer width="100%" height={Math.max(180, rows.length * 38 + 16)}>
      <BarChart data={rows} layout="vertical" margin={{ top: 0, right: 64, left: 0, bottom: 0 }}>
        <XAxis type="number" hide domain={[0, 'dataMax']} />
        <YAxis type="category" dataKey={nameKey} tick={AXIS} tickLine={false} axisLine={{ stroke: '#C3D6F5' }} width={140} tickFormatter={(v) => short(v)} interval={0} />
        <Tooltip cursor={{ fill: 'rgba(30,90,168,0.07)' }} content={<TooltipBox render={render} />} />
        <Bar dataKey="value" fill={SERIES} radius={[0, 4, 4, 0]} barSize={18} minPointSize={2}>
          {colorFor && rows.map((r) => <Cell key={r[nameKey]} fill={colorFor(r)} />)}
          <LabelList dataKey="value" position="right" formatter={format} style={{ fontSize: 12, fill: '#0A2540', fontWeight: 600 }} />
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

export function CampaignChart({ data, currency, className }) {
  const rows = data.map((c) => ({ ...c, name: c.title, value: Number(c.raised), goal: Number(c.goal_amount) }));
  return (
    <ChartCard
      className={className}
      title="Campaign performance"
      subtitle={`Verified amount raised per campaign (${currency})`}
      empty={!rows.length && 'No campaigns yet.'}
      table={{ headers: ['Campaign', 'Raised', 'Goal', 'Progress'], rows: rows.map((r) => [r.name, formatMoney(r.value, currency), r.goal > 0 ? formatMoney(r.goal, currency) : '—', r.progress == null ? '—' : `${r.progress}%`]) }}
    >
      <HorizontalBars
        rows={rows}
        nameKey="name"
        format={(v) => formatMoney(v, currency, { compact: true })}
        render={(d) => [d.name, `${formatMoney(d.value, currency)} raised`, d.goal > 0 ? `${d.progress}% of ${formatMoney(d.goal, currency)}` : 'No fixed goal', `${d.donation_count} donations`]}
      />
    </ChartCard>
  );
}

export function CountryChart({ data, currency, className }) {
  const rows = data.map((c) => ({ ...c, name: countryName(c.country), value: Number(c.total) }));
  return (
    <ChartCard
      className={className}
      title="Donations by country"
      subtitle={`Top donor countries, verified net (${currency})`}
      empty={!rows.length && 'Country data appears after the first verified donation.'}
      table={{ headers: ['Country', 'Net total', 'Donations'], rows: rows.map((r) => [r.name, formatMoney(r.value, currency), r.count]) }}
    >
      <HorizontalBars rows={rows} nameKey="name" format={(v) => formatMoney(v, currency, { compact: true })} render={(d) => [d.name, formatMoney(d.value, currency), `${d.count} donations`]} />
    </ChartCard>
  );
}

export function StatusChart({ data, currency, className }) {
  const total = data.reduce((s, r) => s + Number(r.count), 0);
  const rows = data.map((s) => ({ ...s, name: pretty(s.status), value: Number(s.count) }));
  return (
    <ChartCard
      className={className}
      title="Payment status"
      subtitle="All donation attempts by current status"
      empty={!total && 'No payment attempts yet.'}
      table={{ headers: ['Status', 'Count', `Amount (${currency})`], rows: rows.map((r) => [r.name, r.value, formatMoney(r.amount, currency)]) }}
    >
      <HorizontalBars rows={rows} nameKey="name" format={formatNumber} colorFor={(r) => STATUS_COLORS[r.status] || SERIES} render={(d) => [d.name, `${d.value} payments (${Math.round((d.value / total) * 100)}%)`, formatMoney(d.amount, currency)]} />
    </ChartCard>
  );
}
