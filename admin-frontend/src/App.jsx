import { lazy } from 'react';
import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { Loader2, ShieldAlert } from 'lucide-react';
import { useAuth } from './context/AuthContext';
import AdminLayout from './components/layout/AdminLayout';
import { MENU } from './components/layout/Sidebar';
import Button from './components/common/Button';
import Login from './pages/auth/Login';
import LoginVerifyOTP from './pages/auth/LoginVerifyOTP';
import ForgotPassword from './pages/auth/ForgotPassword';
import ForgotPasswordVerifyOTP from './pages/auth/ForgotPasswordVerifyOTP';
import VerifyOTP from './pages/auth/VerifyOTP';
import ResetPassword from './pages/auth/ResetPassword';
import CampaignList from './pages/campaigns/CampaignList';
import CampaignAdd from './pages/campaigns/CampaignAdd';
import CampaignEdit from './pages/campaigns/CampaignEdit';
import DonationList from './pages/donations/DonationList';
import DonationDetails from './pages/donations/DonationDetails';
import ProgramList from './pages/programs/ProgramList';
import VolunteerList from './pages/volunteers/VolunteerList';
import MessageList from './pages/messages/MessageList';
import NewsList from './pages/news/NewsList';
import ImpactList from './pages/impact/ImpactList';
import Settings from './pages/settings/Settings';
import OrganizationDetails from './pages/organization/OrganizationDetails';
import PaymentReleases from './pages/donations/PaymentReleases';
import Profile from './pages/Profile';

// Chart-heavy pages are loaded on demand.
const Dashboard = lazy(() => import('./pages/Dashboard'));
const Reports = lazy(() => import('./pages/reports/Reports'));

function RequireAuth() {
  const { admin, loading, bootError, refresh } = useAuth();
  const location = useLocation();
  if (loading) {
    return <div className="flex min-h-screen items-center justify-center gap-3 text-muted"><Loader2 className="h-6 w-6 animate-spin text-navy" /> Checking your session…</div>;
  }
  if (bootError) {
    return (
      <div className="flex min-h-screen items-center justify-center p-6">
        <div className="card max-w-md p-8 text-center">
          <p className="text-sm text-muted">{bootError.message}</p>
          <Button className="mt-5" onClick={refresh}>Try again</Button>
        </div>
      </div>
    );
  }
  if (!admin) return <Navigate to="/admin/login" replace state={{ from: location.pathname }} />;
  return <Outlet />;
}

/** Route guard for the UI only — the API enforces permissions on every request. */
function Allow({ permission, children }) {
  const { can } = useAuth();
  if (can(permission)) return children;
  const first = MENU.find((m) => !m.permission || can(m.permission));
  return (
    <div className="card mx-auto max-w-md p-10 text-center">
      <ShieldAlert className="mx-auto h-10 w-10 text-care-orange" />
      <h1 className="mt-4 text-xl font-semibold">Access restricted</h1>
      <p className="mt-2 text-sm text-muted">Your role does not include this section.</p>
      <Button to={first?.to || '/admin/profile'} className="mt-5">Go back</Button>
    </div>
  );
}

const guard = (permission, element) => <Allow permission={permission}>{element}</Allow>;

export default function App() {
  return (
    <Routes>
      <Route path="/admin/login" element={<Login />} />
      <Route path="/admin/login-verify-otp" element={<LoginVerifyOTP />} />
      <Route path="/admin/forgot-password" element={<ForgotPassword />} />
      <Route path="/admin/forgot-password-verify" element={<ForgotPasswordVerifyOTP />} />
      <Route path="/admin/verify-reset-otp" element={<VerifyOTP />} />
      <Route path="/admin/reset-password" element={<ResetPassword />} />
      <Route element={<RequireAuth />}>
        <Route element={<AdminLayout />}>
          <Route path="/admin/dashboard" element={guard('dashboard', <Dashboard />)} />
          <Route path="/admin/campaigns" element={guard('content', <CampaignList />)} />
          <Route path="/admin/campaigns/add" element={guard('content', <CampaignAdd />)} />
          <Route path="/admin/campaigns/edit/:id" element={guard('content', <CampaignEdit />)} />
          <Route path="/admin/donations" element={guard('donations', <DonationList />)} />
          <Route path="/admin/donations/:id" element={guard('donations', <DonationDetails />)} />
                              <Route path="/admin/payment-releases" element={guard('donations', <PaymentReleases />)} />
          <Route path="/admin/programs" element={guard('content', <ProgramList />)} />
          <Route path="/admin/volunteers" element={guard('people', <VolunteerList />)} />
          <Route path="/admin/messages" element={guard('people', <MessageList />)} />
          <Route path="/admin/news" element={guard('content', <NewsList />)} />
          <Route path="/admin/organization" element={guard('settings', <OrganizationDetails />)} />
          <Route path="/admin/impact" element={guard('content', <ImpactList />)} />
          <Route path="/admin/reports" element={guard('reports', <Reports />)} />
          <Route path="/admin/settings" element={guard('settings', <Settings />)} />
          <Route path="/admin/profile" element={<Profile />} />
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/admin/dashboard" replace />} />
    </Routes>
  );
}
