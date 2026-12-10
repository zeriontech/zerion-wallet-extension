import { useLayoutEffect } from 'react';
import 'src/ui/style/normalize.css';
import 'src/ui/style/theme.module.css';
import 'src/ui/style/fonts.css';

export function DesignTheme({ bodyClassList = [] }: { bodyClassList?: string[] }) {
  useLayoutEffect(() => {
    document.body.classList.add(...bodyClassList);
    return () => document.body.classList.remove(...bodyClassList);
  }, [bodyClassList]);
  return null;
}
