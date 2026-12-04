import { useState } from 'react';
import { KeyRound, Save } from 'lucide-react';
import Page from '../components/common/Page';
import Button from '../components/common/Button';
import { SchemaFields } from '../components/common/Form';
import { authService } from '../services/authService';
import { setToken } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function Profile() {
  const { admin, setAdmin } = useAuth();
  const notify = useToast();
  const [profile, setProfile] = useState({ name: admin.name, email: admin.email, phone: admin.phone || '', avatar_url: admin.avatar_url || '', current_password: '' });
  const [pErrors, setPErrors] = useState({});
  const [pw, setPw] = useState({ current_password: '', new_password: '', new_password_confirmation: '' });
  const [pwErrors, setPwErrors] = useState({});
  const [busy, setBusy] = useState('');
  const emailChanged = profile.email.trim().toLowerCase() !== admin.email.toLowerCase();

  const saveProfile = async (e) => {
    e.preventDefault();
    setBusy('profile');
    setPErrors({});
    try {
      const res = await authService.updateProfile({ ...profile, phone: profile.phone || null, avatar_url: profile.avatar_url || null });
      setAdmin(res.data);
      setProfile((p) => ({ ...p, current_password: '' }));
      notify(res.message);
    } catch (err) {
      setPErrors(err.errors || {});
      notify(err.message, 'error');
    } finally {
      setBusy('');
    }
  };

  const savePassword = async (e) => {
    e.preventDefault();
    setBusy('password');
    setPwErrors({});
    try {
      const res = await authService.changePassword(pw);
      setToken(res.data.token);
      setPw({ current_password: '', new_password: '', new_password_confirmation: '' });
      notify(res.message);
    } catch (err) {
      setPwErrors(err.errors || {});
      notify(err.message, 'error');
    } finally {
      setBusy('');
    }
  };

  return (
    <Page title="Profile" subtitle={`Signed in as ${admin.role.replace('_', ' ')}`}>
      <div className="grid gap-6 xl:grid-cols-2">
        <form onSubmit={saveProfile} noValidate className="card p-6">
          <h2 className="mb-5 font-sans text-lg font-semibold">Your details</h2>
          <SchemaFields
            values={profile}
            errors={pErrors}
            onChange={(n, v) => setProfile((p) => ({ ...p, [n]: v }))}
            fields={[
              { name: 'name', label: 'Full name', required: true, full: true },
              { name: 'email', label: 'Email', type: 'email', required: true },
              { name: 'phone', label: 'Phone' },
              ...(emailChanged ? [{ name: 'current_password', label: 'Current password (required to change email)', type: 'password', full: true }] : []),
              { name: 'avatar_url', label: 'Photo', type: 'image', uploadType: 'avatars' },
            ]}
          />
          <div className="mt-5 flex justify-end"><Button type="submit" icon={Save} loading={busy === 'profile'}>Save profile</Button></div>
        </form>
        <form onSubmit={savePassword} noValidate className="card self-start p-6">
          <h2 className="mb-1 font-sans text-lg font-semibold">Change password</h2>
          <p className="mb-5 text-sm text-muted">Changing your password signs out your other sessions.</p>
          <SchemaFields
            values={pw}
            errors={pwErrors}
            onChange={(n, v) => setPw((p) => ({ ...p, [n]: v }))}
            fields={[
              { name: 'current_password', label: 'Current password', type: 'password', full: true },
              { name: 'new_password', label: 'New password', type: 'password', full: true, hint: 'At least 10 characters with upper-case, lower-case and a number.' },
              { name: 'new_password_confirmation', label: 'Confirm new password', type: 'password', full: true },
            ]}
          />
          <div className="mt-5 flex justify-end"><Button type="submit" icon={KeyRound} loading={busy === 'password'}>Update password</Button></div>
        </form>
      </div>
    </Page>
  );
}
