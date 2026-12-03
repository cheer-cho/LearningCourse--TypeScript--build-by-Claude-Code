# 08 — Why `T[number]` works: indexing with a key *type*

Demo: `npm run playground ex01__index-by-number`

Prompted by ex01: `type Color = (typeof COLORS)[number]`.

At runtime, `COLORS[0]` uses a key **value**: one number, one element.

At the type level, `T[K]` uses a key **type**. A type can stand for
many values at once. So one lookup can hit many slots.

`number` is the type of *every* number. So `T[number]` means "the
element at any numeric index", which is all of them.

```mermaid
flowchart LR
    K["key type"] --> L1["0"]
    K --> L2["0 | 1"]
    K --> L3["number"]
    L1 --> R1["'red'"]
    L2 --> R2["'red' | 'green'"]
    L3 --> R3["'red' | 'green' | 'blue'"]
```

*Caption: the result is as wide as the key. One literal key gives one
element. A union of keys gives a union. `number` covers every index, so
it gives every element.*

## A union key = one lookup per member

TypeScript splits a union key and looks each member up, then joins the
answers with `|`.

```mermaid
flowchart TD
    Q["Colors[0 | 1 | 2]"] --> A["Colors[0] → 'red'"]
    Q --> B["Colors[1] → 'green'"]
    Q --> C["Colors[2] → 'blue'"]
    A --> U["'red' | 'green' | 'blue'"]
    B --> U
    C --> U
```

*Caption: `Colors[number]` gives the same answer as writing every index
by hand, without having to know the length.*

## Why `number` is a legal key at all

Every array type has a **numeric index signature**: `Array<T>` declares
`[n: number]: T`. Indexing with `number` reads that signature. A tuple
is an array too, so it has one. Its type is the union of its elements.

## Objects with numeric keys: no signature, so no `[number]`

`{ 0: 1, 1: 'xyz' }` has two **named** keys that happen to be numbers.
It has no `[n: number]` signature. So `Point[number]` fails with TS2537.

Name the keys instead. Write them by hand, or pull them out of `keyof`
with `& number`. Intersecting with `number` keeps only the numeric keys.

```mermaid
flowchart LR
    KO["keyof Point<br/>0 | 1 | 'x' | 'y' | 'label'"] -- "& number" --> NK["0 | 1"]
    NK -- "Point[ … ]" --> R["1 | 'xyz'"]
    PN["Point[number]"] -.-> E["❌ TS2537<br/>no number index signature"]
```

*Caption: an array says "any number is a key". An object only lists its
keys. To index an object, use keys it actually has.*

## Adding `[n: number]: T` yourself

A signature is **type** syntax. It can't go inside the object literal
(that's TS1005). Declare it on a type, then annotate the variable.

| Attempt | Result |
| --- | --- |
| `{ [n: number]: 1, x: 0 }` (in the value) | ❌ TS1005, syntax error |
| `const p: PointWithSig = { … }` | ✅ `PointWithSig[number]` is `1 \| 'xyz'` |
| `{ … } as const satisfies { [n: number]: … }` | ❌ TS2353 on `x`: excess property. Even with no error, `satisfies` only checks the value; `typeof p` still has no signature |

Gotchas:

- The annotation wins over `as const`. You now write every property
  type by hand. That duplication is the cost.
- The signature says **every** number is a key. `point2[5]` type-checks.
  With `noUncheckedIndexedAccess` (on in this course) it is
  `1 | 'xyz' | undefined`. Without that flag TS says `1 | 'xyz'`, and that's
  wrong: the runtime value is `undefined`.
- Every numeric key must match the signature's type. Adding `2: 'nope'`
  fails with TS2322.
- A `[k: string]` signature is stricter. It covers **all** keys, so `label`
  must match too (TS2411).

## Comparison

| You write | Key is | Result |
| --- | --- | --- |
| `Colors[0]` | one literal | `'red'` |
| `Colors[0 \| 1]` | a union of literals | `'red' \| 'green'` |
| `Colors[number]` | every numeric key | `'red' \| 'green' \| 'blue'` |
| `string[][number]` | every numeric key | `string` |
| `Record<string, number>[string]` | every string key | `number` |
| `Colors[3]` | a key that isn't there | ❌ TS2493 |
| `Point[number]` | every number (no signature) | ❌ TS2537 |
| `Point[keyof Point & number]` | the numeric keys it has | `1 \| 'xyz'` |

## Gotchas

- Without `as const`, `COLORS` is `string[]`, so `[number]` gives plain
  `string`. The literals are already lost before you index.
- `[number]` is type syntax only. `COLORS[number]` in runtime code is a
  mistake; you need the `typeof` to switch to the type world first.
- The parentheses in `(typeof COLORS)[number]` are optional but
  clearer. `typeof COLORS[number]` parses the same way.
