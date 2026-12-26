import { useEffect, useRef } from 'react';
import { isHotkey } from 'src/modules/is-hotkey';
import { emitter } from 'src/ui/shared/events';
import { isConfirmationKeyPress } from './confirmationShortcut';

interface Props {
  combination: string;
  onKeyDown: (event: KeyboardEvent, combination: string) => void;
  disabled?: boolean;
  availableDuringInputs?: boolean;
  /**
   * Set for a shortcut that confirms a request (connect, sign, send).
   * It then ignores a held key and any key pressed right after it became available.
   */
  confirmation?: boolean;
}

const inputTagNames = new Set(['INPUT', 'TEXTAREA', 'SELECT', 'OPTION']);

function isEditableElement(element: Element | null): boolean {
  if (!element) {
    return false;
  }
  if (inputTagNames.has(element.tagName)) {
    return true;
  }
  return element instanceof HTMLElement && element.isContentEditable;
}

export function KeyboardShortcut({
  combination,
  onKeyDown,
  disabled = false,
  availableDuringInputs = false,
  confirmation = false,
}: Props) {
  const handler = useRef(onKeyDown);
  useEffect(() => {
    handler.current = onKeyDown;
  }, [onKeyDown]);

  useEffect(() => {
    if (disabled) {
      return;
    }
    const activeSince = performance.now();
    function handleKeyDown(event: KeyboardEvent) {
      // do not activate single-letter keyboard shortcuts when user
      // is focused in a text field or another form control. Check both
      // event.target and document.activeElement — with portalled popovers
      // or virtual-focus widgets, event.target may not be the focused input.
      if (!availableDuringInputs) {
        const target = event.target instanceof Element ? event.target : null;
        if (isEditableElement(target) || isEditableElement(document.activeElement)) {
          return;
        }
      }
      if (isHotkey(combination, event)) {
        if (!handler.current) {
          return;
        }
        if (
          confirmation &&
          !isConfirmationKeyPress({
            repeat: event.repeat,
            activeSince,
            now: performance.now(),
          })
        ) {
          event.preventDefault();
          return;
        }
        event.preventDefault();
        handler.current(event, combination);
        emitter.emit('hotkeydown', combination);
      }
    }
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [combination, disabled, availableDuringInputs, confirmation]);
  return null;
}
