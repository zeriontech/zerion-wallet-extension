const platforms = ['chrome','firefox'] as const;
export type Platform = typeof platforms[number];
export function ensureSupportedPlatform(platform: string): asserts platform is Platform { if (!(platforms as readonly string[]).includes(platform)) throw new Error(`Unsupported platform: ${platform}`); }
