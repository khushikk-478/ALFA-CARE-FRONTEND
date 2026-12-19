import React from 'react';

export const GST_RATES = [0, 5, 12, 18, 28];

export default function GstRateSelect({
  value = 0,
  onChange,
  label = 'GST (%)',
  testId = 'gst-rate-select',
  className = '',
}) {
  return (
    <div className={className}>
      <label className="text-[11px] font-bold uppercase text-muted-foreground">{label}</label>
      <select
        aria-label={label}
        data-testid={testId}
        value={Number(value ?? 0)}
        onChange={(e) => onChange(Number(e.target.value) || 0)}
        className="mt-1 h-9 w-full rounded-md border border-input bg-background px-3 text-xs font-semibold"
      >
        {GST_RATES.map((rate) => (
          <option key={rate} value={rate}>
            {rate}%
          </option>
        ))}
      </select>
    </div>
  );
}
