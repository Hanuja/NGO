import { useState } from 'react';
import { CheckCircle2, Send } from 'lucide-react';
import Button from '../common/Button';
import { Honeypot, Input, Select, Textarea } from '../common/Field';
import { contactService } from '../../services/contactService';

const INITIAL = { name: '', email: '', phone: '', subject: '', message: '', website: '' };
const SUBJECTS = ['General enquiry', 'Donations & receipts', 'Partnership', 'Volunteering', 'Media', 'Other'];

export default function ContactForm() {
  const [form, setForm] = useState(INITIAL);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setErrors({});
    setFormError('');
    setLoading(true);
    try {
      await contactService.send(form);
      setSent(true);
      setForm(INITIAL);
    } catch (err) {
      setErrors(err.errors || {});
      setFormError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (sent) {
    return (
      <div className="card p-10 text-center">
        <CheckCircle2 className="mx-auto h-16 w-16 text-care-green" />
        <h3 className="mt-5 text-2xl font-semibold">Message sent</h3>
        <p className="mx-auto mt-3 max-w-md text-muted">Thank you for reaching out. We have emailed you a confirmation and will reply as soon as possible.</p>
        <Button variant="secondary" className="mt-6" onClick={() => setSent(false)}>
          Send another message
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="card relative grid gap-5 p-6 sm:grid-cols-2 sm:p-8">
      <Honeypot value={form.website} onChange={set('website')} />
      {formError && <div className="rounded-2xl bg-care-red/10 px-4 py-3 text-sm text-care-red sm:col-span-2" role="alert">{formError}</div>}
      <Input label="Full name" name="name" value={form.name} onChange={set('name')} error={errors.name} required autoComplete="name" />
      <Input label="Email" name="email" type="email" value={form.email} onChange={set('email')} error={errors.email} required autoComplete="email" />
      <Input label="Phone" name="phone" type="tel" value={form.phone} onChange={set('phone')} error={errors.phone} autoComplete="tel" />
      <Select label="Subject" name="subject" value={form.subject} onChange={set('subject')} error={errors.subject} required>
        <option value="">Choose a subject</option>
        {SUBJECTS.map((s) => (
          <option key={s}>{s}</option>
        ))}
      </Select>
      <Textarea className="sm:col-span-2" label="Message" name="message" rows={6} value={form.message} onChange={set('message')} error={errors.message} required />
      <div className="sm:col-span-2">
        <Button type="submit" size="lg" loading={loading} icon={Send}>
          Send message
        </Button>
      </div>
    </form>
  );
}
