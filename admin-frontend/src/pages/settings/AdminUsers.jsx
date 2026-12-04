import { useState } from 'react';
import { Pencil, Plus, Save, Trash2 } from 'lucide-react';
import Button from '../../components/common/Button';
import DataTable from '../../components/common/DataTable';
import Modal from '../../components/common/Modal';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import StatusBadge from '../../components/common/StatusBadge';
import { SchemaFields } from '../../components/common/Form';
import useFetch from '../../hooks/useFetch';
import { adminService } from '../../services/crudService';
import { useToast } from '../../context/ToastContext';
import { useAuth } from '../../context/AuthContext';
import { formatDate } from '../../utils/format';

const ROLES = [
  { value: 'super_admin', label: 'Super admin (everything)' },
  { value: 'admin', label: 'Admin (all except users)' },
  { value: 'finance', label: 'Finance (donations & reports)' },
  { value: 'editor', label: 'Editor (content, volunteers, messages)' },
];

export default function AdminUsers() {
  const notify = useToast();
  const { admin: me } = useAuth();
  const list = useFetch(() => adminService.list(), []);
  const [editing, setEditing] = useState(null);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(null);

  const open = (row) => {
    setErrors({});
    setFormError('');
    setEditing(row ? { id: row.id, values: { name: row.name, email: row.email, role: row.role, status: row.status, password: '' } } : { values: { name: '', email: '', role: 'editor', password: '' } });
  };

  const save = async () => {
    setSaving(true);
    setErrors({});
    setFormError('');
    try {
      const v = { ...editing.values };
      if (editing.id) {
        delete v.email;
        if (!v.password) delete v.password;
      }
      const res = editing.id ? await adminService.update(editing.id, v) : await adminService.create(v);
      notify(res.message);
      setEditing(null);
      list.reload();
    } catch (err) {
      setErrors(err.errors || {});
      setFormError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    setSaving(true);
    try {
      const res = await adminService.remove(deleting.id);
      notify(res.message);
      setDeleting(null);
      list.reload();
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const fields = [
    { name: 'name', label: 'Full name', required: true, full: true },
    ...(editing?.id ? [] : [{ name: 'email', label: 'Email', type: 'email', required: true, full: true }]),
    { name: 'role', label: 'Role', type: 'select', options: ROLES, required: true },
    ...(editing?.id ? [{ name: 'status', label: 'Status', type: 'select', options: [{ value: 'active', label: 'Active' }, { value: 'suspended', label: 'Suspended' }] }] : []),
    { name: 'password', label: editing?.id ? 'New password (optional)' : 'Temporary password', type: 'password', full: true, required: !editing?.id, hint: 'At least 10 characters with upper-case, lower-case and a number.' },
  ];

  const columns = [
    { key: 'name', header: 'Name', render: (a) => (<><span className="block font-semibold">{a.name}{a.id === me.id ? ' (you)' : ''}</span><span className="text-xs text-muted">{a.email}</span></>) },
    { key: 'role', header: 'Role', render: (a) => <span className="capitalize">{a.role.replace('_', ' ')}</span> },
    { key: 'status', header: 'Status', render: (a) => <StatusBadge status={a.status} /> },
    { key: 'last_login_at', header: 'Last sign-in', render: (a) => formatDate(a.last_login_at) || 'Never' },
    {
      key: 'actions',
      header: <span className="sr-only">Actions</span>,
      className: 'text-right whitespace-nowrap',
      render: (a) => (
        <div className="flex justify-end gap-1">
          <Button variant="ghost" size="sm" icon={Pencil} onClick={() => open(a)}>Edit</Button>
          <Button variant="dangerGhost" size="sm" icon={Trash2} disabled={a.id === me.id} onClick={() => setDeleting(a)} aria-label={`Delete ${a.name}`} />
        </div>
      ),
    },
  ];

  return (
    <>
      <div className="card overflow-hidden">
        <div className="flex justify-end p-4"><Button icon={Plus} onClick={() => open(null)}>Add admin</Button></div>
        <DataTable columns={columns} rows={list.data} loading={list.loading} error={list.error} onRetry={list.reload} />
      </div>
      <Modal open={!!editing} onClose={() => setEditing(null)} title={editing?.id ? 'Edit admin' : 'New admin'} footer={<><Button variant="secondary" onClick={() => setEditing(null)}>Cancel</Button><Button icon={Save} loading={saving} onClick={save}>Save</Button></>}>
        {editing && (
          <>
            {formError && <div className="mb-4 rounded-xl bg-care-red/10 px-4 py-3 text-sm text-care-red">{formError}</div>}
            <SchemaFields fields={fields} values={editing.values} errors={errors} onChange={(n, v) => setEditing((c) => ({ ...c, values: { ...c.values, [n]: v } }))} />
          </>
        )}
      </Modal>
      <ConfirmDialog open={!!deleting} title="Delete admin account" message={deleting ? `${deleting.name} will lose access immediately. Consider suspending the account instead.` : ''} loading={saving} onConfirm={remove} onCancel={() => setDeleting(null)} />
    </>
  );
}
