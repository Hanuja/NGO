import { useState } from 'react';
import { Download, Mail, Trash2, UserMinus, UserPlus } from 'lucide-react';
import Page from '../../components/common/Page';
import Button from '../../components/common/Button';
import DataTable from '../../components/common/DataTable';
import Pagination from '../../components/common/Pagination';
import SearchBar from '../../components/common/SearchBar';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import useFetch from '../../hooks/useFetch';
import { messageService, newsletterService } from '../../services/crudService';
import { download } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { formatDate } from '../../utils/format';

const STATUSES = ['new', 'read', 'replied', 'archived'];

export default function MessageList() {
  const [tab, setTab] = useState('messages');
  const tabCls = (t) => `rounded-xl px-4 py-2 text-sm font-semibold ${tab === t ? 'bg-navy text-white' : 'text-navy hover:bg-white'}`;
  return (
    <Page title="Messages" subtitle="Contact form messages and newsletter subscribers.">
      <div className="mb-4 flex gap-2" role="tablist">
        <button role="tab" aria-selected={tab === 'messages'} className={tabCls('messages')} onClick={() => setTab('messages')}>Contact messages</button>
        <button role="tab" aria-selected={tab === 'newsletter'} className={tabCls('newsletter')} onClick={() => setTab('newsletter')}>Newsletter</button>
      </div>
      {tab === 'messages' ? <Messages /> : <Subscribers />}
    </Page>
  );
}

