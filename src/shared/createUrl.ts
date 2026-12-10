export function createUrl({ base, pathname, searchParams }: { base: string | URL; pathname: string; searchParams?: ConstructorParameters<typeof URLSearchParams>[0] }) {
  const url = new URL(base);
  url.pathname = pathname;
  if (searchParams) for (const [key, value] of new URLSearchParams(searchParams)) url.searchParams.append(key, value);
  return url;
}
