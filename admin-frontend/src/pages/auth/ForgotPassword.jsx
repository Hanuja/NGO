import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Smartphone } from 'lucide-react';
import AuthLayout from '../../layouts/AuthLayout';
import Button from '../../components/common/Button';
import { Field } from '../../components/common/Form';
import { authService } from '../../services/authService';

/** Step 1 of password reset: enter registered mobile number to receive OTP. */
export default function ForgotPassword() {
  const navigate = useNavigate();
  const [mobile, setMobile] = useState('');
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState('');
  const [error, setError] = useState('');
  const [errors, setErrors] = useState({});

  const requestReset = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setErrors({});
    try {
      const res = await authService.requestPasswordResetByMobile(mobile);
      if (res.data?.challenge_token) {
        sessionStorage.setItem('cp_reset_challenge', res.data.challenge_token);
        sessionStorage.setItem('cp_reset_phone', res.data.masked_phone || '');
        navigate('/admin/forgot-password-verify', { replace: true });
      } else {
        // Generic response — no account/phone on file. Show same success UX.
        setDone(res.message);
      }
    } catch (err) {
      setError(err.message);
      setErrors(err.errors || {});
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Forgot password?"
      subtitle="Enter your registered mobile number to receive a password reset verification code."
    >
      {done ? (
        <div className="text-center">
          <CheckCircle2 className="mx-auto h-12 w-12 text-care-green" />
          <p className="mt-4 text-sm text-muted">{done}</p>
        </div>
      ) : (
        <form onSubmit={requestReset} className="space-y-4" noValidate>
          {error && <div className="rounded-xl bg-care-red/10 px-4 py-3 text-sm text-care-red" role="alert">{error}</div>}
          <Field label="Mobile number" name="mobile" error={errors.mobile} required>
            <div className="relative">
              <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-semibold text-muted">+94</span>
              <input
                id="mobile"
                type="tel"
                inputMode="numeric"
                autoComplete="tel"
                required
                value={mobile}
                onChange={(e) => setMobile(e.target.value.replace(/\D/g, '').slice(0, 9))}
                className="input !pl-12"
                placeholder="7X XXX XXXX"
              />
            </div>
          </Field>
          <Button type="submit" loading={loading} icon={Smartphone} className="w-full">
            Send verification code
          </Button>
        </form>
      )}
      <Link to="/admin/login" className="mt-6 flex items-center justify-center gap-2 text-sm font-semibold text-royal hover:underline">
        <ArrowLeft className="h-4 w-4" /> Back to sign in
      </Link>
    </AuthLayout>
  );
}
