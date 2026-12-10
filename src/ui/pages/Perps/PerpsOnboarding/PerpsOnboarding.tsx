import React, { useEffect, useState } from 'react';

const slides = [
  [
    'Perpetual Futures',
    'Trade on whether you expect the price to move up or down, with no expiration date.',
  ],
  [
    'Go Long or Short',
    'Go long if you expect the price to rise, or short if you expect it to fall.',
  ],
  [
    'Trade with Leverage',
    'Leverage amplifies gains and losses. If the price hits your liquidation level, your position closes.',
  ],
] as const;

export function PerpsOnboarding({ open, onDismiss }: { open: boolean; onDismiss(): void }) {
  const [index, setIndex] = useState(0);
  useEffect(() => {
    if (!open) setIndex(0);
  }, [open]);
  if (!open) return null;
  const [title, body] = slides[index];
  return (
    <div role="dialog" aria-label="Perpetuals onboarding">
      <button type="button" aria-label="Dismiss onboarding" onClick={onDismiss}>
        ×
      </button>
      <h1>{title}</h1>
      <p>{body}</p>
      <div>
        {slides.map((_, item) => (
          <button
            key={item}
            type="button"
            aria-label={`Slide ${item + 1}`}
            aria-pressed={item === index}
            onClick={() => setIndex(item)}
          />
        ))}
      </div>
      <button
        type="button"
        onClick={() => (index === slides.length - 1 ? onDismiss() : setIndex(index + 1))}
      >
        {index === slides.length - 1 ? 'Got it' : 'Next'}
      </button>
    </div>
  );
}
