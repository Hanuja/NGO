export default function CountryFlag({ flag, code, className = '' }) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <span className="text-2xl" role="img" aria-label={`Flag for ${code}`}>
        {flag}
      </span>
    </span>
  );
}
