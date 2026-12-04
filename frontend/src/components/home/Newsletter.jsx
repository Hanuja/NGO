import { useState } from 'react';
import { Mail, Send } from 'lucide-react';
import Button from '../common/Button';
import { Honeypot } from '../common/Field';
import { contactService } from '../../services/contactService';
import { useToast } from '../../context/ToastContext';

export default function Newsletter() {
  const [email, setEmail] = useState('');
  const [website, setWebsite] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const notify = useToast();

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await contactService.subscribe({ email, website });
      notify(res.message);
      setEmail('');
    } catch (err) {
      setError(err.errors?.email || err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="section pt-0">
      <div className="container-page">
        <div className="card relative grid items-center gap-8 overflow-hidden p-8 sm:p-12 lg:grid-cols-2">
          <div className="absolute -left-10 -top-10 h-40 w-40 rounded-full bg-care-gold/15 blur-2xl" />
          <div className="relative">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-sky text-navy">
              <Mail className="h-6 w-6" />
            </span>
            <h2 className="mt-5 text-3xl font-semibold">Stay close to the work</h2>
            <p className="mt-3 text-muted">Field updates, impact reports and urgent appeals — a few times a month, never spam. Unsubscribe any time.</p>
          </div>
          <form onSubmit={submit} className="relative" noValidate>
            <Honeypot value={website} onChange={(e) => setWebsite(e.target.value)} />
            <label htmlFor="newsletter-email" className="sr-only">
              Email address
            </label>
            <div className="flex flex-col gap-3 sm:flex-row">
              <input id="newsletter-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Your email address" className={`input flex-1 ${error ? 'input-error' : ''}`} />
              <Button type="submit" loading={loading} icon={Send}>
                Subscribe
              </Button>
            </div>
            {error && <p className="mt-2 text-sm text-care-red">{error}</p>}
            <p className="mt-3 text-xs text-muted">By subscribing you agree to our privacy policy.</p>
          </form>
        </div>
      </div>
    </section>
  );
}
