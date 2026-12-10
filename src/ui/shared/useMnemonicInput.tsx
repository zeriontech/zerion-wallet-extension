import { useCallback, useState, type Dispatch, type SetStateAction } from 'react';
export function useMnemonicInput({
  columns = 3,
  rows = 4,
  maxInputNumber = 24,
  setValue,
  type,
}: {
  columns?: number;
  rows?: number;
  maxInputNumber?: number;
  setValue: Dispatch<SetStateAction<string[]>>;
  type?: 'text' | 'password';
}) {
  const [focused, setFocused] = useState<number | null>(null);
  const phraseMode = rows * columns;
  const move = (index: number) => document.getElementById(`word-${index}`)?.focus();
  const handleKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLInputElement>, index: number) => {
      if (event.code === 'Space' && index + 1 < phraseMode) {
        event.preventDefault();
        move(index + 1);
      } else if (event.code === 'Backspace' && !event.currentTarget.value) {
        event.preventDefault();
        move(index - 1);
      } else if (event.code === 'ArrowLeft' && event.currentTarget.selectionStart === 0)
        move(index - 1);
      else if (
        event.code === 'ArrowRight' &&
        index + 1 < phraseMode &&
        (event.currentTarget.selectionStart ?? 0) >= event.currentTarget.value.length
      )
        move(index + 1);
      else if (event.code === 'ArrowUp') move(index - columns);
      else if (event.code === 'ArrowDown' && index + columns < phraseMode) move(index + columns);
    },
    [columns, phraseMode],
  );
  return {
    getInputProps: (index: number) => ({
      type: type || focused === index ? 'text' : 'password',
      required: index < phraseMode,
      disabled: index >= phraseMode,
      autoFocus: index === 0,
      onFocus: () => setFocused(index),
      onBlur: () => setFocused(null),
      onKeyDown: (event: React.KeyboardEvent<HTMLInputElement>) => handleKeyDown(event, index),
      onChange: (event: React.ChangeEvent<HTMLInputElement>) =>
        setValue((old) => Object.assign([...old], { [index]: event.target.value })),
      onPaste: (event: React.ClipboardEvent<HTMLInputElement>) => {
        event.preventDefault();
        const words = event.clipboardData.getData('text/plain').trim().split(/\s+/);
        setValue((old) => {
          const next = [...old];
          words.slice(0, maxInputNumber - index).forEach((word, offset) => {
            next[index + offset] = word;
          });
          return next;
        });
      },
    }),
  };
}
