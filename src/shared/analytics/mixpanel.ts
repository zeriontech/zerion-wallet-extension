let userProperties: Record<string, unknown> = {};
export async function mixpanelTrack(event: string, values: Record<string, unknown>) {
  if (process.env.NODE_ENV === 'production') await fetch('https://api-eu.mixpanel.com/track?ip=1', { method: 'POST', body: JSON.stringify([{ event, properties: values }]), headers: { 'content-type': 'application/json' } });
}
export async function mixpanelIdentify(account: unknown) { userProperties = { ...userProperties, account }; }
export async function mixpanelSetUserProperties(values: Record<string, unknown>) { Object.assign(userProperties, values); }
