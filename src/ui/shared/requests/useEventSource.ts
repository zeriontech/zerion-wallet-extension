import { EventSource, type ErrorEvent } from 'eventsource';
import { useEffect, useRef } from 'react';
import { Store } from 'src/shared/store/store';
import { useStore } from 'src/shared/store/useStore';
import { QuotesError } from './QuotesError';
import { parseQuoteErrorDetailsFromText, type QuoteErrorDetails } from './quoteErrorDetails';

type State<T> = { value: T | null; nextValue: T | null; done: boolean; error: QuotesError | null; isLoading: boolean };
interface Options<T> {
  enabled?: boolean;
  mapResponse?: (response: unknown) => T;
  mergeResponse?: (current: T | null, next: T | null) => T | null;
  headers?: HeadersInit;
  eventCodeToMessage?: Record<number, string>;
  onError?: (params: { parsedError: QuotesError; rawEvent: ErrorEvent; requestUrl: URL }) => void;
}

export class EventSourceStore<T> extends Store<State<T>> {
  source: EventSource | null = null;
  url: string | null;
  options: Options<T>;
  private details: QuoteErrorDetails | null = null;

  constructor(url: string | null, options: Options<T> = {}) {
    super({ value: null, nextValue: null, done: false, error: null, isLoading: Boolean(url) });
    this.url = url;
    this.options = options;
    this.connect();
  }
  private connect() {
    this.setState((state) => ({ ...state, error: null, isLoading: Boolean(this.url) }));
    if (!this.url) return;
    this.source = new EventSource(this.url, {
      fetch: async (input, init) => {
        const response = await fetch(input, { ...init, headers: { ...init.headers, ...this.options.headers } });
        if (!response.ok) this.details = await response.clone().text().then(parseQuoteErrorDetailsFromText, () => null);
        return response;
      },
    });
    this.source.addEventListener('message', this.handleUpdate);
    this.source.addEventListener('update', this.handleUpdate);
    this.source.addEventListener('end', this.handleEnd);
    this.source.addEventListener('error', this.handleError);
    this.source.addEventListener('exception', this.handleException);
  }
  private handleUpdate = (event: MessageEvent) => {
    try {
      const parsed = JSON.parse(event.data) as unknown;
      const next = this.options.mapResponse ? this.options.mapResponse(parsed) : parsed as T;
      const value = this.getState().done && this.options.mergeResponse ? this.options.mergeResponse(this.getState().value, next) : next;
      this.setState((state) => ({ ...state, value, nextValue: next }));
    } catch (reason) { this.fail({ ...event, message: reason instanceof SyntaxError ? "Couldn't parse API response" : String(reason), code: 500 } as ErrorEvent); }
  };
  private handleEnd = () => { this.setState((state) => ({ ...state, value: state.nextValue, nextValue: null, done: true, isLoading: false })); this.close(); };
  private handleError = (event: ErrorEvent) => this.fail(event);
  private handleException = (event: ErrorEvent | MessageEvent) => {
    if ('data' in event && event.data) {
      const details = parseQuoteErrorDetailsFromText(event.data) ?? { title: null, detail: event.data, dappName: null, dappUrl: null };
      this.fail({ ...event, message: details.detail ?? details.title ?? event.data, code: 500 } as ErrorEvent, details);
    } else this.fail(event as ErrorEvent);
  };
  private fail(event: ErrorEvent, details = this.details) {
    const messages = this.options.eventCodeToMessage ?? { 500: 'Internal Server Error', 503: 'Service Unavailable' };
    const error = new QuotesError(messages[event.code] || event.message || 'Server Error', event.code || 500, details);
    this.setState((state) => ({ ...state, error, isLoading: false }));
    this.close();
    if (this.url) this.options.onError?.({ parsedError: error, rawEvent: event, requestUrl: new URL(this.url) });
  }
  updateEventSource(url: string | null, options: Options<T> = {}) { this.close(); this.url = url; this.options = options; this.details = null; this.connect(); }
  clear() { this.setState((state) => ({ ...state, value: null, done: false })); }
  close = () => { this.source?.close(); this.source = null; };
}

export function useEventSource<T>(key: string, url: string | null, options: Options<T> = {}) {
  const store = useRef<EventSourceStore<T>>();
  const previousKey = useRef(key);
  if (!store.current) store.current = new EventSourceStore<T>(null);
  if (previousKey.current !== key) { store.current.clear(); previousKey.current = key; }
  const enabled = options.enabled ?? true;
  useEffect(() => { store.current!.updateEventSource(enabled ? url : null, options); return store.current!.close; }, [key, enabled]);
  return useStore(store.current);
}
