import { useState } from 'react';
import { CheckCircle2, Send } from 'lucide-react';
import Button from '../common/Button';
import { Checkbox, Honeypot, Input, Select, Textarea } from '../common/Field';
import { COUNTRIES } from '../../utils/countries';
import { AVAILABILITY, VOLUNTEER_INTERESTS } from '../../constants';
import { volunteerService } from '../../services/volunteerService';

const INITIAL = {
  first_name: '', last_name: '', email: '', phone: '', country: '', city: '', interests: [], skills: '',
  availability: '', experience: '', motivation: '', consent: false, website: '',
};

export default function VolunteerForm() {
  const [form, setForm] = useState(INITIAL);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));
  const toggleInterest = (v) => setForm((f) => ({ ...f, interests: f.interests.includes(v) ? f.interests.filter((x) => x !== v) : [...f.interests, v] }));

  const submit = async (e) => {
    e.preventDefault();
    setErrors({});
    setFormError('');
    setLoading(true);
    try {
      await volunteerService.apply(form);
      setDone(true);
      setForm(INITIAL);
    } catch (err) {
      setErrors(err.errors || {});
      setFormError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (done) {
    return (
      <div className="card p-10 text-center">
        <CheckCircle2 className="mx-auto h-16 w-16 text-care-green" />
        <h3 className="mt-5 text-2xl font-semibold">Thank you for applying!</h3>
        <p className="mx-auto mt-3 max-w-md text-muted">We have emailed you a confirmation. Our volunteer team will review your application and contact you within a few working days.</p>
        <Button variant="secondary" className="mt-6" onClick={() => setDone(false)}>
          Submit another application
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="card relative space-y-8 p-6 sm:p-8">
      <Honeypot value={form.website} onChange={set('website')} />
      {formError && <div className="rounded-2xl bg-care-red/10 px-4 py-3 text-sm text-care-red" role="alert">{formError}</div>}
      <div className="grid gap-5 sm:grid-cols-2">
        <Input label="First name" name="first_name" value={form.first_name} onChange={set('first_name')} error={errors.first_name} required autoComplete="given-name" />
        <Input label="Last name" name="last_name" value={form.last_name} onChange={set('last_name')} error={errors.last_name} required autoComplete="family-name" />
        <Input label="Email" name="email" type="email" value={form.email} onChange={set('email')} error={errors.email} required autoComplete="email" />
        <Input label="Phone" name="phone" type="tel" value={form.phone} onChange={set('phone')} error={errors.phone} autoComplete="tel" />
        <Select label="Country" name="country" value={form.country} onChange={set('country')} error={errors.country}>
          <option value="">Select country</option>
          {COUNTRIES.map((c) => (
            <option key={c.code} value={c.code}>{c.name}</option>
          ))}
        </Select>
        <Input label="City" name="city" value={form.city} onChange={set('city')} error={errors.city} />
      </div>

      <fieldset>
        <legend className="label">Areas of interest</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {VOLUNTEER_INTERESTS.map((i) => {
            const active = form.interests.includes(i.value);
            return (
              <button type="button" key={i.value} onClick={() => toggleInterest(i.value)} aria-pressed={active} className={`rounded-full border px-4 py-2 text-sm font-semibold transition ${active ? 'border-navy bg-navy text-white' : 'border-navy-100 text-navy hover:border-royal'}`}>
                {i.label}
              </button>
            );
          })}
        </div>
      </fieldset>

      <div className="grid gap-5 sm:grid-cols-2">
        <Select label="Availability" name="availability" value={form.availability} onChange={set('availability')} error={errors.availability} required>
          <option value="">Select availability</option>
          {AVAILABILITY.map((a) => (
            <option key={a.value} value={a.value}>{a.label}</option>
          ))}
        </Select>
        <Input label="Key skills" name="skills" value={form.skills} onChange={set('skills')} error={errors.skills} placeholder="e.g. nursing, teaching, design" />
        <Textarea className="sm:col-span-2" label="Relevant experience" name="experience" rows={3} value={form.experience} onChange={set('experience')} error={errors.experience} />
        <Textarea className="sm:col-span-2" label="Why do you want to volunteer with us?" name="motivation" rows={4} value={form.motivation} onChange={set('motivation')} error={errors.motivation} required hint="At least 20 characters." />
      </div>

      <Checkbox name="consent" checked={form.consent} onChange={set('consent')} error={errors.consent}>
        I agree that MY PEOPLE may store my details and contact me about volunteering, in line with the <a href="/privacy-policy" target="_blank" className="font-semibold text-navy underline">privacy policy</a>. <span className="text-care-red">*</span>
      </Checkbox>

      <Button type="submit" size="lg" loading={loading} icon={Send} className="w-full sm:w-auto">
        Submit application
      </Button>
    </form>
  );
}
