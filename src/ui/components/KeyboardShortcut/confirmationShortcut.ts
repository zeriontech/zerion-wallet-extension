/**
 * How long a shortcut that confirms a request (connect, sign, send) stays
 * inactive after it becomes available. A request can open a new window at any
 * moment, so a key combination the user is already pressing for something else
 * must not be taken as their answer.
 */
export const CONFIRMATION_SHORTCUT_DELAY = 500;

/**
 * Whether a key event may confirm a request:
 *  - it is a new key press, not the auto-repeat of a key that is held down,
 *  - the request has been available long enough to be noticed.
 */
export function isConfirmationKeyPress({
  repeat,
  activeSince,
  now,
}: {
  /** KeyboardEvent.repeat */
  repeat: boolean;
  /** When the shortcut became available, in ms */
  activeSince: number;
  /** Current time, in ms, from the same clock as `activeSince` */
  now: number;
}) {
  return !repeat && now - activeSince >= CONFIRMATION_SHORTCUT_DELAY;
}
