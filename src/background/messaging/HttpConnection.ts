import EventEmitter from 'events';

export class HttpConnection extends EventEmitter {
  constructor(private options: { url: string }) {
    super();
  }
  async send(request: { id?: number; method?: string }) {
    if (!request || !request.method) {
      return Promise.reject('not a request');
    }
    let payload: unknown;
    try {
      const response = await fetch(this.options.url, {
        method: 'POST',
        body: JSON.stringify(request),
        headers: { 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(20000),
      });
      payload = await response.json();
    } catch (error) {
      payload = {
        id: request.id,
        jsonrpc: '2.0',
        error: { code: -32603, message: error instanceof Error ? error.message : String(error) },
      };
    }
    this.emit('payload', payload);
    return payload;
  }
}
