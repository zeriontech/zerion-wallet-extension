export function createSerialQueue() {
  let queue = Promise.resolve<unknown>(undefined);
  return <T>(task: () => Promise<T>) => {
    const result = queue.then(task, task);
    queue = result.catch(() => undefined);
    return result;
  };
}