function Messages() {
  const notify = useToast();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [view, setView] = useState(null);
  const [notes, setNotes] = useState('');
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);
  const list = useFetch(() => messageService.list({ page, per_page: 20, search: search || undefined, status }), [page, search, status]);

  const patch = async (id, data, quiet = false) => {
    try {
      const res = await messageService.update(id, data);
      if (!quiet) notify(res.message);
      setView((v) => (v && v.id === id ? res.data : v));
      list.reload();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const open = (m) => {
    setView(m);
    setNotes(m.admin_notes || '');
    if (m.status === 'new') patch(m.id, { status: 'read' }, true);
  };

  const remove = async () => {
    setBusy(true);
    try {
      const res = await messageService.remove(deleting.id);
      notify(res.message);
      setDeleting(null);
      list.reload();
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const columns = [
    { key: 'from', header: 'From', render: (m) => (<><span className={`block ${m.status === 'new' ? 'font-bold' : 'font-medium'}`}>{m.name}</span><span className="text-xs text-muted">{m.email}</span></>) },
    { key: 'subject', header: 'Subject', render: (m) => (<><span className={m.status === 'new' ? 'font-bold' : ''}>{m.subject}</span><p className="max-w-sm truncate text-xs text-muted">{m.message}</p></>) },
    { key: 'status', header: 'Status', render: (m) => <StatusBadge status={m.status} /> },
    { key: 'created_at', header: 'Received', render: (m) => formatDate(m.created_at) },
    { key: 'actions', header: <span className="sr-only">Actions</span>, className: 'text-right', render: (m) => <Button variant="dangerGhost" size="sm" icon={Trash2} onClick={(e) => { e.stopPropagation(); setDeleting(m); }} aria-label="Delete message" /> },
  ];

  return (
    <>
      <div className="card overflow-hidden">
        <div className="flex flex-col gap-3 p-4 sm:flex-row">
          <SearchBar value={search} onChange={(v) => { setSearch(v); setPage(1); }} placeholder="Search messages" className="flex-1" />
          <select className="input capitalize sm:w-44" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} aria-label="Status">
            <option value="all">All statuses</option>
            {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <Button variant="secondary" icon={Download} onClick={() => download('/contact/messages', { format: 'csv', status, search: search || undefined }, 'messages.csv').catch((e) => notify(e.message, 'error'))}>CSV</Button>
        </div>
        <DataTable columns={columns} rows={list.data} loading={list.loading} error={list.error} onRetry={list.reload} onRowClick={open} emptyMessage="No messages." />
        <Pagination meta={list.meta} onChange={setPage} />
      </div>
      <Modal
        open={!!view}
        onClose={() => setView(null)}
        title={view?.subject || ''}
        maxWidth="max-w-2xl"
        footer={
          view && (
            <>
              <Button variant="secondary" onClick={() => patch(view.id, { status: 'archived' })}>Archive</Button>
              <Button variant="secondary" onClick={() => patch(view.id, { status: 'replied' })}>Mark as replied</Button>
              <a href={`mailto:${view.email}?subject=${encodeURIComponent(`Re: ${view.subject}`)}`} className="inline-flex items-center gap-2 rounded-xl bg-navy px-4 py-2.5 text-sm font-semibold text-white">
                <Mail className="h-4 w-4" /> Reply by email
              </a>
            </>
          )
        }
      >
        {view && (
          <div className="space-y-4 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p><b>{view.name}</b> · <a className="text-royal" href={`mailto:${view.email}`}>{view.email}</a>{view.phone ? ` · ${view.phone}` : ''}</p>
              <StatusBadge status={view.status} />
            </div>
            <p className="whitespace-pre-line rounded-xl bg-sky p-4 leading-7">{view.message}</p>
            <label className="block"><span className="label">Internal notes</span>
              <textarea className="input" rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} />
            </label>
            <Button size="sm" variant="secondary" onClick={() => patch(view.id, { admin_notes: notes })}>Save notes</Button>
          </div>
        )}
      </Modal>
      <ConfirmDialog open={!!deleting} title="Delete message" message={deleting ? `Permanently delete the message from ${deleting.name}?` : ''} loading={busy} onConfirm={remove} onCancel={() => setDeleting(null)} />
    </>
  );
}

function Subscribers() {
  const notify = useToast();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);
  const list = useFetch(() => newsletterService.list({ page, search: search || undefined }), [page, search]);

  const act = async (fn) => {
    setBusy(true);
    try {
      const res = await fn();
      notify(res.message);
      setDeleting(null);
      list.reload();
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const columns = [
    { key: 'email', header: 'Email', render: (s) => <span className="font-medium">{s.email}</span> },
    { key: 'status', header: 'Status', render: (s) => <StatusBadge status={s.status} /> },
    { key: 'subscribed_at', header: 'Subscribed', render: (s) => formatDate(s.subscribed_at) },
    {
      key: 'actions',
      header: <span className="sr-only">Actions</span>,
      className: 'text-right whitespace-nowrap',
      render: (s) => (
        <div className="flex justify-end gap-1">
          <Button variant="ghost" size="sm" icon={s.status === 'subscribed' ? UserMinus : UserPlus} onClick={() => act(() => newsletterService.update(s.id, { status: s.status === 'subscribed' ? 'unsubscribed' : 'subscribed' }))}>
            {s.status === 'subscribed' ? 'Unsubscribe' : 'Resubscribe'}
          </Button>
          <Button variant="dangerGhost" size="sm" icon={Trash2} onClick={() => setDeleting(s)} aria-label="Delete subscriber" />
        </div>
      ),
    },
  ];

  return (
    <>
      <div className="card overflow-hidden">
        <div className="flex flex-col gap-3 p-4 sm:flex-row">
          <SearchBar value={search} onChange={(v) => { setSearch(v); setPage(1); }} placeholder="Search subscribers" className="flex-1" />
          <Button variant="secondary" icon={Download} onClick={() => download('/newsletter', { format: 'csv', search: search || undefined }, 'newsletter.csv').catch((e) => notify(e.message, 'error'))}>CSV</Button>
        </div>
        <DataTable columns={columns} rows={list.data} loading={list.loading} error={list.error} onRetry={list.reload} emptyMessage="No subscribers yet." />
        <Pagination meta={list.meta} onChange={setPage} />
      </div>
      <ConfirmDialog open={!!deleting} title="Delete subscriber" message={deleting ? `Permanently remove ${deleting.email}?` : ''} loading={busy} onConfirm={() => act(() => newsletterService.remove(deleting.id))} onCancel={() => setDeleting(null)} />
    </>
  );
}
