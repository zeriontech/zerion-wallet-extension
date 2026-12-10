let cached: Promise<boolean> | null = null;

export function isApplePaySupported(): Promise<boolean> {
  return cached ??= (async () => {
    try {
      if (typeof PaymentRequest === 'undefined') return false;
      return await new PaymentRequest([{ supportedMethods: 'https://apple.com/apple-pay' }], {
        total: { label: 'Total', amount: { currency: 'USD', value: '1.00' } },
      }).canMakePayment();
    } catch { return false; }
  })();
}
