export function PseudoRoute({ when, component }: { when: boolean; component: JSX.Element }) {
  return when ? component : null;
}
