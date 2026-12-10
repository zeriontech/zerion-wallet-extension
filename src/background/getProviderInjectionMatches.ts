const all = '<all_urls>';

export function getProviderInjectionMatches(
  pause: { expires: number | null } | undefined,
  now: number,
): string[] | undefined {
  return pause && (pause.expires === null || pause.expires > now) ? undefined : [all];
}
