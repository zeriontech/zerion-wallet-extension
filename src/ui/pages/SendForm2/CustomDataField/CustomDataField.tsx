import React, { useId } from 'react';
import * as styles from './CustomDataField.module.css';

export function CustomDataField({
  value,
  onChange,
}: {
  value: string | null;
  onChange: (value: string | undefined) => void;
}) {
  const id = useId();
  return (
    <div className={styles.frame}>
      <label htmlFor={id}>Data</label>
      {value ? <button type="button" onClick={() => onChange(undefined)}>Clear</button> : null}
      <textarea
        id={id}
        className={styles.input}
        name="data"
        value={value ?? ''}
        onChange={(event) => onChange(event.currentTarget.value || undefined)}
        rows={2}
        placeholder="0x..."
        spellCheck={false}
        autoComplete="off"
      />
    </div>
  );
}
