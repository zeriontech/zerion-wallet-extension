export class Disposable {
  private callbacks: (() => void)[] = [];
  add(callback: () => void) {
    this.callbacks.push(callback);
    return callback;
  }
  dispose() {
    for (const callback of this.callbacks.splice(0)) callback();
  }
}
