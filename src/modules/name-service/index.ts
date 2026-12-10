export async function lookupAddressNames(_address: string): Promise<string[]> { return []; }
export async function lookupAddressName(address: string) { return (await lookupAddressNames(address))[0] || null; }
export async function resolveDomain(_domain: string): Promise<string | null> { return null; }
