import { useEffect, useState } from 'react';
import { Loader2, Save } from 'lucide-react';
import Page from '../../components/common/Page';
import Button from '../../components/common/Button';
import { Field } from '../../components/common/Form';
import useFetch from '../../hooks/useFetch';
import { organizationService } from '../../services/organizationService';
import { useToast } from '../../context/ToastContext';

const EMPTY = {
  legal_name: '', registered_name: '', registration_number: '', address: '', official_email: '', contact_number: '',
  accepted_methods: [], donation_instructions: '', is_published: false,
};
/**
 * Organization payment & donation details. Values must be the organisation's real,
 * verified details; nothing is pre-filled. Shown publicly only when published.
 */
export default function OrganizationDetails() {
  const notify = useToast();
  const { data, loading, error, reload } = useFetch(() => organizationService.get(), []);
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!data) return;
    const d = data.details || {};
    setForm(Object.fromEntries(Object.keys(EMPTY).map((k) => [k, d[k] ?? EMPTY[k]])));
  }, [data]);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const toggleMethod = (m) => set('accepted_methods', form.accepted_methods.includes(m) ? form.accepted_methods.filter((x) => x !== m) : [...form.accepted_methods, m]);

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    setErrors({});
    try {
      const res = await organizationService.save({ ...form });
      notify(res.message);
      reload();
    } catch (err) {
      setErrors({ ...(err.errors || {}), _form: err.message });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } finally {
      setSaving(false);
    }
  };

  if (loading && !data) {
    return <div className="flex justify-center py-20"><Loader2 className="h-6 w-6 animate-spin text-navy" /></div>;
  }
  if (error) {
    return (
      <div className="card p-10 text-center">
        <p className="text-muted">{error.message}</p>
        <Button className="mt-4" variant="secondary" onClick={reload}>Try again</Button>
      </div>
    );
  }

  const text = (name, label, props = {}) => (
    <Field label={label} name={name} error={errors[name]} hint={props.hint} className={props.full ? 'sm:col-span-2' : ''}>
      {props.rows ? (
        <textarea id={name} rows={props.rows} className={`input ${errors[name] ? 'input-error' : ''}`} value={form[name] || ''} onChange={(e) => set(name, e.target.value)} />
      ) : (
        <input id={name} type={props.type || 'text'} className={`input ${errors[name] ? 'input-error' : ''}`} value={form[name] || ''} onChange={(e) => set(name, e.target.value)} autoComplete="off" />
      )}
    </Field>
  );

  return (
    <Page title="Organization payment details" subtitle="Official details shown to donors on the donation page. Enter only real details supplied and verified by the organisation.">
      <form onSubmit={save} noValidate className="space-y-6">
        {errors._form && <div className="rounded-xl bg-care-red/10 px-4 py-3 text-sm text-care-red" role="alert">{errors._form}</div>}

        <div className="card p-6">
          <h2 className="text-lg font-semibold">Organization</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {text('legal_name', 'Organization legal name')}
            {text('registered_name', 'Registered organization name')}
            {text('registration_number', 'Registration number', { hint: 'As shown on the official registration certificate.' })}
            {text('official_email', 'Official email', { type: 'email' })}
            {text('contact_number', 'Official contact number', { type: 'tel' })}
            {text('address', 'Official address', { rows: 2, full: true })}
          </div>
        </div>

        <div className="card p-6">
          <h2 className="text-lg font-semibold">Accepted payment methods</h2>
          <div className="mt-4 flex flex-wrap gap-2">
            {(data?.method_options || []).map((m) => (
              <label key={m} className={`flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold ring-1 ${form.accepted_methods.includes(m) ? 'bg-navy text-white ring-navy' : 'bg-white text-navy ring-navy-200'}`}>
                <input type="checkbox" className="sr-only" checked={form.accepted_methods.includes(m)} onChange={() => toggleMethod(m)} />
                {m}
              </label>
            ))}
          </div>
          {errors.accepted_methods && <p className="mt-2 text-sm text-care-red">{errors.accepted_methods}</p>}
          <div className="mt-5 grid">
            {text('donation_instructions', 'Official donation instructions', { rows: 5, full: true, hint: 'Plain text, e.g. how to reference a bank transfer and where to send the slip.' })}
          </div>
        </div>

        <div className="card flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
          <label className="flex items-start gap-3 text-sm">
            <input type="checkbox" className="mt-0.5 h-4 w-4 accent-navy" checked={form.is_published} onChange={(e) => set('is_published', e.target.checked)} />
            <span>
              <b className="block">Publish on the donation page</b>
              <span className="text-muted">I confirm these details were supplied and verified by the organisation.</span>
            </span>
          </label>
          <Button type="submit" icon={Save} loading={saving}>Save details</Button>
        </div>
      </form>
    </Page>
  );
}
