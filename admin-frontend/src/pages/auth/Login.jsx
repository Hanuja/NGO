import { useEffect, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ArrowRight,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
  TrendingUp,
  Users,
} from 'lucide-react';
import Button from '../../components/common/Button';
import { useAuth } from '../../context/AuthContext';
import { authService } from '../../services/authService';
import { setToken } from '../../services/api';

const EASE = [0.22, 1, 0.36, 1];
const REMEMBER_KEY = 'op_admin_remember_email';

const NOISE =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2'/%3E%3C/filter%3E%3Crect width='160' height='160' filter='url(%23n)' opacity='0.5'/%3E%3C/svg%3E\")";

const TRUST_PILLS = [
  { icon: ShieldCheck, label: 'Transparent donation management' },
  { icon: TrendingUp, label: 'Secure payment tracking' },
  { icon: Users, label: 'Community impact monitoring' },
];

function HeroCard() {
  const reduced = useReducedMotion();
  return (
    <div className="relative flex h-full min-h-[540px] flex-col overflow-hidden rounded-[24px] bg-gradient-to-b from-[#0B3D91] to-[#142B4A] p-9 text-white sm:p-11 lg:min-h-0">
      {/* Subtle grain + ambient glow */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-[0.05]" style={{ backgroundImage: NOISE }} />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-[#2563EB]/25 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-28 -left-20 h-80 w-80 rounded-full bg-[#2563EB]/15 blur-3xl"
      />

      {/* Headline */}
      <div className="relative">
        <motion.p
          initial={reduced ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.6, delay: 0.15 }}
          className="text-[11px] font-bold uppercase tracking-[0.28em] text-white/70"
        >
          MY PEOPLE · Admin Console
        </motion.p>
        <motion.h2
          initial={reduced ? false : { opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.25, ease: EASE }}
          className="mt-4 font-sans text-[2.1rem] font-bold leading-[1.15] tracking-tight text-white sm:text-[2.4rem]"
        >
          Making Every Donation{' '}
          <span className="relative inline-block whitespace-nowrap">
            Count.
            <svg
              viewBox="0 0 120 12"
              preserveAspectRatio="none"
              className="absolute -bottom-1.5 left-0 h-2.5 w-full overflow-visible"
              aria-hidden="true"
            >
              <motion.path
                d="M2 8 C 30 3, 70 10, 100 5 S 116 7, 118 6"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="4"
                strokeLinecap="round"
                initial={reduced ? false : { pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.9, delay: 0.9, ease: EASE }}
              />
            </svg>
          </span>
        </motion.h2>
        <motion.p
          initial={reduced ? false : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.4, ease: EASE }}
          className="mt-5 max-w-sm text-[15px] leading-7 text-[#EAF2FF]/90"
        >
          Manage donations, empower communities, and create meaningful change through one unified platform.
        </motion.p>
      </div>

      {/* Trust pills */}
      <motion.ul
        initial={reduced ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.7, delay: 0.55 }}
        className="relative mt-8 flex flex-wrap gap-2"
      >
        {TRUST_PILLS.map(({ icon: Icon, label }) => (
          <li
            key={label}
            className="flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-[11px] font-semibold text-white/85 backdrop-blur-sm"
          >
            <Icon className="h-3.5 w-3.5 text-[#9DB9F0]" aria-hidden="true" />
            {label}
          </li>
        ))}
      </motion.ul>

      {/* Bottom visual — humanitarian photo blended into the card */}
      <motion.div
        initial={reduced ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.9, delay: 0.5 }}
        className="relative mt-auto"
      >
        <div
          className="relative h-56 overflow-hidden sm:h-64"
          style={{
            WebkitMaskImage: 'linear-gradient(to top, black 55%, transparent 100%)',
            maskImage: 'linear-gradient(to top, black 55%, transparent 100%)',
          }}
        >
          <motion.img
            src="/images/donation-hero.jpg"
            alt="Charity volunteers supporting communities"
            className="absolute inset-0 h-full w-full object-cover object-[center_20%]"
            initial={reduced ? false : { scale: 1.12 }}
            animate={{ scale: 1 }}
            transition={{ duration: 1.8, delay: 0.4, ease: EASE }}
          />
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 -top-16 h-16 bg-gradient-to-b from-transparent to-[#142B4A]/40"
        />
      </motion.div>
    </div>
  );
}

