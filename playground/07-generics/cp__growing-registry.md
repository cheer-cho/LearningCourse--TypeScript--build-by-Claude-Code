# A registry whose type grows

Demo: `npm run playground cp__growing-registry`

This is for checkpoint 7c, Part 5. It combines three earlier ideas:
generic classes, `keyof T` / `T[K]`, and a private constructor with a
static factory.

## What it is for

A plain `Map<string, unknown>` forgets everything. `get('port')` gives
`unknown`, and `get('prot')` (a typo) compiles fine.

The Registry fixes that. Its type parameter `S` is a **receipt**: a type
listing every key registered so far and the type of its value. `get` can
only accept keys on the receipt, and it returns the right type for each one.

Real-world cousins: typed config builders, dependency-injection
containers (`container.register('db', db).register('cache', cache)`),
query builders, and typed event-emitter setups.

## The receipt grows with each call

```mermaid
flowchart LR
    C["Registry.create()<br/>S = {}"] -- "register('port', 8080)" --> R1["new Registry<br/>S = {} & { port: number }"]
    R1 -- "register('host', 'localhost')" --> R2["new Registry<br/>S = ... & { host: string }"]
    R2 --> G1["get('port') : number ✅"]
    R2 --> G2["get('nope') : ❌ compile error"]
```

*Caption: every register() returns a NEW registry whose S is the old S
plus one key. Nothing is ever changed in place.*

## Two layers: runtime and type

```mermaid
flowchart TB
    subgraph Runtime["Runtime (what the JS does)"]
        M["a Map of key → value<br/>copied on every register()"]
    end
    subgraph Types["Type level (what TS knows)"]
        S["S = { port: number } & { host: string }"]
    end
    M -. "S describes this Map exactly" .- S
```

*Caption: the Map holds the real values. S is the type-level shadow of
that Map. Your job is to keep them in sync.*

## Why it has to be immutable

A variable's type is fixed when you declare it. Calling a method can't
change it. So `reg.register(...)` can't teach `reg` a new key. It can
only **return a new value with a bigger type**. That's why the spec
says "register() returns a NEW registry".

## Which tool does which job

| Piece | Lesson concept | Question it answers |
|---|---|---|
| `Registry<S>` | generic classes | what does this registry know? |
| `create()` | private constructor + static factory (see `cp__static-factory.md`) | what is `S` when nothing is registered? |
| `register(key, value)` | generic method, intersection `&` | how do you write "old S plus this key"? |
| `get(key)` | `K extends keyof S`, `S[K]` | which keys are allowed, and what comes back? |
| `keys()` | plain runtime | in what order were they registered? |

## Gotchas

- `keyof {}` is `never`. That's exactly what an empty registry needs:
  `get` accepts nothing.
- `Record<string, never>` looks empty, but `keyof` it is `string`, so
  every key is allowed. Don't use it as the starting receipt.
- `register` needs **its own** type parameters for the key and the value.
  `S` alone can't describe a key the class has never seen.
- Keep the key a literal (`'port'`, not `string`). If it widens to
  `string`, the receipt becomes "any key" and `get` stops catching typos.
- `S` is erased at runtime. `keys()` must come from the runtime data, not from the type.
