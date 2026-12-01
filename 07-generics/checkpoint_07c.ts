/**
 * ✦ CHECKPOINT 7c — Generics, expert (bonus)
 *
 * Five independent parts. Each one is a generics idea that separates
 * "can use generics" from "can design with them". Fewer signatures are
 * given here than in 7 and 7b: designing the type parameters is the work.
 * Read the tests. They are the full spec.
 *
 * Rules: no `any` in your final code. One `as` is allowed, in Part 5
 * only, if you can explain why the compiler needs it.
 *
 * Check: npm test -- 07 -t "7c"
 */

// ── Part 1 · Variance ────────────────────────────────────────────────
// Lesson: "Covariance and contravariance", "Bivariance: … method
// shorthand", "Invariance and `in` / `out` annotations".
//
// Source<T>: something you READ a T from:    { read: () => T }
// Sink<T>:   something you WRITE a T into:   { write: (value: T) => void }
// Declare each with the variance annotation that matches its direction.
// Then the compiler enforces it:
//   Source<Dog> fits where Source<Animal> is expected (not the reverse)
//   Sink<Animal> fits where Sink<Dog> is expected   (not the reverse)
// Trap: one way of writing `write` quietly makes Sink bivariant.
export type Source<out T> = { read: () => T; };
export type Sink<in T> = { write: (value: T) => void; };

// mapSource(source, fn): a Source of fn's results. It must be LAZY:
// nothing is read until someone calls .read() on the result.
//   mapSource(numbers, n => `#${n}`) -> Source<string>
export function mapSource<A, B>(
  source: Source<A>,
  fn: (item: A) => B
): Source<B> {
  return {
    read: () => fn(source.read())
  };
}

// contramapSink(sink, fn): adapt a sink to accept a DIFFERENT input
// type. fn converts the new input into what the old sink accepts.
//   contramapSink(stringSink, (d: Dog) => d.name) -> Sink<Dog>
// Ask yourself: which way does fn point, and why is it the reverse of
// mapSource?
export function contramapSink<A, B>(
  sink: Sink<A>,
  fn: (value: B) => A
): Sink<B> {
  return {
    write: (value) => sink.write(fn(value))
  };
}

// ── Part 2 · Constructors as values ─────────────────────────────────
// Lesson: "Generics are erased — `T` is not a value".
//
// construct(Ctor, ...args): `new Ctor(...args)`. The args must be checked
// against the constructor's own parameter list:
//   construct(Point, 1, 2)     -> Point
//   construct(Point, 1, 'two') -> compile error
//   construct(Empty)           -> Empty
// Hint: you need TWO type parameters. One of them is a tuple.
export function construct<
  TInstance,
  TArgs extends unknown[]
>(
  Ctor: new (...args: TArgs) => TInstance,
  ...args: TArgs
): TInstance {
  return new Ctor(...args);
}

// ── Part 3 · const type parameters ──────────────────────────────────
// Lesson: "Literals: kept when `T` is returned bare, widened inside
// structures".
//
// defineConfig(obj): return the same object FROZEN (Object.freeze), typed
// with every literal kept and every property readonly. The caller writes
// no `as const`:
//   defineConfig({ env: 'prod', port: 8080, tags: ['a', 'b'] })
//     -> { readonly env: 'prod'; readonly port: 8080;
//          readonly tags: readonly ['a', 'b'] }
// Only objects are accepted: defineConfig('prod') is a compile error.
export function defineConfig<const T extends Record<string, unknown>>(config: T): T {
  return Object.freeze(config);
}

// ── Part 4 · Recursive generic types ────────────────────────────────
// Lesson: "Recursive generic types".
//
// Tree<T>: { value: T; children: Tree<T>[] }
export type Tree<T> = {
  value: T;
  children: Tree<T>[];
};

// mapTree(tree, fn): same shape, every value transformed. fn also gets
// the node's depth (root = 0). Don't mutate the input tree.
//   mapTree(numberTree, (n, depth) => ...) -> Tree<string>
export function mapTree<A, B>(
  tree: Tree<A>,
  fn: (item: A, depth: number) => B,
  depth = 0
): Tree<B> {
  const out: Tree<B> = {
    value: fn(tree.value, depth),
    children: tree.children.map((child) => mapTree(child, fn, depth + 1))
  };

  return out;
}

// flattenTree(tree): every value, depth-first, parent before children.
//   1 ─┬─ 2 ── 4
//      └─ 3          -> [1, 2, 4, 3]
export function flattenTree<T>(tree: Tree<T>): T[] {
  const out: T[] = [tree.value];
  for (const child of tree.children) {
    out.push(...flattenTree(child));
  }
  return out;
}

// ── Part 5 · A registry whose type grows ────────────────────────────
// Lesson: "Generic classes", "`keyof T` and `T[K]`".
//
// An immutable, typed key-value registry. Its type parameter records
// EVERY key registered so far, and the type grows with each call:
//   const reg = Registry.create()          // knows no keys
//     .register('port', 8080)              // knows { port: number }
//     .register('host', 'localhost')       // ... & { host: string }
//   reg.get('port')  -> number
//   reg.get('nope')  -> compile error
//   reg.keys()       -> ['port', 'host']   (registration order)
// register() returns a NEW registry and never changes the old one.
// The constructor is private: Registry.create() is the only way in.
//
// Think about it: what does the type parameter of `Registry.create()`'s
// result look like, given it has no keys yet? And how does register()
// describe "the old keys PLUS this one"?
export class Registry<S extends object> {
  private constructor(private readonly entries: S) { }
  static create(): Registry<Record<never, never>> {
    return new Registry({});
  }

  register<K extends string, V>(
    key: K,
    value: V
  ): Registry<S & Record<K, V>> {
    const added = { [key]: value } as Record<K, V>;
    return new Registry({ ...this.entries, ...added });
  }

  get<K extends keyof S>(key: K): S[K] {
    return this.entries[key];
  }

  keys(): string[] {
    return Object.keys(this.entries);
  }
}