export default function Login() {
  const { admin, setAdmin } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const reduced = useReducedMotion();
  const [form, setForm] = useState({ email: '', password: '' });
  const [remember, setRemember] = useState(false);
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [shake, setShake] = useState(0);
  const from = location.state?.from || '/admin/dashboard';

  useEffect(() => {
    document.title = 'Sign in · OUR PEOPLE Admin';
    const saved = localStorage.getItem(REMEMBER_KEY);
    if (saved) {
      setForm((f) => ({ ...f, email: saved }));
      setRemember(true);
    }
  }, []);

  if (admin) return <Navigate to={from} replace />;

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setErrors({});
    setLoading(true);
    try {
      const res = await authService.login(form.email, form.password);
      if (res.data?.skip_otp) {
        // No phone set: skip 2FA, direct login — store session then navigate
        setToken(res.data.token);
        setAdmin({ ...res.data.admin, permissions: res.data.permissions });
        if (remember) localStorage.setItem(REMEMBER_KEY, form.email);
        else localStorage.removeItem(REMEMBER_KEY);
        navigate(from, { replace: true });
      } else {
        // 2FA required: go to OTP verification
        sessionStorage.setItem('cp_login_challenge', res.data.challenge_token);
        sessionStorage.setItem('cp_login_phone', res.data.masked_phone || '');
        sessionStorage.setItem('cp_login_email', form.email);
        navigate('/admin/login-verify-otp', { replace: true });
      }
    } catch (err) {
      setError(err.message);
      setErrors(err.errors || {});
      setLoading(false);
      setShake((s) => s + 1);
    }
  };

  const enter = (delay = 0) => ({
    initial: reduced ? false : { opacity: 0, y: 20 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.6, delay, ease: EASE },
  });

  return (
    <div className="min-h-screen bg-[#F4F7FC] px-4 py-6 sm:px-6 lg:flex lg:items-center lg:justify-center lg:px-8 lg:py-10">
      {/* White outer container */}
      <motion.div
        {...enter(0.05)}
        className="mx-auto grid w-full max-w-6xl overflow-hidden rounded-[28px] bg-white p-3 shadow-card ring-1 ring-navy-100/70 lg:grid-cols-[0.95fr_1.05fr] lg:p-4"
      >
        {/* Left: navy hero card */}
        <HeroCard />

        {/* Right: login form */}
        <div className="flex items-center justify-center px-5 py-10 sm:px-8 lg:px-12 lg:py-8">
          <div className="w-full max-w-md">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-white shadow-soft ring-1 ring-navy-100">
                <img src="/logo.png" alt="OUR PEOPLE logo" className="h-full w-full object-contain" />
              </span>
              <div>
                <p className="font-serif text-lg font-bold leading-tight text-ink">OUR PEOPLE</p>
                <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-muted">Administrator Portal</p>
              </div>
            </div>

            <motion.div {...enter(0.15)} className="mt-7">
              <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-navy">Donation Admin</p>
              <h1 className="mt-1 text-2xl font-semibold text-ink sm:text-[1.7rem]">Welcome Back, Admin</h1>
              <p className="mt-2 text-sm leading-6 text-muted">Sign in to access your donation management dashboard.</p>
            </motion.div>

            <motion.form
              key={shake}
              onSubmit={submit}
              noValidate
              className="mt-7 space-y-4"
              initial={reduced ? false : { opacity: 0, y: 16 }}
              animate={{
                opacity: 1,
                y: 0,
                ...(shake && !reduced ? { x: [0, -10, 10, -6, 6, 0] } : {}),
              }}
              transition={shake && !reduced ? { duration: 0.45 } : { duration: 0.6, delay: 0.25, ease: EASE }}
            >
              {error && (
                <motion.div
                  initial={reduced ? false : { opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="rounded-xl border border-care-red/20 bg-care-red/10 px-4 py-3 text-sm font-medium text-care-red"
                  role="alert"
                >
                  {error}
                </motion.div>
              )}

              <div>
                <label htmlFor="email" className="label">Email address</label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden="true" />
                  <input
                    id="email"
                    type="email"
                    autoComplete="username"
                    required
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className={`input !pl-10 ${errors.email ? 'input-error' : ''}`}
                    placeholder="you@organisation.org"
                  />
                </div>
                {errors.email && <p className="mt-1 text-xs font-medium text-care-red">{errors.email}</p>}
              </div>

              <div>
                <label htmlFor="password" className="label">Password</label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden="true" />
                  <input
                    id="password"
                    type={show ? 'text' : 'password'}
                    autoComplete="current-password"
                    required
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    className={`input !pl-10 !pr-11 ${errors.password ? 'input-error' : ''}`}
                    placeholder="Enter your password"
                  />
                  <button
                    type="button"
                    onClick={() => setShow(!show)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1 text-muted transition hover:text-ink"
                    aria-label={show ? 'Hide password' : 'Show password'}
                  >
                    <motion.span
                      key={show ? 'off' : 'on'}
                      initial={reduced ? false : { opacity: 0, scale: 0.6, rotate: -30 }}
                      animate={{ opacity: 1, scale: 1, rotate: 0 }}
                      transition={{ duration: 0.2 }}
                      className="block"
                    >
                      {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </motion.span>
                  </button>
                </div>
                {errors.password && <p className="mt-1 text-xs font-medium text-care-red">{errors.password}</p>}
              </div>

              <div className="flex items-center justify-between pt-1">
                <label className="flex cursor-pointer items-center gap-2.5 text-sm font-medium text-ink">
                  <input
                    type="checkbox"
                    checked={remember}
                    onChange={(e) => setRemember(e.target.checked)}
                    className="h-4 w-4 rounded border-navy-200 accent-navy"
                  />
                  Remember me
                </label>
                <Link to="/admin/forgot-password" className="text-sm font-semibold text-navy hover:underline">
                  Forgot password?
                </Link>
              </div>

              <Button
                type="submit"
                loading={loading}
                disabled={!form.email || !form.password}
                className="group w-full !bg-gradient-to-r !from-[#0B3D91] !to-[#2563EB] !py-3.5 !text-[15px] !shadow-[0_14px_30px_-14px_rgba(11,61,145,0.6)] transition-all duration-300 hover:-translate-y-0.5 hover:!shadow-[0_18px_36px_-14px_rgba(11,61,145,0.7)]"
              >
                {loading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
                )}
                {loading ? 'Signing in…' : 'Sign In to Dashboard'}
              </Button>
            </motion.form>

            <motion.p {...enter(0.4)} className="mt-6 text-center text-xs leading-5 text-muted">
              Protected by secure session authentication. All sign-in attempts are logged.
            </motion.p>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
