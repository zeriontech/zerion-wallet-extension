import { useEffect, useState } from 'react';
export function useHasBeenInView(
  ref: React.RefObject<Element>,
  { rootMargin = '200px', enabled = true } = {},
) {
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    if (!enabled || seen || !ref.current) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setSeen(true);
          observer.disconnect();
        }
      },
      { rootMargin },
    );
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [ref, rootMargin, enabled, seen]);
  return seen;
}
