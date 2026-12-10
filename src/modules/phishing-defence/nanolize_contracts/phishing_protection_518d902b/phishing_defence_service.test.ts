import { expect, test } from 'vitest';

vi.hoisted(() => {
  globalThis.chrome = {
    runtime: {
      id: 'extension-id',
      getURL(path: string) {
        return `https://extension.invalid/${path}`;
      },
    },
  } as typeof chrome;
});

import { phishingDefenceService } from '../../phishing-defence-service';

test('reports safe and absent origins without consulting external threat data', async () => {
  await expect(phishingDefenceService.checkDapp('https://extension.invalid')).resolves.toEqual({
    status: 'ok',
    isWhitelisted: false,
  });
  await expect(phishingDefenceService.checkDapp()).resolves.toEqual({
    status: 'unknown',
    isWhitelisted: false,
  });
  await expect(phishingDefenceService.checkDapp(null)).resolves.toEqual({
    status: 'unknown',
    isWhitelisted: false,
  });
  await expect(phishingDefenceService.checkDapp('')).resolves.toEqual({
    status: 'unknown',
    isWhitelisted: false,
  });
});

test('whitelists an origin across paths and retains that decision on repeated checks', async () => {
  const firstUrl = 'https://trusted.example/first';
  const sameOriginUrl = 'https://trusted.example/second?query=value';

  await expect(phishingDefenceService.getDappSecurityStatus(firstUrl)).resolves.toEqual({
    status: 'unknown',
    isWhitelisted: false,
  });

  await phishingDefenceService.ignoreDappSecurityWarning(firstUrl);

  await expect(phishingDefenceService.getDappSecurityStatus(sameOriginUrl)).resolves.toEqual({
    status: 'unknown',
    isWhitelisted: true,
  });
  await expect(phishingDefenceService.checkDapp(sameOriginUrl)).resolves.toEqual({
    status: 'unknown',
    isWhitelisted: true,
  });
  await expect(phishingDefenceService.checkDapp(firstUrl)).resolves.toEqual({
    status: 'unknown',
    isWhitelisted: true,
  });
});
