import { useState } from 'react';
import { Pencil, Plus, Save, Trash2 } from 'lucide-react';
import Button from './Button';
import DataTable from './DataTable';
import Pagination from './Pagination';
import SearchBar from './SearchBar';
import Modal from './Modal';
import ConfirmDialog from './ConfirmDialog';
import { SchemaFields } from './Form';
import useFetch from '../../hooks/useFetch';
import { useToast } from '../../context/ToastContext';
import { parseDate } from '../../utils/format';

const pad = (n) => String(n).padStart(2, '0');
const toLocalInput = (v) => {
  const d = parseDate(v);
  return d ? `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}` : '';
};

/**
 * Search + filter + paginate + create/edit (modal) + delete for one content resource.
 */
export default function ResourceManager({ service, noun, columns, fields, defaults, statusOptions, titleKey = 'title' }) {
  const notify = useToast();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [editing, setEditing] = useState(null); // null | { id?, values }
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(null);
  const [removing, setRemoving] = useState(false);

  const list = useFetch(() => service.list({ page, per_page: 15, search: search || undefined, status }), [page, search, status]);

  const open = (row) => {
    const values = {};
    fields.forEach((f) => {
      let v = row ? row[f.name] : defaults[f.name];
      if (f.type === 'datetime') v = toLocalInput(v);
      values[f.name] = v ?? (f.type === 'checkbox' ? false : '');
    });
    setErrors({});
    setFormError('');
    setEditing({ id: row?.id, values });
  };

  const save = async (e) => {
    e?.preventDefault();
    setSaving(true);
    setErrors({});
    setFormError('');
    const payload = { ...editing.values };
    fields.forEach((f) => {
      if (f.type === 'datetime') payload[f.name] = payload[f.name] ? new Date(payload[f.name]).toISOString() : null;
      else if (payload[f.name] === '') payload[f.name] = null;
    });
    try {
      const res = editing.id ? await service.update(editing.id, payload) : await service.create(payload);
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
    setRemoving(true);
    try {
      const res = await service.remove(deleting.id);
      notify(res.message);
      setDeleting(null);
      if (list.data?.length === 1 && page > 1) setPage(page - 1);
      else list.reload();
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setRemoving(false);
    }
  };

  const allColumns = [
    ...columns,
    {
      key: '__actions',
      header: <span className="sr-only">Actions</span>,
      className: 'text-right whitespace-nowrap',
      render: (row) => (
        <div className="flex justify-end gap-1">
          <Button variant="ghost" size="sm" icon={Pencil} onClick={() => open(row)}>Edit</Button>
          <Button variant="dangerGhost" size="sm" icon={Trash2} onClick={() => setDeleting(row)} aria-label={`Delete ${row[titleKey]}`} />
        </div>
      ),
    },
  ];

  return (
    <>
      <div className="card overflow-hidden">
        <div className="flex flex-col gap-3 p-4 sm:flex-row">
          <SearchBar value={search} onChange={(v) => { setSearch(v); setPage(1); }} placeholder={`Search ${noun}s`} className="flex-1" />
          {statusOptions && (
            <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="input sm:w-44" aria-label="Filter by status">
              <option value="all">All statuses</option>
              {statusOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          )}
          <Button icon={Plus} onClick={() => open(null)}>Add {noun}</Button>
        </div>
        <DataTable columns={allColumns} rows={list.data} loading={list.loading} error={list.error} onRetry={list.reload} emptyMessage={`No ${noun}s found.`} />
        <Pagination meta={list.meta} onChange={setPage} />
      </div>

      <Modal
        open={!!editing}
        onClose={() => !saving && setEditing(null)}
        title={editing?.id ? `Edit ${noun}` : `New ${noun}`}
        maxWidth="max-w-3xl"
        footer={
          <>
            <Button variant="secondary" onClick={() => setEditing(null)} disabled={saving}>Cancel</Button>
            <Button icon={Save} loading={saving} onClick={save}>Save</Button>
          </>
        }
      >
        {editing && (
          <form onSubmit={save} noValidate>
            {formError && <div className="mb-4 rounded-xl bg-care-red/10 px-4 py-3 text-sm text-care-red" role="alert">{formError}</div>}
            <SchemaFields fields={fields} values={editing.values} errors={errors} onChange={(name, value) => setEditing((cur) => ({ ...cur, values: { ...cur.values, [name]: value } }))} />
            <button type="submit" className="hidden" aria-hidden="true" tabIndex={-1} />
          </form>
        )}
      </Modal>

      <ConfirmDialog
        open={!!deleting}
        title={`Delete ${noun}`}
        message={deleting ? `"${deleting[titleKey]}" will be permanently deleted. This cannot be undone.` : ''}
        loading={removing}
        onConfirm={remove}
        onCancel={() => setDeleting(null)}
      />
    </>
  );
}
