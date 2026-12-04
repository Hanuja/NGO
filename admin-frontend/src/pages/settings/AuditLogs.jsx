import { useState } from 'react';
import DataTable from '../../components/common/DataTable';
import Pagination from '../../components/common/Pagination';
import SearchBar from '../../components/common/SearchBar';
import Modal from '../../components/common/Modal';
import useFetch from '../../hooks/useFetch';
import { settingsService } from '../../services/crudService';
import { parseDate } from '../../utils/format';

export default function AuditLogs() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [view, setView] = useState(null);
  const list = useFetch(() => settingsService.auditLogs({ page, search: search || undefined }), [page, search]);

  const columns = [
    { key: 'created_at', header: 'When', className: 'whitespace-nowrap', render: (l) => parseDate(l.created_at)?.toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' }) },
    { key: 'admin_name', header: 'Who', render: (l) => l.admin_name || 'System / unknown' },
    { key: 'action', header: 'Action', render: (l) => <span className="rounded-lg bg-sky px-2 py-1 font-mono text-xs">{l.action}</span> },
    { key: 'entity_type', header: 'Record', render: (l) => (l.entity_type ? `${l.entity_type}${l.entity_id ? ` #${l.entity_id}` : ''}` : '—') },
    { key: 'ip_address', header: 'IP address' },
  ];

  return (
    <>
      <div className="card overflow-hidden">
        <div className="p-4"><SearchBar value={search} onChange={(v) => { setSearch(v); setPage(1); }} placeholder="Search by admin, action or record type" /></div>
        <DataTable columns={columns} rows={list.data} loading={list.loading} error={list.error} onRetry={list.reload} onRowClick={setView} emptyMessage="No audit entries." />
        <Pagination meta={list.meta} onChange={setPage} />
      </div>
      <Modal open={!!view} onClose={() => setView(null)} title="Audit entry" maxWidth="max-w-2xl">
        {view && (
          <div className="space-y-4 text-sm">
            <p><b>{view.action}</b> by {view.admin_name || 'system'} {view.admin_email ? `(${view.admin_email})` : ''}</p>
            <p className="break-all text-xs text-muted">{view.user_agent}</p>
            {['old_values', 'new_values'].map((k) =>
              view[k] ? (
                <div key={k}>
                  <p className="label">{k === 'old_values' ? 'Before' : 'After'}</p>
                  <pre className="max-h-60 overflow-auto rounded-xl bg-sky p-3 text-xs">{JSON.stringify(view[k], null, 2)}</pre>
                </div>
              ) : null,
            )}
          </div>
        )}
      </Modal>
    </>
  );
}
