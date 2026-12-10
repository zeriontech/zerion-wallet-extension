export default function memoizeOne<Args extends unknown[], Result>(
  fn: (...args: Args) => Result,
  equals: (a: unknown, b: unknown) => boolean = Object.is,
) {
  let called = false;
  let previous: Args;
  let result: Result;
  return (...args: Args) => {
    if (!called || args.length !== previous.length || args.some((value, i) => !equals(value, previous[i]))) {
      called = true;
      previous = args;
      result = fn(...args);
    }
    return result;
  };
}
