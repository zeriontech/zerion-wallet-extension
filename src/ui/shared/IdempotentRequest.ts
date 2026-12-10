export class IdempotentRequest {
  private active = new Map<string, Promise<unknown>>();
  request<T>(key: string, callback: () => Promise<T>): Promise<T> {
    let task = this.active.get(key) as Promise<T> | undefined;
    if (!task) {
      task = callback();
      this.active.set(key, task);
      task.then(() => this.active.delete(key));
    }
    return task;
  }
}
