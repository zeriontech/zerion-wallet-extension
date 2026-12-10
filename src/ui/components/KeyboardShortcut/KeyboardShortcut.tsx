import { useEffect, useRef } from 'react';
import { isHotkey } from 'src/modules/is-hotkey';
import { emitter } from 'src/ui/shared/events';

const editable = (element: Element | null) => Boolean(element && (['INPUT', 'TEXTAREA', 'SELECT', 'OPTION'].includes(element.tagName) || element instanceof HTMLElement && element.isContentEditable));

export function KeyboardShortcut({ combination, onKeyDown, disabled = false, availableDuringInputs = false }: { combination: string; onKeyDown: (event: KeyboardEvent, combination: string) => void; disabled?: boolean; availableDuringInputs?: boolean }) {
  const callback = useRef(onKeyDown);
  useEffect(() => { callback.current = onKeyDown; }, [onKeyDown]);
  useEffect(() => {
    if (disabled) return;
    const listener = (event: KeyboardEvent) => {
      if (!availableDuringInputs && (editable(event.target instanceof Element ? event.target : null) || editable(document.activeElement))) return;
      if (!isHotkey(combination, event)) return;
      event.preventDefault();
      callback.current(event, combination);
      emitter.emit('hotkeydown', combination);
    };
    document.addEventListener('keydown', listener);
    return () => document.removeEventListener('keydown', listener);
  }, [combination, disabled, availableDuringInputs]);
  return null;
}
