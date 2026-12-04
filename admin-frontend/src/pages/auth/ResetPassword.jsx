import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Eye, EyeOff, KeyRound } from 'lucide-react';
import AuthLayout from '../../layouts/AuthLayout';
import Button from '../../components/common/Button';
import { Field } from '../../components/common/Form';
import { authService } from '../../services/authService';

function strength(pw) {
  let score = 0;
  if (pw.length >= 12) score++;
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) score++;
  if (/\d/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;
  return ['Weak', 'Fair', 'Good', 'Strong'][Math.min(score, 3)];
}
const STRENGTH_COLOR = { Weak: 'bg-care-red', Fair: 'bg-care-orange', Good: 'bg-care-gold', Strong: 'bg-care-green' };

/** Step 4: set a new password using the single-use reset token from OTP verification. */
export default function ResetPassword() {
  const navigate = useNavigate();
  const [resetToken] = useState(() => sessionStorage.getItem('cp_reset_token') || '');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState('');
  const [error, setError] = useState('');
  const [errors, setErrors] = useState({});

  if (!resetToken && !done) {
    return (
      <AuthLayout title="Session expired" subtitle="Please verify the code again to reset your password.">
        <Link to="/admin/forgot-password" className="text-sm font-semibold text-royal hover:underline">Start over</Link>
      </AuthLayout>
    );
  }

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setErrors({});
    try {
      const res = await authService.resetPasswordOtp({
        reset_token: resetToken,
        password,
        password_confirmation: confirm,
      });
      sessionStorage.removeItem('cp_reset_token');
      sessionStorage.removeItem('cp_reset_phone');
      setDone(res.message);
    } catch (err) {
      setError(err.message);
      setErrors(err.errors || {});
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout title="Choose a new password" subtitle="Use at least 12 characters with upper-case, lower-case, a number and a symbol.">
      {done ? (
        <div className="text-center">
          <CheckCircle2 className="mx-auto h-12 w-12 text-care-green" />
          <p className="mt-4 text-sm text-muted">{done}</p>
          <Button to="/admin/login" icon={ArrowLeft} className="mt-6">Back to sign in</Button>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4" noValidate>
          {error && <div className="rounded-xl bg-care-red/10 px-4 py-3 text-sm text-care-red" role="alert">{error}</div>}
          <Field label="New password" name="password" error={errors.password} required>
            <div className="relative">
              <input
                id="password"
                type={show ? 'text' : 'password'}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="input pr-11"
              />
              <button type="button" onClick={() => setShow((s) => !s)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-ink" aria-label={show ? 'Hide password' : 'Show password'}>
                {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </Field>
          {password && (
            <div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-navy-100">
                <div className={`h-full rounded-full transition-all ${STRENGTH_COLOR[strength(password)]}`} style={{ width: `${(strength(password) === 'Weak' ? 25 : strength(password) === 'Fair' ? 50 : strength(password) === 'Good' ? 75 : 100)}%` }} />
              </div>
              <p className="mt-1 text-xs text-muted">Strength: {strength(password)}</p>
            </div>
          )}
          <Field label="Confirm password" name="password_confirmation" error={errors.password_confirmation} required>
            <input id="password_confirmation" type={show ? 'text' : 'password'} autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} className="input" />
          </Field>
          <Button type="submit" loading={loading} icon={KeyRound} className="w-full">
            Reset password
          </Button>
        </form>
      )}
      {!done && (
        <Link to="/admin/login" className="mt-6 flex items-center justify-center gap-2 text-sm font-semibold text-royal hover:underline">
          <ArrowLeft className="h-4 w-4" /> Back to sign in
        </Link>
      )}
    </AuthLayout>
  );
}
