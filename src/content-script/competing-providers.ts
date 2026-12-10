type Provider = Record<string, unknown> & { isRabby?: boolean };
const providers = new Set<Provider>();
let first: Provider | null = null;
export function handleForeignProvider({
  foreignProvider,
  ourProvider,
}: {
  foreignProvider: Provider | undefined;
  ourProvider: Provider;
}) {
  if (foreignProvider) {
    providers.add(foreignProvider);
    first ||= foreignProvider;
  }
  if (foreignProvider?.isRabby)
    for (const key of Object.keys(ourProvider))
      Object.defineProperty(ourProvider, key, { configurable: false });
}
export const hasOtherProviders = () => providers.size > 0;
export const getFirstOtherProvider = () => first;
export const onBeforeAssignToWindow = handleForeignProvider;
