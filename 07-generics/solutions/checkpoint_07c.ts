// Reference solution — checkpoint 7c (expert)
// Line-by-line walkthrough: see checkpoint_07c.md next to this file.

// ── Part 1 · Variance ───────────────────────────────────────────────
// `out T`: T only comes OUT (return value) → covariant.
// `in T`:  T only goes IN (parameter)      → contravariant.
// `write` is a PROPERTY holding a function, not method shorthand
// (`write(value: T): void`), because methods are checked bivariantly.
export type Source<out T> = { read: () => T };
export type Sink<in T> = { write: (value: T) => void };

// fn points A → B, the same way data flows out of a Source.
export function mapSource<A, B>(
  source: Source<A>,
  fn: (value: A) => B,
): Source<B> {
  // Lazy: source.read() runs only when the NEW source's read() is called.
  return { read: () => fn(source.read()) };
}

// fn points B → A, the reverse of mapSource: convert the new input
// into what the old sink already accepts.
export function contramapSink<A, B>(
  sink: Sink<A>,
  fn: (value: B) => A,
): Sink<B> {
  // `value` is contextually typed as B from the return type Sink<B>.
  return { write: (value) => sink.write(fn(value)) };
}

// ── Part 2 · Constructors as values ─────────────────────────────────
// `new (...args: A) => T` is a construct signature. A is inferred as a
// TUPLE from the constructor's parameter list; `...args: A` then forces
// the call's arguments to match it. T is whatever the constructor builds.
export function construct<A extends unknown[], T>(
  Ctor: new (...args: A) => T,
  ...args: A
): T {
  return new Ctor(...args);
}

// ── Part 3 · const type parameters ──────────────────────────────────
// `const T` infers T as if the caller wrote `as const`: literals kept,
// arrays become readonly tuples, properties readonly.
// `extends Record<string, unknown>` rejects non-objects like 'prod'.
export function defineConfig<const T extends Record<string, unknown>>(
  config: T,
): T {
  // Object.freeze returns Readonly<T>, which is assignable to T.
  return Object.freeze(config);
}

// ── Part 4 · Recursive generic types ────────────────────────────────
// A type alias may refer to itself inside an object type.
// A leaf is a node with `children: []`.
export type Tree<T> = { value: T; children: Tree<T>[] };

// T = input value type, U = output value type.
// `depth = 0` is a defaulted parameter callers never pass; the recursion
// uses it to count levels. A new object is built per node, so the input
// tree is never mutated.
export function mapTree<T, U>(
  tree: Tree<T>,
  fn: (value: T, depth: number) => U,
  depth = 0,
): Tree<U> {
  return {
    value: fn(tree.value, depth),
    children: tree.children.map((child) => mapTree(child, fn, depth + 1)),
  };
}

// Depth-first, parent before children: own value, then each child's
// whole flattened subtree in order.
export function flattenTree<T>(tree: Tree<T>): T[] {
  const out: T[] = [tree.value];
  for (const child of tree.children) out.push(...flattenTree(child));
  return out;
}

// ── Part 5 · A registry whose type grows ────────────────────────────
// S = the shape of everything registered so far.
export class Registry<S extends object> {
  // Private constructor: `new Registry()` is illegal outside the class.
  // Parameter property declares and assigns `entries` in one go.
  private constructor(private readonly entries: S) {}

  // No keys yet → Record<never, never>, an object type with zero keys.
  static create(): Registry<Record<never, never>> {
    return new Registry({});
  }

  // K extends string keeps the literal ('port', not string).
  // Return type S & Record<K, V> = "old keys PLUS this one".
  register<K extends string, V>(key: K, value: V): Registry<S & Record<K, V>> {
    // The one allowed `as`: with a generic key, `{ [key]: value }` is typed
    // `{ [x: string]: V }`, losing the link to K. We know it has exactly K.
    const added = { [key]: value } as Record<K, V>;
    // Spread into a NEW object: the old registry is never changed.
    return new Registry({ ...this.entries, ...added });
  }

  // keyof S allows only registered keys; S[K] gives that key's value type.
  get<K extends keyof S>(key: K): S[K] {
    return this.entries[key];
  }

  // Object spread preserves insertion order → registration order.
  keys(): string[] {
    return Object.keys(this.entries);
  }
}
