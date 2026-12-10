export type CurrencyType = 'fiat' | 'crypto';
export interface CurrencyConfig {
  name: string;
  code: string;
  symbol: string;
  type: CurrencyType;
  options: Intl.NumberFormatOptions | { default: Intl.NumberFormatOptions | null; lessThanOne: Intl.NumberFormatOptions | null } | null;
  modifyParts?: (parts: Intl.NumberFormatPart[]) => Intl.NumberFormatPart[];
}
const cryptoCurrency = (name: string, code: string, symbol: string): CurrencyConfig => ({
  name, code, symbol, type: 'crypto',
  options: { default: { maximumFractionDigits: 4 }, lessThanOne: { maximumFractionDigits: 6 } },
  modifyParts: (parts) => parts.filter(({ type }) => type !== 'literal').map((part) => part.type === 'currency' ? { ...part, value: symbol } : part),
});
const fiat = (name: string, code: string, symbol: string, options: Intl.NumberFormatOptions | null = null): CurrencyConfig => ({ name, code, symbol, type: 'fiat', options });
export const CURRENCIES: Record<string, CurrencyConfig> = {
  usd: fiat('US Dollar', 'usd', '$'), eth: cryptoCurrency('Ether', 'eth', 'Ξ'), btc: cryptoCurrency('Bitcoin', 'btc', '₿'), eur: fiat('Euro', 'eur', '€'),
  gbp: fiat('British Pound', 'gbp', '£'), cny: fiat('Chinese Yuan', 'cny', '¥'), rub: fiat('Russian Ruble', 'rub', '₽', { currencyDisplay: 'narrowSymbol' }),
  krw: fiat('South Korean Won', 'krw', '₩', { minimumFractionDigits: 0, maximumFractionDigits: 0 }), aud: fiat('Australian Dollar', 'aud', '$'),
  inr: fiat('Indian Rupee', 'inr', '₹'), jpy: fiat('Japanese Yen', 'jpy', '¥'), try: fiat('Turkish Lira', 'try', '₺', { currencyDisplay: 'narrowSymbol' }),
  cad: fiat('Canadian Dollar', 'cad', '$'), nzd: fiat('New Zealand Dollar', 'nzd', '$'), zar: fiat('South African Rand', 'zar', 'R', { currencyDisplay: 'narrowSymbol' }),
  idr: fiat('Indonesian Rupiah', 'idr', 'Rp', { minimumFractionDigits: 0, maximumFractionDigits: 0, currencyDisplay: 'narrowSymbol' }),
  brl: fiat('Brazilian Real', 'brl', 'R$', { currencyDisplay: 'narrowSymbol' }), thb: fiat('Thai Baht', 'thb', '฿', { currencyDisplay: 'narrowSymbol' }),
  php: fiat('Philippine Peso', 'php', '₱', { currencyDisplay: 'narrowSymbol' }), ngn: fiat('Nigerian Naira', 'ngn', '₦', { minimumFractionDigits: 0, maximumFractionDigits: 0, currencyDisplay: 'narrowSymbol' }),
  chf: fiat('Swiss Franc', 'chf', '₣', { currencyDisplay: 'narrowSymbol' }),
};
export function resolveOptions(value: number, config: CurrencyConfig | null, runtime: Intl.NumberFormatOptions | null) {
  const configured = config?.options && 'lessThanOne' in config.options ? (Math.abs(value) < 1 ? config.options.lessThanOne : config.options.default) : config?.options;
  return runtime ? { ...configured, ...runtime } : configured ?? null;
}
export const FIAT_CURRENCIES = Object.values(CURRENCIES).filter(({ type }) => type === 'fiat');
export const toFiatCurrencyCode = (currency: string) => CURRENCIES[currency]?.type === 'fiat' ? currency : 'usd';
