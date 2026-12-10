import { useQuery } from '@tanstack/react-query';

export function useFetchDappIcon(url: string) {
  return useQuery({
    queryKey: ['dappIcon', url],
    queryFn: async () => {
      const html = await fetch(url).then((response) => response.text());
      const head = new DOMParser().parseFromString(html, 'text/html').head;
      const sizes = ['512x512', '192x192', '180x180', '167x167', '152x152', '144x144'];
      const element = sizes.map((size) => head.querySelector(`link[sizes='${size}']`)).find(Boolean) ?? head.querySelector("link[rel*='icon']");
      const href = element?.getAttribute('href');
      return href ? new URL(href, url).toString() : null;
    },
    suspense: false,
    retry: false,
    refetchOnMount: false,
    refetchOnWindowFocus: false,
  });
}
