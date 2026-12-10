import { firebase } from './plugins/firebase';
import {
  activatePlugins,
  get,
  registerConfigPlugin,
} from './pluginSystem';
import type { RemoteConfig } from './types';

export type { RemoteConfig };

registerConfigPlugin(firebase);

export function initialize() {
  return activatePlugins();
}

export function getRemoteConfigValue(key: keyof RemoteConfig) {
  return get(key);
}
