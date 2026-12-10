type Versioned = { version: number };
export type Upgrades<T extends Versioned> = Record<number, (entry: T) => T>;
export function upgradeRecord<T extends Versioned>(entry: T, upgrades: Upgrades<T>): T {
  let result = entry;
  for (;;) {
    const current = result.version || 1;
    const upgrade = upgrades[current + 1];
    if (!upgrade) return result;
    if ((!result.version && current !== 1) || (result.version && result.version !== current)) throw new Error(`Unexpected version provided. Expected: ${current}, received: ${result.version}`);
    result = upgrade(result);
  }
}
