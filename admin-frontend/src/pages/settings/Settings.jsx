import { useEffect, useState } from 'react';
import { Loader2, Plus, Save, Trash2 } from 'lucide-react';
import Page from '../../components/common/Page';
import Button from '../../components/common/Button';
import { SchemaFields } from '../../components/common/Form';
import useFetch from '../../hooks/useFetch';
import { settingsService } from '../../services/crudService';
import { useToast } from '../../context/ToastContext';
import { useAuth } from '../../context/AuthContext';
import AdminUsers from './AdminUsers';
import AuditLogs from './AuditLogs';

const ORG_FIELDS = [
  { name: 'name', label: 'Organisation name', required: true },
  { name: 'tagline', label: 'Tagline' },
  { name: 'email', label: 'Public email' },
  { name: 'phone', label: 'Phone' },
  { name: 'address', label: 'Address', full: true },
  { name: 'registration_number', label: 'Registration number', full: true, hint: 'Shown in the website footer and on receipts when filled in.' },
  { name: 'mission', label: 'Mission', type: 'textarea', rows: 3 },
  { name: 'vision', label: 'Vision', type: 'textarea', rows: 3 },
];
const SOCIAL_FIELDS = ['facebook', 'instagram', 'linkedin', 'youtube', 'x'].map((n) => ({ name: n, label: n === 'x' ? 'X (Twitter)' : n[0].toUpperCase() + n.slice(1), type: 'url' }));
const RECEIPT_FIELDS = [
  { name: 'signatory', label: 'Signatory title', full: true },
  { name: 'footer_note', label: 'Footer note', type: 'textarea', rows: 2 },
  { name: 'tax_note', label: 'Tax statement', type: 'textarea', rows: 2, hint: 'Only add wording your tax adviser has approved.' },
];

/** One settings card with its own save button. */
function SettingCard({ title, description, settingKey, value, children, onSaved, prepare = (v) => v }) {
  const notify = useToast();
  const [draft, setDraft] = useState(value);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => setDraft(value), [value]);

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    setErrors({});
    try {
      const res = await settingsService.save({ [settingKey]: prepare(draft) });
      notify(res.message);
      onSaved();
    } catch (err) {
      setErrors(err.errors || {});
      notify(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={save} noValidate className="card p-6">
      <h2 className="font-sans text-lg font-semibold">{title}</h2>
      {description && <p className="mt-1 text-sm text-muted">{description}</p>}
      <div className="mt-5">{children(draft, setDraft, errors)}</div>
      <div className="mt-5 flex justify-end"><Button type="submit" icon={Save} loading={saving}>Save</Button></div>
    </form>
  );
}

const schema = (fields) => (draft, setDraft, errors) => (
  <SchemaFields fields={fields} values={draft} errors={errors} onChange={(n, v) => setDraft((d) => ({ ...d, [n]: v }))} />
);

