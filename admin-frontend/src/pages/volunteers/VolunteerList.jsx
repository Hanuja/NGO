import { useState } from 'react';
import { Download, Eye, Trash2 } from 'lucide-react';
import Page from '../../components/common/Page';
import Button from '../../components/common/Button';
import DataTable from '../../components/common/DataTable';
import Pagination from '../../components/common/Pagination';
import SearchBar from '../../components/common/SearchBar';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import useFetch from '../../hooks/useFetch';
import { volunteerService } from '../../services/volunteerService';
import { useToast } from '../../context/ToastContext';
import { formatDate } from '../../utils/format';
import { countryName } from '../../utils/countries';

const STATUSES = ['pending', 'contacted', 'approved', 'rejected'];

export default function VolunteerList() {
  const notify = useToast();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [view, setView] = useState(null);
  const [edit, setEdit] = useState({ status: 'pending', admin_notes: '' });
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);
  const list = useFetch(() => volunteerService.list({ page, per_page: 20, search: search || undefined, status }), [page, search, status]);

  const open = (v) => {
    setView(v);
    setEdit({ status: v.status, admin_notes: v.admin_notes || '' });
  };

  const save = async () => {
    setSaving(true);
    try {
      const res = await volunteerService.update(view.id, edit);
      notify(res.message);
      setView(null);
      list.reload();
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    setBusy(true);
    try {
      const res = await volunteerService.remove(deleting.id);
      notify(res.message);
      setDeleting(null);
      list.reload();
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const exportCsv = () => volunteerService.exportCsv({ search: search || undefined, status }).catch((err) => notify(err.message, 'error'));

  const columns = [
    { key: 'name', header: 'Applicant', render: (v) => (<><span className="block font-semibold">{v.first_name} {v.last_name}</span><span className="text-xs text-muted">{v.email}</span></>) },
    { key: 'location', header: 'Location', render: (v) => [v.city, countryName(v.country)].filter(Boolean).join(', ') || '—' },
    { key: 'availability', header: 'Availability', render: (v) => <span className="capitalize">{v.availability?.replace('_', ' ')}</span> },
    { key: 'status', header: 'Status', render: (v) => <StatusBadge status={v.status} /> },
    { key: 'created_at', header: 'Applied', render: (v) => formatDate(v.created_at) },
    {
      key: 'actions',
      header: <span className="sr-only">Actions</span>,
      className: 'text-right whitespace-nowrap',
      render: (v) => (
        <div className="flex justify-end gap-1">
          <Button variant="ghost" size="sm" icon={Eye} onClick={() => open(v)}>Review</Button>
          <Button variant="dangerGhost" size="sm" icon={Trash2} onClick={() => setDeleting(v)} aria-label="Delete application" />
        </div>
      ),
    },
  ];

  const counts = list.meta?.status_counts || {};

  return (
    <Page title="Volunteers" subtitle="Review and manage volunteer applications." actions={<Button variant="secondary" icon={Download} onClick={exportCsv}>Export CSV</Button>}>
      <div className="mb-4 flex flex-wrap gap-2">
        {['all', ...STATUSES].map((s) => (
          <button key={s} onClick={() => { setStatus(s); setPage(1); }} className={`rounded-full px-4 py-2 text-sm font-semibold capitalize ${status === s ? 'bg-navy text-white' : 'bg-white text-navy ring-1 ring-navy-100'}`}>
            {s}{s !== 'all' ? ` (${counts[s] || 0})` : ''}
          </button>
        ))}
      </div>
      <div className="card overflow-hidden">
        <div className="p-4"><SearchBar value={search} onChange={(v) => { setSearch(v); setPage(1); }} placeholder="Search name, email, city or skills" /></div>
        <DataTable columns={columns} rows={list.data} loading={list.loading} error={list.error} onRetry={list.reload} emptyMessage="No volunteer applications found." />
        <Pagination meta={list.meta} onChange={setPage} />
      </div>

      <Modal
        open={!!view}
        onClose={() => setView(null)}
        title={view ? `${view.first_name} ${view.last_name}` : ''}
        maxWidth="max-w-2xl"
        footer={<><Button variant="secondary" onClick={() => setView(null)}>Close</Button><Button loading={saving} onClick={save}>Save changes</Button></>}
      >
        {view && (
          <div className="space-y-4 text-sm">
            <dl className="grid gap-3 sm:grid-cols-2">
              <div><dt className="text-muted">Email</dt><dd><a href={`mailto:${view.email}`} className="break-all font-medium text-royal">{view.email}</a></dd></div>
              <div><dt className="text-muted">Phone</dt><dd className="font-medium">{view.phone || '—'}</dd></div>
              <div><dt className="text-muted">Interests</dt><dd className="font-medium capitalize">{view.interests?.join(', ').replaceAll('-', ' ') || '—'}</dd></div>
              <div><dt className="text-muted">Skills</dt><dd className="font-medium">{view.skills || '—'}</dd></div>
            </dl>
            {view.experience && <div><p className="text-muted">Experience</p><p className="mt-1 whitespace-pre-line rounded-xl bg-sky p-3">{view.experience}</p></div>}
            <div><p className="text-muted">Motivation</p><p className="mt-1 whitespace-pre-line rounded-xl bg-sky p-3">{view.motivation}</p></div>
            <div className="grid gap-4 sm:grid-cols-3">
              <label className="block"><span className="label">Status</span>
                <select className="input capitalize" value={edit.status} onChange={(e) => setEdit({ ...edit, status: e.target.value })}>
                  {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </label>
              <label className="block sm:col-span-2"><span className="label">Internal notes</span>
                <textarea className="input" rows={3} value={edit.admin_notes} onChange={(e) => setEdit({ ...edit, admin_notes: e.target.value })} />
              </label>
            </div>
          </div>
        )}
      </Modal>
      <ConfirmDialog open={!!deleting} title="Delete application" message={deleting ? `Permanently delete the application from ${deleting.first_name} ${deleting.last_name}?` : ''} loading={busy} onConfirm={remove} onCancel={() => setDeleting(null)} />
    </Page>
  );
}
