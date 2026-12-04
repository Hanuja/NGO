/** Accessible form controls that display API validation errors. */
export function Field({ label, name, error, hint, required, children, className = '' }) {
  return (
    <div className={className}>
      {label && (
        <label htmlFor={name} className="label">
          {label} {required && <span className="text-care-red">*</span>}
        </label>
      )}
      {children}
      {error ? (
        <p id={`${name}-error`} className="mt-1.5 text-sm text-care-red">
          {error}
        </p>
      ) : hint ? (
        <p className="mt-1.5 text-xs text-muted">{hint}</p>
      ) : null}
    </div>
  );
}

export function Input({ label, name, error, hint, required, className, ...props }) {
  return (
    <Field label={label} name={name} error={error} hint={hint} required={required} className={className}>
      <input id={name} name={name} required={required} aria-invalid={!!error} aria-describedby={error ? `${name}-error` : undefined} className={`input ${error ? 'input-error' : ''}`} {...props} />
    </Field>
  );
}

export function Textarea({ label, name, error, hint, required, className, rows = 5, ...props }) {
  return (
    <Field label={label} name={name} error={error} hint={hint} required={required} className={className}>
      <textarea id={name} name={name} rows={rows} required={required} aria-invalid={!!error} className={`input resize-y ${error ? 'input-error' : ''}`} {...props} />
    </Field>
  );
}

export function Select({ label, name, error, hint, required, className, children, ...props }) {
  return (
    <Field label={label} name={name} error={error} hint={hint} required={required} className={className}>
      <select id={name} name={name} required={required} aria-invalid={!!error} className={`input appearance-none bg-[length:16px] bg-[right_1rem_center] bg-no-repeat pr-10 ${error ? 'input-error' : ''}`} style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 24 24' stroke='%235A6C7D' stroke-width='2'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")" }} {...props}>
        {children}
      </select>
    </Field>
  );
}

export function Checkbox({ label, name, error, checked, onChange, children }) {
  return (
    <div>
      <label className="flex cursor-pointer items-start gap-3 text-sm text-muted">
        <input type="checkbox" name={name} checked={!!checked} onChange={onChange} className="mt-0.5 h-5 w-5 shrink-0 rounded border-navy-200 text-navy accent-navy focus:ring-royal" />
        <span>{label || children}</span>
      </label>
      {error && <p className="mt-1.5 text-sm text-care-red">{error}</p>}
    </div>
  );
}

/** Hidden honeypot field: real users never fill it, bots usually do. */
export function Honeypot({ value, onChange }) {
  return (
    <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
      <label>
        Website
        <input type="text" name="website" tabIndex={-1} autoComplete="off" value={value} onChange={onChange} />
      </label>
    </div>
  );
}
