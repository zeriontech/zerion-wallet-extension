const modifiers: Record<string, keyof KeyboardEvent> = { alt: 'altKey', control: 'ctrlKey', ctrl: 'ctrlKey', meta: 'metaKey', shift: 'shiftKey' };
const aliases: Record<string, string> = { cmd: 'meta', command: 'meta', ctl: 'control', del: 'delete', down: 'arrowdown', esc: 'escape', left: 'arrowleft', opt: 'alt', option: 'alt', return: 'enter', right: 'arrowright', space: ' ', spacebar: ' ', up: 'arrowup', win: 'meta', windows: 'meta', add: '+' };
const codes: Record<string, number> = { backspace: 8, tab: 9, enter: 13, shift: 16, control: 17, alt: 18, pause: 19, capslock: 20, escape: 27, ' ': 32, pageup: 33, pagedown: 34, end: 35, home: 36, arrowleft: 37, arrowup: 38, arrowright: 39, arrowdown: 40, insert: 45, delete: 46, meta: 91 };
export const toKeyName = (value: string) => aliases[value.toLowerCase()] || value.toLowerCase();
export const toKeyCode = (value: string) => codes[toKeyName(value)] || toKeyName(value).toUpperCase().charCodeAt(0);
type Parsed = Record<string, boolean | string | number | null>;
export function parseHotkey(input: string, options: { byKey: boolean } | null = null) {
  const result: Parsed = { altKey: false, ctrlKey: false, metaKey: false, shiftKey: false };
  const values = input.replace('++', '+add').split('+');
  for (let value of values) {
    const optional = value.endsWith('?') && value.length > 1;
    if (optional) value = value.slice(0, -1);
    const name = toKeyName(value);
    const modifier = modifiers[name];
    if (value.length > 1 && !modifier && !aliases[value] && !codes[name] && !/^f\d+$/.test(name)) throw new TypeError(`Unknown modifier: "${value}"`);
    if (modifier) result[modifier] = optional ? null : true;
    if (values.length === 1 || !modifier) result[options?.byKey ? 'key' : 'which'] = options?.byKey ? name : toKeyCode(value);
  }
  return result;
}
export function compareHotkey(parsed: Parsed, event: KeyboardEvent) {
  return Object.entries(parsed).every(([key, expected]) => expected == null || (key === 'key' ? event.key?.toLowerCase() : event[key as keyof KeyboardEvent]) === expected);
}
export function isHotkey(hotkey: string | string[], event: KeyboardEvent, options?: { byKey: boolean }) {
  return (Array.isArray(hotkey) ? hotkey : [hotkey]).some((value) => compareHotkey(parseHotkey(value, options ?? null), event));
}
