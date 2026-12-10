export interface ChannelContext { origin?: string; tabId?: number }
export interface PrivateChannelContext extends ChannelContext { origin: string }
