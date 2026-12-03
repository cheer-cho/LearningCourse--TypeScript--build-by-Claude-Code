# 08 — Reading the hover `typeof Cart = { new (): Cart }`

Demo: `npm run playground lesson__typeof-cart-ctor`

This expands the `typeof` — a type from a value section of
`08-type-system-deep-dive/LESSON.md`. Module 06 met the same idea with
`Robot`: [`lesson__typeof-class-static-vs-instance.md`](../06-classes/lesson__typeof-class-static-vs-instance.md).

`class Cart { … }` makes two things with one name. A **value**: the
constructor function. A **type**: the objects it builds.

`typeof Cart` asks for the type of the value. The value is a constructor,
so the hover shows a constructor type: `{ new (): Cart }`.

Read `new (): Cart` like a function type with `new` in front. "Call me
with `new`, pass nothing, get a `Cart` back."

```mermaid
flowchart LR
    D["class Cart { items: string[] = [] }"] --> V["value: Cart<br/>the constructor function"]
    D --> T["type: Cart<br/>{ items: string[] }"]
    V -- "typeof" --> CT["typeof Cart<br/>{ new (): Cart }"]
    CT -- "new ()" --> T
```

*Caption: one declaration, two sides. `typeof` turns the value side into
a type; its `new ()` signature points back at the instance type.*

## Taking the hover apart

| Piece | Means |
| --- | --- |
| `{ … }` | an object type (a function is an object) |
| `new` | a **construct** signature: must be called with `new` |
| `()` | the constructor takes no arguments (`Cart` has none) |
| `: Cart` | what `new` returns: the **instance** type |

`new () => Cart` is the short spelling of `{ new (): Cart }`. It is the
same as `() => Cart` versus `{ (): Cart }` for plain functions.

## What the run shows

| Line | Output | What it proves |
| --- | --- | --- |
| `new ctor().items` | `[ 'apple' ]` | `new` on the ctor type builds a `Cart` |
| `ctor === Cart` | `true` ×3 | `typeof Cart`, `new () => Cart`, `{ new (): Cart }` all accept the class |
| `typeof ctor` / `typeof cart` | `function` / `object` | runtime agrees: ctor is a function, instance is an object |
| `new Basket via CartCtor` | `[ 'pear' ]` | structural: a different class fits if `new` builds a Cart shape |
| `LimitedCart.max via ctor` | `3` | statics live on the ctor type |
| `const wrong: CartCtor = cart` | ❌ TS2741 | an instance is not a constructor |
| `ctor()` | ❌ TS2348, 💥 at runtime | a construct signature needs `new` |

## `Cart` vs `typeof Cart`

| | `Cart` | `typeof Cart` |
| --- | --- | --- |
| Names | an instance | the constructor (the class value) |
| Has | `items` | `new (): Cart`, `prototype`, any statics |
| Example value | `new Cart()` | `Cart` |
| Use it when | you hold a cart | you hold the class and will `new` it later |
| Get the other | `typeof` needs a value | `InstanceType<typeof Cart>` |

## Gotchas

- The hover hides `prototype`. It's still there: the TS2741 message says
  "Property 'prototype' is missing in type 'Cart'".
- Add a static (`static max = 3`) and it joins `typeof Cart`, not `Cart`.
- `typeof Cart` is structural. `Basket` fits it because `new Basket()`
  has `items: string[]` too.
- Need "any class with this constructor"? Write the construct signature
  yourself: `new () => Cart`. See
  [`lesson__construct-signatures-class-as-value.md`](../06-classes/lesson__construct-signatures-class-as-value.md).
