# What is `construct(Ctor, ...args)` for?

Demo: `npm run playground cp__construct`

This is for checkpoint 7c, Part 2. The function itself is tiny: it calls
`new Ctor(...args)`. All the work is in the **signature**.

## The idea in one sentence

You hand over a **class**, not an object. The function builds the
object for you.

Same pattern as Part 1's sinks: the caller provides a piece (the class),
and the generic function only connects the pieces.

## Where this shows up for real

```mermaid
flowchart LR
    C["a class<br/>(Point, User, Map...)"] --> R["plugin registry<br/>pick class by name, build it"]
    C --> F["test fixtures<br/>make 3 of these"]
    C --> D["DI container / ORM<br/>getRepository(User)"]
    C --> K["construct(Ctor, ...args)<br/>the general version"]
```

*Caption: whenever code must build objects it doesn't know about in
advance, you pass it the class. The `new` happens later, somewhere else.*

## The two things the signature must remember

```mermaid
flowchart TD
    CT["Ctor: Point<br/>constructor(x: number, y: number)"] --> T["what new gives back<br/>Point"]
    CT --> A["what new needs<br/>[x: number, y: number]  (a tuple)"]
    T --> RET["return type of construct"]
    A --> ARGS["type of ...args"]
```

*Caption: one class carries two facts. The return type is one type
parameter. The argument list (a tuple) is the other. Capture both from
`Ctor`, and reuse each one where it belongs.*

| Call | Instance type (1st type param) | Args tuple (2nd type param) | Result |
|---|---|---|---|
| `construct(Point, 1, 2)` | `Point` | `[x: number, y: number]` | `Point` ✅ |
| `construct(Point, 1, 'two')` | `Point` | `[x: number, y: number]` | ❌ `'two'` isn't a number |
| `construct(Empty)` | `Empty` | `[]` | `Empty` ✅ |
| `construct(Map<string, number>)` | `Map<string, number>` | (Map's own args) | `Map<string, number>` ✅ |

## Loose vs linked

| Version | Return type right? | Bad args caught? | Why |
|---|---|---|---|
| `Ctor: new (...args: any[]) => T, ...args: any[]` | ✅ | ❌ | only `T` is captured; args are a free-for-all |
| two type params, args tied to `Ctor` | ✅ | ✅ | the args tuple is captured once and reused |

## Gotchas

- `new () => T` (the lesson's version) takes **no** arguments. Part 2
  is that idea plus a parameter list.
- A rest parameter can be typed with a tuple: `...args: SomeTuple`.
  That's the bridge between "the constructor's parameter tuple" and
  "what the caller types after `Ctor`".
- `ConstructorParameters<typeof Point>` shows you the tuple, but you don't
  need it. A type parameter can capture the tuple directly.
