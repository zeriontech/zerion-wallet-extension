/**
 * Project-wide entry point for immer.
 *
 * `produce` freezes its result at runtime, so the value it returns is typed
 * `Readonly<T>`: assigning to, or deleting, a property of it is a compile-time
 * error instead of a runtime "Cannot assign to read only property" crash.
 *
 * Import immer through this module, not `'immer'` directly (enforced by the
 * `no-restricted-imports` lint rule).
 */
import { produce as produceBase, type Draft } from 'immer';

export * from 'immer';

/**
 * Array-rooted state (transaction lists, form rows) is replaced wholesale by
 * its setter, so only object roots need the readonly type.
 */
type Produced<T> = T extends readonly unknown[] ? T : Readonly<T>;

export function produce<T>(base: T, recipe: (draft: Draft<T>) => void): Produced<T> {
  return produceBase(base, recipe) as unknown as Produced<T>;
}
