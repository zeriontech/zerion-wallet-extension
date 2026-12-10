import type { ConfigPlugin } from './ConfigPlugin';

const pending: Record<string, Promise<void>> = {};
const plugins: ConfigPlugin[] = [];

export let isReady = false;

export function registerPromise(key: string, promise: Promise<void>) {
  pending[key] = promise;
}

export function registerConfigPlugin(plugin: ConfigPlugin) {
  plugins.push(plugin);
}

export function ready() {
  return Promise.all(Object.values(pending));
}

export async function activatePlugins() {
  if (!plugins.length) isReady = true;
  plugins.forEach((plugin) => plugin.onRegister());
  plugins.forEach((plugin) => plugin.initialize());
  await ready();
  isReady = true;
}

export function get(key: string) {
  if (!isReady) {
    throw new Error('You are trying to read value from config before it has initialized');
  }
  for (const plugin of plugins) {
    const result = plugin.get(key);
    if (result) return result.value;
  }
  return undefined;
}
