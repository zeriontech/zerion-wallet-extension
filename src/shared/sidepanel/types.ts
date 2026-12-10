export type SidepanelMessageRequest = { type: 'open' | 'close'; windowId: number | null };
export function isSidepanelMessageRequest(value: unknown): value is SidepanelMessageRequest { const item = value as SidepanelMessageRequest; return Boolean(item && (item.type === 'open' || item.type === 'close') && 'windowId' in item); }
