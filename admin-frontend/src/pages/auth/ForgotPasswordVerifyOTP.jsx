import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import AuthLayout from '../../layouts/AuthLayout';
import Button from '../../components/common/Button';
import OTPInput from '../../components/common/OTPInput';
import { authService } from '../../services/authService';

/** Step 2 of password reset: verify the SMS OTP, then hand off a reset token. */
export default function ForgotPasswordVerifyOTP() {
  const navigate = useNavigate();
  const [challengeToken, setChallengeToken] = useState(() => sessionStorage.getItem('cp_reset_challenge') || '');
  const [maskedPhone, setMaskedPhone] = useState(() => sessionStorage.getItem('cp_reset_phone') || '');
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [error, setError] = useState('');
  const [fieldError, setFieldError] = useState('');

  useEffect(() => {
    if (!challengeToken) navigate('/admin/forgot-password', { replace: true });
  }, [challengeToken, navigate]);

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const resend = async () => {
    if (cooldown > 0) return;
    setResending(true);
    setError('');
    try {
      await authService.sendResetOtp(challengeToken);
      setCooldown(60);
      setOtp('');
    } catch (err) {
      setError(err.message);
    } finally {
      setResending(false);
    }
  };

  const verify = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setFieldError('');
    try {
      const res = await authService.verifyResetOtp(challengeToken, otp);
      const token = res.data?.reset_token;
      if (!token) throw new Error('Verification failed. Please try again.');
      sessionStorage.setItem('cp_reset_token', token);
      sessionStorage.removeItem('cp_reset_challenge');
      sessionStorage.removeItem('cp_reset_phone');
      navigate('/admin/reset-password');
    } catch (err) {
      setError(err.message);
      setFieldError(err.errors?.otp || '');
    } finally {
      setLoading(false);
    }
  };

  if (!challengeToken) return null;

  return (
    <AuthLayout title="Enter verification code" subtitle={`We sent a 6-digit code by SMS to ${maskedPhone || 'your registered mobile'}. It expires in 5 minutes.`}>
      <form onSubmit={verify} className="space-y-5" noValidate>
        {error && <div className="rounded-xl bg-care-red/10 px-4 py-3 text-sm text-care-red" role="alert">{error}</div>}
        <div>
          <OTPInput value={otp} onChange={(v) => { setOtp(v); setFieldError(''); }} disabled={loading} error={!!fieldError} />
          {fieldError && <p className="mt-2 text-center text-xs text-care-red">{fieldError}</p>}
        </div>
        <Button type="submit" loading={loading} disabled={otp.length !== 6} icon={ShieldCheck} className="w-full">
          Verify code
        </Button>
        <div className="flex items-center justify-between text-sm">
          <button type="button" onClick={resend} disabled={cooldown > 0 || resending} className="font-semibold text-royal hover:underline disabled:text-muted disabled:no-underline">
            {resending ? 'Sending…' : cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend code'}
          </button>
          <span className="text-xs text-muted">Max 5 attempts</span>
        </div>
      </form>
      <Link to="/admin/forgot-password" className="mt-6 flex items-center justify-center gap-2 text-sm font-semibold text-royal hover:underline">
        <ArrowLeft className="h-4 w-4" /> Change mobile number
      </Link>
    </AuthLayout>
  );
}
