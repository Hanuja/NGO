import { useState } from 'react';
import { Rocket, Save } from 'lucide-react';
import { SchemaFields } from '../common/Form';
import Button from '../common/Button';
import useFetch from '../../hooks/useFetch';
import { categoryService } from '../../services/crudService';

export const EMPTY_CAMPAIGN = {
  title: '', slug: '', category_id: '', summary: '', description: '', image_url: '', goal_amount: '', currency: 'LKR',
  location: '', start_date: '', end_date: '', status: 'draft', is_featured: false,
};

export const CAMPAIGN_STATUSES = [
  { value: 'draft', label: 'Draft (hidden)' },
  { value: 'active', label: 'Active (published)' },
  { value: 'paused', label: 'Paused (visible, no donations)' },
  { value: 'completed', label: 'Completed' },
  { value: 'archived', label: 'Archived (hidden)' },
];

const slugify = (text) =>
  String(text || '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 200);

/**
 * Create / edit a campaign. "Save as draft" and "Publish campaign" set the status;
 * when editing, "Save changes" keeps the status chosen in the sidebar.
 */
export default function CampaignForm({ initial = EMPTY_CAMPAIGN, onSubmit, isEdit = false, hasDonations = false }) {
  const [values, setValues] = useState(() => {
    const v = {};
    Object.keys(EMPTY_CAMPAIGN).forEach((k) => {
      v[k] = initial[k] ?? EMPTY_CAMPAIGN[k];
    });
    return v;
  });
  const [slugTouched, setSlugTouched] = useState(Boolean(initial.slug));
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(null);
  const categories = useFetch(() => categoryService.list({ per_page: 50 }), []);

  const change = (name, value) => {
    if (name === 'slug') setSlugTouched(true);
    setValues((v) => ({ ...v, [name]: value, ...(name === 'title' && !slugTouched ? { slug: slugify(value) } : {}) }));
  };

  const validate = (status) => {
    const e = {};
    if (!values.title.trim()) e.title = 'Campaign title is required.';
    if (values.slug && !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(values.slug)) e.slug = 'Use lowercase letters, numbers and hyphens only.';
    if (values.summary.length > 500) e.summary = 'Keep the short description under 500 characters.';
    if (values.goal_amount !== '' && !/^\d{1,12}(\.\d{1,2})?$/.test(String(values.goal_amount))) e.goal_amount = 'Enter an amount with up to 2 decimals.';
    if (status === 'active' && !(Number(values.goal_amount) > 0)) e.goal_amount = 'Set a target amount before publishing.';
    if (status === 'active' && !values.summary.trim()) e.summary = 'Add a short description before publishing.';
    if (values.start_date && values.end_date && values.end_date < values.start_date) e.end_date = 'End date must be on or after the start date.';
    return e;
  };

  const submit = async (status, mode) => {
    const clientErrors = validate(status);
    setErrors(clientErrors);
    setFormError('');
    if (Object.keys(clientErrors).length) {
      setFormError('Please correct the highlighted fields.');
      return;
    }
    setSaving(mode);
    const payload = {
      ...values,
      status,
      goal_amount: values.goal_amount === '' ? '0' : String(values.goal_amount),
      category_id: values.category_id || null,
      slug: values.slug || null,
      start_date: values.start_date || null,
      end_date: values.end_date || null,
    };
    if (isEdit && hasDonations) delete payload.currency;
    try {
      await onSubmit(payload);
    } catch (err) {
      setErrors(err.errors || {});
      setFormError(err.message);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } finally {
      setSaving(null);
    }
  };

  const main = [
    { name: 'title', label: 'Campaign title', required: true, full: true },
    { name: 'slug', label: 'Campaign slug', full: true, hint: slugTouched ? 'Used in the campaign link.' : 'Generated automatically from the title. You can edit it.' },
    { name: 'summary', label: 'Short description', type: 'textarea', rows: 3, hint: `Shown on donation campaign cards. ${values.summary.length}/500 characters.` },
    { name: 'description', label: 'Full description', type: 'textarea', rows: 9, hint: 'Plain text. Leave a blank line between paragraphs.' },
    { name: 'image_url', label: 'Featured image', type: 'image', uploadType: 'campaigns' },
  ];
  const side = [
    { name: 'category_id', label: 'Campaign category', type: 'select', placeholder: 'Choose a category', full: true, options: (categories.data || []).map((c) => ({ value: c.id, label: c.name })) },
    { name: 'goal_amount', label: `Target amount (${values.currency})`, type: 'number', min: 0, step: '0.01', required: true, full: true, hint: 'Progress is calculated from verified donations only.' },
    {
      name: 'currency', label: 'Currency', type: 'select', full: true,
      options: [{ value: 'LKR', label: 'LKR — Sri Lankan Rupee' }, { value: 'USD', label: 'USD — US Dollar' }],
      hint: hasDonations ? 'Locked: this campaign already has donations.' : 'Donations are accepted in this currency.',
    },
    { name: 'location', label: 'Location / region', full: true },
    { name: 'start_date', label: 'Start date', type: 'date' },
    { name: 'end_date', label: 'End date', type: 'date' },
    { name: 'status', label: 'Status', type: 'select', required: true, full: true, options: CAMPAIGN_STATUSES },
    { name: 'is_featured', label: 'Featured campaign', type: 'checkbox', full: true },
  ];
  const sideFields = hasDonations ? side.map((f) => (f.name === 'currency' ? { ...f, type: 'text', disabled: true } : f)) : side;

  return (
    <form onSubmit={(e) => { e.preventDefault(); submit(isEdit ? values.status : 'active', isEdit ? 'save' : 'publish'); }} noValidate>
      {formError && <div className="mb-5 rounded-xl bg-care-red/10 px-4 py-3 text-sm text-care-red" role="alert">{formError}</div>}
      <div className="grid gap-6 xl:grid-cols-3">
        <div className="card p-6 xl:col-span-2">
          <SchemaFields fields={main} values={values} errors={errors} onChange={change} />
        </div>
        <div className="card self-start p-6">
          <SchemaFields fields={sideFields} values={values} errors={errors} onChange={change} />
        </div>
      </div>
      <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Button to="/admin/campaigns" variant="secondary">Cancel</Button>
        <Button variant="secondary" icon={Save} loading={saving === 'draft'} disabled={!!saving} onClick={() => submit('draft', 'draft')}>Save as draft</Button>
        {isEdit && (
          <Button type="submit" variant="secondary" icon={Save} loading={saving === 'save'} disabled={!!saving}>Save changes</Button>
        )}
        <Button icon={Rocket} loading={saving === 'publish'} disabled={!!saving} onClick={() => submit('active', 'publish')}>Publish campaign</Button>
      </div>
    </form>
  );
}
