import React from 'react';

export function HistoryDaySelector({
  trigger,
  selectedDate,
  minDate,
  maxDate,
  onDateSelect,
  className,
  style,
}: {
  trigger: React.ReactNode;
  selectedDate?: Date;
  minDate?: Date;
  maxDate?: Date;
  onDateSelect: (date: Date | null) => void;
  className?: string;
  style?: React.CSSProperties;
}) {
  const toDateInput = (date?: Date) => (date ? date.toISOString().slice(0, 10) : undefined);
  return (
    <label className={className} style={style}>
      {trigger}
      <input
        aria-label="Select target date"
        type="date"
        value={toDateInput(selectedDate) || ''}
        min={toDateInput(minDate)}
        max={toDateInput(maxDate)}
        onChange={(event) =>
          onDateSelect(event.target.value ? new Date(`${event.target.value}T00:00:00`) : null)
        }
      />
    </label>
  );
}
