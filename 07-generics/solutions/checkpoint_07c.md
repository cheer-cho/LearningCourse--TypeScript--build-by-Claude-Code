# Checkpoint 7c: annotated solution

The code is in [checkpoint_07c.ts](checkpoint_07c.ts). This file explains
every line. Check it with `npm test -- 07 -t "7c"`.

---

## Part 1 · Variance

```ts
export type Source<out T> = { read: () => T };
export type Sink<in T> = { write: (value: T) => void };
```

- **`out T`** means T only comes *out* of a Source (it's the return value).
  So Source is **covariant**: `Source<Dog>` can go where `Source<Animal>`
  is expected.
- **`in T`** means T only goes *in* to a Sink (it's a parameter). So Sink is
  **contravariant**: `Sink<Animal>` can go where `Sink<Dog>` is expected.
- **The trap:** `write: (value: T) => void` is written as a *property holding
  a function*. If you write it as a *method*, `write(value: T): void`,
  TypeScript checks it bivariantly, and `Sink<Dog>` would be accepted as a
  `Sink<Animal>`. That's unsound. The property form keeps
  `strictFunctionTypes` checking turned on.

```mermaid
flowchart LR
  subgraph Source["Source&lt;out T&gt; (covariant)"]
    SD["Source&lt;Dog&gt;"] -->|fits into| SA["Source&lt;Animal&gt;"]
  end
  subgraph Sink["Sink&lt;in T&gt; (contravariant)"]
    KA["Sink&lt;Animal&gt;"] -->|fits into| KD["Sink&lt;Dog&gt;"]
  end
```

*Caption: assignability follows the subtype arrow for Source and reverses it
for Sink.*

```ts
export function mapSource<A, B>(
  source: Source<A>,
  fn: (value: A) => B,
): Source<B> {
  return { read: () => fn(source.read()) };
}
```

- `A` is what the old source gives you. `B` is what the new one gives you.
- `fn` points **A → B**, the same direction data flows out.
- `read: () => fn(source.read())` is **lazy**. We return a function and don't
  call `source.read()` yet. Nothing runs until someone calls `.read()` on the
  result.

```ts
export function contramapSink<A, B>(
  sink: Sink<A>,
  fn: (value: B) => A,
): Sink<B> {
  return { write: (value) => sink.write(fn(value)) };
}
```

- The old sink accepts `A`. We want a new sink that accepts `B`.
- `fn` points **B → A**, the *reverse* of mapSource. You get a B, convert it
  to the A the old sink understands, then pass it on.
- `(value) => …` needs no annotation. The return type `Sink<B>` tells
  TypeScript that `value: B` (contextual typing).

| | data flows | `fn` direction | result |
|---|---|---|---|
| `mapSource` | out | `A → B` | `Source<B>` |
| `contramapSink` | in | `B → A` | `Sink<B>` |

---

## Part 2 · Constructors as values

```ts
export function construct<A extends unknown[], T>(
  Ctor: new (...args: A) => T,
  ...args: A
): T {
  return new Ctor(...args);
}
```

- `new (...args: A) => T` is a **construct signature**: "something you can
  call with `new`."
- `A extends unknown[]`: TypeScript reads `A` from the constructor's
  parameter list and infers it as a **tuple**. For `Point` that's
  `[x: number, y: number]`.
- `...args: A`: the rest arguments must match that same tuple. That's why
  `construct(Point, 1, 'two')` fails to compile.
- `T` is inferred from what the constructor builds, so
  `construct(Point, 1, 2)` returns `Point`.
- `Empty` has no parameters, so `A = []` and `construct(Empty)` works with
  no arguments.

---

## Part 3 · `const` type parameters

```ts
export function defineConfig<const T extends Record<string, unknown>>(
  config: T,
): T {
  return Object.freeze(config);
}
```

- **`const T`** asks TypeScript to infer `T` as if the caller had written
  `as const`. So `'prod'` stays `'prod'` instead of widening to `string`,
  and `['a','b']` becomes `readonly ['a','b']`. All properties become
  `readonly`.
- **`extends Record<string, unknown>`** accepts only objects.
  `defineConfig('prod')` is a compile error.
- `Object.freeze` returns `Readonly<T>`. That's assignable to `T`, which is
  already all-readonly because of `const`.
- Without `const`, you'd get `{ env: string; port: number; tags: string[] }`.
  Literals inside a structure get widened.

---

## Part 4 · Recursive generic types

```ts
export type Tree<T> = { value: T; children: Tree<T>[] };
```

- A type alias can refer to itself inside an object type. A leaf is just
  `children: []`.

```ts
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
```

- `T` is the input value type and `U` is the output. A `Tree<number>` can
  become a `Tree<string>`.
- `depth = 0` is a hidden third parameter with a default. Callers never pass
  it, and the recursion uses it to count levels.
- It builds a **new** object at every node and never assigns to `tree`, so
  the input isn't mutated.
- `.map` on `children` recurses with `depth + 1`.

```ts
export function flattenTree<T>(tree: Tree<T>): T[] {
  const out: T[] = [tree.value];
  for (const child of tree.children) out.push(...flattenTree(child));
  return out;
}
```

- It starts with the parent's value, then appends each child's whole
  flattened subtree in order. That's depth-first, parent first, so
  `[1, 2, 4, 3]`.

---

## Part 5 · A registry whose type grows

```ts
export class Registry<S extends object> {
  private constructor(private readonly entries: S) {}
```

- `S` is the **shape of everything registered so far**, for example
  `{ port: number } & { host: string }`.
- `private constructor` means `new Registry(...)` is illegal outside the
  class. `create()` is the only way in.
- `private readonly entries: S` is a parameter property: it declares and
  assigns the field in one go.

```ts
  static create(): Registry<Record<never, never>> {
    return new Registry({});
  }
```

- With no keys yet, the shape is `Record<never, never>`, an object type with
  zero keys. (`{}` would also mean "any non-nullish value", which is too
  loose.)

```ts
  register<K extends string, V>(key: K, value: V): Registry<S & Record<K, V>> {
    const added = { [key]: value } as Record<K, V>;
    return new Registry({ ...this.entries, ...added });
  }
```

- `K extends string` keeps the literal: `'port'`, not `string`.
- The return type `S & Record<K, V>` means "the old keys **plus** this one."
  This is where the type grows.
- **Why the one `as`:** when the key is a generic `K`, TypeScript types
  `{ [key]: value }` as `{ [x: string]: V }`. It loses the link to `K`. We
  know the object has exactly the key `K`, so we assert it.
- Spreading into a **new** object leaves the old registry unchanged
  (immutability).

```mermaid
flowchart LR
  C["create()<br/>Registry&lt;{}&gt;"] -->|"register('port', 8080)"| P["Registry&lt;{} & { port: number }&gt;"]
  P -->|"register('host', 'localhost')"| H["Registry&lt;… & { host: string }&gt;"]
```

*Caption: each `register` call returns a new registry whose `S` has one more
key.*

```ts
  get<K extends keyof S>(key: K): S[K] {
    return this.entries[key];
  }
```

- `keyof S` allows only registered keys, so `get('nope')` is a compile
  error.
- `S[K]` is an indexed access type, so `get('port')` returns `number`.

```ts
  keys(): string[] {
    return Object.keys(this.entries);
  }
}
```

- Object spread keeps insertion order, so you get `['port', 'host']`.

---

## Self-check

1. Why would `write(value: T): void` break Part 1's tests?
2. In `construct`, what does `A` become for `class Empty {}`?
3. Remove `const` from `defineConfig`. What type does `tags` get?
