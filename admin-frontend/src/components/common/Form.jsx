import { useRef, useState } from 'react';
import { ImagePlus, Loader2, Trash2 } from 'lucide-react';
import { uploadImage } from '../../services/crudService';
import { useToast } from '../../context/ToastContext';

export function Field({ label, name, error, hint, required, className = '', children }) {
  return (
    <div className={className}>
      {label && (
        <label htmlFor={name} className="label">
          {label} {required && <span className="text-care-red">*</span>}
        </label>
      )}
      {children}
      {error ? <p className="mt-1 text-xs font-medium text-care-red">{error}</p> : hint ? <p className="mt-1 text-xs text-muted">{hint}</p> : null}
    </div>
  );
}

/** Image upload through the API (validated server-side) with a manual URL fallback. */
export function ImageInput({ label, value, onChange, type, error }) {
  const [busy, setBusy] = useState(false);
  const input = useRef(null);
  const notify = useToast();

  const pick = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      notify('Images must be smaller than 5 MB.', 'error');
      return;
    }
    setBusy(true);
    try {
      const res = await uploadImage(file, type);
      onChange(res.data.url);
      notify('Image uploaded. Save the form to keep it.');
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Field label={label} name="image" error={error}>
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="flex h-28 w-full shrink-0 items-center justify-center overflow-hidden rounded-xl bg-sky ring-1 ring-navy-100 sm:w-40">
          {value ? <img src={value} alt="Preview" className="h-full w-full object-cover" /> : <ImagePlus className="h-7 w-7 text-navy-200" />}
        </div>
        <div className="flex-1 space-y-2">
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => input.current?.click()} disabled={busy} className="inline-flex items-center gap-2 rounded-xl bg-sky px-3 py-2 text-xs font-semibold text-navy hover:bg-navy-100 disabled:opacity-50">
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImagePlus className="h-4 w-4" />} Upload image
            </button>
            {value && (
              <button type="button" onClick={() => onChange('')} className="inline-flex items-center gap-1 rounded-xl px-3 py-2 text-xs font-semibold text-care-red hover:bg-care-red/10">
                <Trash2 className="h-4 w-4" /> Remove
              </button>
            )}
          </div>
          <input ref={input} type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={pick} className="hidden" />
          <input type="url" value={value || ''} onChange={(e) => onChange(e.target.value)} placeholder="…or paste an image URL" className="input" aria-label="Image URL" />
          <p className="text-xs text-muted">JPG, PNG, WEBP or GIF, up to 5 MB.</p>
        </div>
      </div>
    </Field>
  );
}

/**
 * Render a form from a field schema:
 * { name, label, type: text|textarea|number|select|checkbox|date|datetime|image|color, options, required, full, hint, rows, uploadType }
 */
export function SchemaFields({ fields, values, errors, onChange }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {fields.map((f) => {
        const error = errors?.[f.name];
        const value = values[f.name] ?? '';
        const cls = f.full || ['textarea', 'image'].includes(f.type) ? 'sm:col-span-2' : '';
        const set = (v) => onChange(f.name, v);

        if (f.type === 'checkbox') {
          return (
            <label key={f.name} className={`flex items-center gap-3 self-end rounded-xl bg-sky px-4 py-3 text-sm font-semibold ${cls}`}>
              <input type="checkbox" checked={!!values[f.name]} onChange={(e) => set(e.target.checked)} className="h-4 w-4 accent-navy" />
              {f.label}
            </label>
          );
        }
        if (f.type === 'image') {
          return (
            <div key={f.name} className={cls}>
              <ImageInput label={f.label} value={value} onChange={set} type={f.uploadType} error={error} />
            </div>
          );
        }

        const common = { id: f.name, name: f.name, value, disabled: f.disabled, className: `input ${error ? 'input-error' : ''}`, onChange: (e) => set(e.target.value) };
        let control;
        if (f.type === 'textarea') control = <textarea {...common} rows={f.rows || 4} />;
        else if (f.type === 'select') {
          control = (
            <select {...common}>
              {f.placeholder !== undefined && <option value="">{f.placeholder}</option>}
              {(f.options || []).map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          );
        } else {
          const type = f.type === 'datetime' ? 'datetime-local' : f.type || 'text';
          control = <input {...common} type={type} min={f.min} step={f.step} />;
        }
        return (
          <Field key={f.name} label={f.label} name={f.name} error={error} hint={f.hint} required={f.required} className={cls}>
            {control}
          </Field>
        );
      })}
    </div>
  );
}
