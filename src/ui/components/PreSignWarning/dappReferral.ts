export const DAPP_PLACEHOLDER = '${DAPP}';

export type DescriptionPart =
  | { kind: 'text'; text: string }
  | { kind: 'dapp'; label: string | null; href: string | null };

function safeUrl(value?: string | null) {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:' ? url : null;
  } catch {
    return null;
  }
}

export function splitDappPlaceholder(
  text: string,
  dapp: { name: string | null; url: string | null } | undefined,
): DescriptionPart[] {
  const url = safeUrl(dapp?.url);
  const label = dapp?.name ?? url?.host ?? null;
  return text.split(DAPP_PLACEHOLDER).flatMap((segment, index) => {
    const result: DescriptionPart[] = [];
    if (index) result.push({ kind: 'dapp', label, href: url?.href ?? null });
    if (segment) result.push({ kind: 'text', text: segment });
    return result;
  });
}
