export async function prepareGaParams(name: string, params: Record<string, unknown>) { return { name, params }; }
export async function gaCollect(name: string, params: Record<string, unknown>) { const body = await prepareGaParams(name, params); if (process.env.NODE_ENV === 'production') await fetch('https://www.google-analytics.com/mp/collect', { method: 'POST', body: JSON.stringify(body) }); }
