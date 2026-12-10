export function assertProp<T extends object, K extends keyof T>(
  object: T,
  property: K,
): asserts object is T & { [P in K]-?: NonNullable<T[P]> } {
  if (!(property in object) || object[property] == null) throw new Error(`Missing property: ${String(property)}`);
}
