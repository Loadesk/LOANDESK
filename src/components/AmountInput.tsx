import { amountWords, formatINR, parseAmountInput } from "../lib/loan-math";

interface AmountInputProps {
  id?: string;
  label: string;
  value: string;
  onChange: (raw: string) => void;
  placeholder?: string;
  hint?: string;
  compact?: boolean;
}

const SHORTHAND_UNIT_REGEX =
  /^([0-9]+(?:\.[0-9]+)?)(cr|crore|crores|l|lakh|lakhs|k|thousand)$/;

export function AmountInput({
  id,
  label,
  value,
  onChange,
  placeholder = "e.g. 25,00,000 or 25L",
  hint = "Type L for lakh, cr for crore, k for thousand",
  compact = false,
}: AmountInputProps) {
  const numeric = parseAmountInput(value);
  const words = amountWords(numeric);

  const handleChange = (raw: string) => {
    const cleaned = raw
      .trim()
      .toLowerCase()
      .replace(/,/g, "")
      .replace(/₹/g, "")
      .replace(/\s+/g, "");
    if (SHORTHAND_UNIT_REGEX.test(cleaned)) {
      const converted = parseAmountInput(cleaned);
      if (converted > 0) {
        onChange(converted.toLocaleString("en-IN"));
        return;
      }
    }
    onChange(raw);
  };

  const handleBlur = () => {
    const converted = parseAmountInput(value);
    if (converted > 0) {
      onChange(converted.toLocaleString("en-IN"));
    }
  };

  return (
    <div className="space-y-1">
      <div className="flex items-baseline justify-between gap-2 min-w-0">
        <label
          htmlFor={id}
          className="block text-xs font-semibold text-slate-700 whitespace-nowrap truncate"
        >
          {label}
        </label>
        {!compact && numeric > 0 && (
          <span className="text-xs font-mono tabular-nums text-blue-700 font-medium shrink-0">
            {formatINR(numeric)} ({words})
          </span>
        )}
      </div>
      <input
        id={id}
        type="text"
        value={value}
        onChange={(e) => handleChange(e.target.value)}
        onBlur={handleBlur}
        placeholder={placeholder}
        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-mono tabular-nums text-slate-900 placeholder:text-slate-400 focus:border-[#20519a] focus:outline-none focus:ring-2 focus:ring-[#20519a]/15"
      />
      {!compact && hint && <p className="text-[11px] text-slate-500">{hint}</p>}
    </div>
  );
}
