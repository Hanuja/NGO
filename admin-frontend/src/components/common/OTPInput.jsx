import { useRef } from 'react';

/** Six separate digit inputs for OTP entry. Value is the joined 6-digit string. */
export default function OTPInput({ value = '', onChange, disabled = false, error = false }) {
  const refs = useRef([]);
  const digits = value.padEnd(6, ' ').split('').slice(0, 6);

  const setDigit = (i, d) => {
    const next = (value + '      ').slice(0, 6).split('');
    next[i] = d;
    onChange(next.join('').trimEnd());
  };

  const handleChange = (i, e) => {
    const d = e.target.value.replace(/\D/g, '').slice(-1);
    setDigit(i, d);
    if (d && i < 5) refs.current[i + 1]?.focus();
  };

  const handleKeyDown = (i, e) => {
    if (e.key === 'Backspace' && !digits[i] && i > 0) {
      refs.current[i - 1]?.focus();
      setDigit(i - 1, '');
    }
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (pasted) {
      onChange(pasted);
      refs.current[Math.min(pasted.length, 5)]?.focus();
    }
  };

  return (
    <div className="flex justify-center gap-2" role="group" aria-label="One-time password">
      {digits.map((d, i) => (
        <input
          key={i}
          ref={(el) => (refs.current[i] = el)}
          type="text"
          inputMode="numeric"
          maxLength={1}
          value={d.trim()}
          disabled={disabled}
          onChange={(e) => handleChange(i, e)}
          onKeyDown={(e) => handleKeyDown(i, e)}
          onPaste={i === 0 ? handlePaste : undefined}
          className={`h-12 w-11 rounded-xl border text-center text-lg font-bold transition focus:outline-none focus:ring-4 sm:h-14 sm:w-12 ${
            error
              ? 'border-care-red focus:border-care-red focus:ring-care-red/15'
              : 'border-navy-200 focus:border-royal focus:ring-royal/15'
          }`}
          aria-label={`Digit ${i + 1}`}
        />
      ))}
    </div>
  );
}
