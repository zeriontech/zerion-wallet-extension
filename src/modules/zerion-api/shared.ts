import ky, { type Options as KyOptions } from 'ky';
import { platform } from '../../shared/analytics/platform';
import { version } from '../../shared/packageVersion';

export type NetworksSource = 'mainnet' | 'testnet';
export interface BackendSourceParams { source: NetworksSource }
export type Options = { headers?: Record<string, string | undefined> };
export type ClientOptions = Options & BackendSourceParams;
export const CLIENT_DEFAULTS: ClientOptions = { source: 'mainnet' };
export const createHeaders = (options: Options) => ({ 'X-Request-Id': crypto.randomUUID(), 'Zerion-Client-Type': platform, 'Zerion-Client-Version': version, 'Content-Type': 'application/json', ...options.headers });
type UrlInput = ({ endpoint: string } & Partial<BackendSourceParams>) | { url: string | URL };
const resolveUrl = (value: UrlInput) => 'url' in value ? value.url : new URL(value.endpoint, value.source === 'testnet' ? 'https://testnet-api.zerion.io/' : 'https://api.zerion.io/');
export class ZerionHttpClient {
  static get<T>(options: UrlInput & Options, kyOptions: KyOptions) { return ky.get(resolveUrl(options), { headers: createHeaders(options), credentials: 'include', ...kyOptions }).json<T>(); }
  static post<T>(options: UrlInput & Options & { body: BodyInit }, kyOptions: KyOptions) { return ky.post(resolveUrl(options), { body: options.body, headers: createHeaders(options), credentials: 'include', ...kyOptions }).json<T>(); }
}
