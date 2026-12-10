type Item = {
  promise: Promise<unknown>;
  timestamp: number | null;
  status: 'fulfilled' | 'rejected' | null;
  rejectedCount: number;
  fulfilledCount: number;
  staleTime: Delay;
  retryTime: Delay;
};
type Delay = number | ((count: number, item: Item) => number);
type Options = { staleTime?: Delay; retryTime?: Delay };

export class RequestCache {
  static staleTime = 30000;
  static retryTime = 0;
  private map = new Map<string, Item>();

  async get<T>(key: string, getter: () => Promise<T>, options: Options = {}): Promise<T> {
    const previous = this.map.get(key);
    if (previous && !this.isStale(previous)) return previous.promise as Promise<T>;
    const item: Item = {
      promise: getter(),
      timestamp: null,
      status: null,
      rejectedCount: previous?.rejectedCount ?? 0,
      fulfilledCount: previous?.fulfilledCount ?? 0,
      staleTime: options.staleTime ?? previous?.staleTime ?? RequestCache.staleTime,
      retryTime: options.retryTime ?? previous?.retryTime ?? RequestCache.retryTime,
    };
    this.map.set(key, item);
    item.promise.then(() => this.settled(key, 'fulfilled'), () => this.settled(key, 'rejected'));
    return item.promise as Promise<T>;
  }

  private isStale(item: Item) {
    if (!item.timestamp) return false;
    const rejected = item.status === 'rejected';
    const option = rejected ? item.retryTime : item.staleTime;
    const count = rejected ? item.rejectedCount : item.fulfilledCount;
    const delay = typeof option === 'function' ? option(count, item) : option;
    return item.timestamp + delay < Date.now();
  }

  private settled(key: string, status: 'fulfilled' | 'rejected') {
    const item = this.map.get(key);
    if (!item) return;
    item.status = status;
    item.timestamp = Date.now();
    if (status === 'rejected') item.rejectedCount++;
    else item.fulfilledCount++;
  }
}
