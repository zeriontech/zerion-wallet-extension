import { Store } from 'src/shared/store/store';
import { useStore } from 'src/shared/store/useStore';
const measure = () => { const [innerWidth, innerHeight] = typeof window === 'undefined' ? [1024, 1024] : [window.innerWidth, window.innerHeight]; return { innerWidth, innerHeight, isNarrowView: innerWidth <= 768 }; };
export const windowSizeStore = new Store(measure());
if (typeof window !== 'undefined') {
  let timer: ReturnType<typeof setTimeout>;
  window.addEventListener('resize', () => { clearTimeout(timer); timer = setTimeout(() => windowSizeStore.setState(measure()), 300); });
}
export function useWindowSizeStore() { return useStore(windowSizeStore); }