function General() {
  const settings = useFetch(() => settingsService.all(), []);
  if (settings.loading && !settings.data) return <div className="flex justify-center py-20"><Loader2 className="h-6 w-6 animate-spin text-navy" /></div>;
  if (settings.error) return <div className="card p-8 text-center text-sm text-muted">{settings.error.message}</div>;
  const map = Object.fromEntries(settings.data.map((s) => [s.key, s.value]));
  const reload = settings.reload;

  return (
    <div className="grid gap-6 xl:grid-cols-2">
      <SettingCard title="Organisation profile" settingKey="org_profile" value={map.org_profile} onSaved={reload}>{schema(ORG_FIELDS)}</SettingCard>
      <div className="space-y-6">
        <SettingCard title="Social links" settingKey="social_links" value={map.social_links} onSaved={reload}>{schema(SOCIAL_FIELDS)}</SettingCard>
        <SettingCard title="Receipt wording" settingKey="receipt_settings" value={map.receipt_settings} onSaved={reload}>{schema(RECEIPT_FIELDS)}</SettingCard>
      </div>

      <SettingCard
        title="Donation form"
        description="Preset buttons and limits apply in whichever currency the donor selects."
        settingKey="donation_settings"
        value={{ ...map.donation_settings, preset_amounts: (map.donation_settings?.preset_amounts || []).join(', ') }}
        onSaved={reload}
        prepare={(v) => ({ ...v, preset_amounts: String(v.preset_amounts).split(',').map((x) => Number(x.trim())).filter(Boolean), min_amount: String(v.min_amount), max_amount: String(v.max_amount) })}
      >
        {schema([
          { name: 'preset_amounts', label: 'Preset amounts (comma separated)', full: true },
          { name: 'default_currency', label: 'Default currency' },
          { name: 'min_amount', label: 'Minimum amount', type: 'number' },
          { name: 'max_amount', label: 'Maximum amount', type: 'number' },
        ])}
      </SettingCard>

      <SettingCard title="Exchange rates (reporting only)" description="Value of 1 unit of each currency in the reporting currency. New donations use the current rate; past donations keep the rate captured at the time." settingKey="exchange_rates" value={map.exchange_rates} onSaved={reload}>
        {(draft, setDraft, errors) => (
          <>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {Object.entries(draft.rates || {}).map(([code, rate]) => (
                <label key={code}>
                  <span className="label">{code}</span>
                  <input type="number" step="any" min="0" className="input" value={rate} disabled={code === draft.base} onChange={(e) => setDraft((d) => ({ ...d, rates: { ...d.rates, [code]: e.target.value } }))} />
                </label>
              ))}
            </div>
            {errors.rates && <p className="mt-2 text-sm text-care-red">{errors.rates}</p>}
          </>
        )}
      </SettingCard>

      <SettingCard
        title="Published impact figures"
        description="Optional verified programme outcomes shown next to the live donation figures. Publish only numbers you can evidence."
        settingKey="impact_metrics"
        value={map.impact_metrics || []}
        onSaved={reload}
        prepare={(v) => v.map((m) => ({ ...m, value: Number(m.value) }))}
      >
        {(draft, setDraft) => {
          const edit = (i, k, v) => setDraft((d) => d.map((m, x) => (x === i ? { ...m, [k]: v } : m)));
          return (
            <div className="space-y-3">
              {draft.map((m, i) => (
                <div key={i} className="flex gap-2">
                  <input className="input flex-1" placeholder="Label" aria-label="Label" value={m.label} onChange={(e) => edit(i, 'label', e.target.value)} />
                  <input className="input w-28" type="number" min="0" placeholder="Value" aria-label="Value" value={m.value} onChange={(e) => edit(i, 'value', e.target.value)} />
                  <input className="input w-16" placeholder="+" aria-label="Suffix" value={m.suffix || ''} onChange={(e) => edit(i, 'suffix', e.target.value)} />
                  <Button variant="dangerGhost" size="sm" icon={Trash2} onClick={() => setDraft((d) => d.filter((_, x) => x !== i))} aria-label="Remove figure" />
                </div>
              ))}
              {!draft.length && <p className="text-sm text-muted">No published figures. The website shows only live database figures.</p>}
              {draft.length < 8 && <Button variant="secondary" size="sm" icon={Plus} onClick={() => setDraft((d) => [...d, { label: '', value: '', suffix: '' }])}>Add figure</Button>}
            </div>
          );
        }}
      </SettingCard>
    </div>
  );
}

export default function Settings() {
  const { can } = useAuth();
  const [tab, setTab] = useState('general');
  const tabs = [['general', 'General'], can('users') && ['users', 'Admin users'], can('audit') && ['audit', 'Audit log']].filter(Boolean);
  return (
    <Page title="Settings" subtitle="Organisation details, donation settings, team access and audit history.">
      <div className="mb-5 flex flex-wrap gap-2" role="tablist">
        {tabs.map(([key, label]) => (
          <button key={key} role="tab" aria-selected={tab === key} onClick={() => setTab(key)} className={`rounded-xl px-4 py-2 text-sm font-semibold ${tab === key ? 'bg-navy text-white' : 'text-navy hover:bg-white'}`}>{label}</button>
        ))}
      </div>
      {tab === 'general' && <General />}
      {tab === 'users' && <AdminUsers />}
      {tab === 'audit' && <AuditLogs />}
    </Page>
  );
}
