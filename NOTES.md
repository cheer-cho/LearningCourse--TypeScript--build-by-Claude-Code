# Instructor Notes — Recurring Mistakes

The instructor logs recurring mistakes here and revisits them during
quizzes and reviews. Format:

```
## YYYY-MM-DD — module/exercise
**Mistake:** what happened (the misconception, not just the code)
**Correction:** the right mental model
**Status:** open | improving | overcome
```

---

## 2026-11-23 — 07/ex04

**Mistake:** Made `unwrapOr` half-generic: `<V, F>(result: Result<V, string>,
fallback: F): V | F`. The error type stayed hard-coded to `string`, so the
function rejects a `Result<number>` (whose `E` is `Error`). The type
parameters were also spent on the wrong things: `F` lets the fallback be
any type, so `unwrapOr(ages, 'N/A')` quietly returns `number | string`
instead of flagging the mismatch. (First attempt hard-coded everything to
`number`/`string`.)
**Correction:** Give a type parameter to every type the *caller* decides
(here `T` and `E`), and tie together the slots that must match (`fallback: T`,
return `T`). Before calling a generic done, ask: "Is any concrete type left in
the signature? Would a caller with a different type be rejected?"
Fixed after one review to `<V, E>(result: Result<V, E>, fallback: V)`. A new
ex04 test now guards both gaps. Leftover polish: `V | V` → `V`, and use `T` to
match `Result<T, E>`.
**Status:** improving

## 2026-11-22 — 07/ex02

**Mistake:** In `flatten<T>(nested: Array<T[]>)`, wrapped the inner loop in
`if (item instanceof Array)`. The parameter type already promises every
element is a `T[]`, so the check re-proves at runtime what the compiler
has already checked. Worse, if it ever *were* false it would silently drop
data instead of failing. (First attempt also delegated to `.map`/`.filter`/
`.flat` despite the "use loops" rule; fixed after review.)
**Correction:** Trust the types the signature declares; check at runtime only at
**trust boundaries** where the type is `unknown` (JSON, user input). There,
use `Array.isArray`, not `instanceof Array` (which fails across realms such as
iframes and workers). Removed the check after one review, and also switched
to `T[][]` and renamed the loop variable to `inner`. ✅
**Status:** improving

## 2026-11-20 — 04/ex04

**Mistake:** `makeDate(iso: string)` returned `new Date()` (now), ignoring
the argument; the real parse lines were left commented out while exploring
time zones. The test only checked the year was 2026, so it passed — in 2026.
**Correction:** A green test is not proof the code is right; it is proof the
test didn't catch you. Before calling an exercise done, read each branch and
ask "does this line use its inputs?". Fixed to `new Date(a)`; the test now
checks the full parsed date. Time-zone rule kept as a comment: date-only ISO
strings parse as UTC midnight, date-time strings without an offset as local.
**Status:** open

## 2026-11-20 — 01/checkpoint

**Mistake:** Used `parseFloat(raw)` to turn sensor text into a number, with
`!raw` to reject blanks. `parseFloat` reads a numeric *prefix* and ignores
the rest, so `parseCelsius('12abc')` returned `12` instead of `null`. And
`!raw` misses `'   '` (truthy) — which only worked by luck, because
`parseFloat('   ')` is `NaN`.
**Correction:** For "the whole string must be a number", use `Number(raw)`:
`Number('12abc')` is `NaN`, `Number(' 21.5 ')` is `21.5`. Its one trap is
that blank strings become `0`, so reject them first with
`raw.trim() === ''`. Rule: `parseFloat`/`parseInt` = "pull a number off the
front" (e.g. `'12px'`), `Number` = "is this text a number?".
**Status:** open

## 2026-10-10 — 06/ex07

**Mistake:** Marked the mixin's `createdAt` as `private`, though the spec
says the mixin _adds_ it for callers to read. `private` blocks every read
from outside the class (TS2341), so `n.createdAt` failed to compile.
Second modifier mix-up this module: ex01 first used `protected` where
`readonly` was meant (commit 7994926).
**Correction:** Choose a modifier by asking two questions: _who may read
it?_ (everyone → no visibility modifier; subclasses → `protected`; this
class only → `private`) and _may it change after construction?_ (no →
`readonly`). Visibility and mutability are separate axes, so a public,
never-reassigned field is `readonly`. Fixed to `readonly createdAt`. ✅
**Follow-up (06/checkpoint, 2026-10-17):** Expected `readonly shapes: T[]`
to stop outsiders pushing; it only blocks reassignment. Then put
`readonly T[]` on the field itself and found the class couldn't push
either. Learned the split: `readonly` on a _property_ locks reassignment,
`readonly T[]` on a _type_ locks contents (for everyone), and "read-only
for outsiders" = private mutable `#field` + getter returning `readonly T[]`.
Fixed it on its own after a nudge. ✅
**Status:** improving

Mixin construction order (06/ex07 — `Logged = Timestamped(Serializable(Note))`):

```mermaid
sequenceDiagram
  participant obj as the one object
  Note over obj: new Logged('Groceries')
  obj->>obj: Note constructor → adds title
  obj->>obj: Serializable constructor → stringify = {"title"}  (1)
  obj->>obj: Timestamped constructor → adds createdAt
  Note over obj: new finishes, object is complete
  obj->>obj: n.serialize() → {"title","createdAt"}  (2)
```

## 2026-09-07 — 05/checkpoint

**Mistake:** Wrote a guard as `value is String` (capital S). Read `String`
as "the string type", but it is the _wrapper object_ interface (what
`new String('x')` produces). A primitive `string` is assignable to `String`,
never the other way, so a value narrowed to `String` cannot be passed where
`string` is required. Harmless here only because the assertion signature,
not the guard, did the real narrowing.
**Correction:** The five primitive types are always lowercase: `string`,
`number`, `boolean`, `symbol`, `bigint`. Capitalized `String` / `Number` /
`Boolean` / `Object` are legacy wrapper interfaces and should not appear
in annotations. Rule: if it matches a `typeof` result, it is lowercase.
**Status:** open

## 2026-08-28 — 04/ex01

**Mistake:** To give `applyOp` the type `ApplyOp`, wrote
`function applyOp<ApplyOp>(a, b, op)`. Read the angle brackets as "this
function has type `ApplyOp`". They do the opposite: `<T>` _declares_ a new
generic type parameter, which shadowed the alias of the same name and left
every parameter implicitly `any`. Also assumed `op` was a `string` to
`switch` on, rather than the function itself.
**Correction:** A function type alias annotates a **value**, so it lives on
a `const`, a parameter, or a return type — `const applyOp: ApplyOp = ...`.
There is no syntax to hang an alias on a `function` declaration; those
annotate each parameter inline. Angle brackets after a name always mean
"introduce a type variable" (module 07), never "apply a type".
**Status:** open

## 2026-08-11 — 02/ex05

**Mistake:** Used `as Direction` on each value of a lookup map to make the
return type fit. `as` is an _assertion_ — it tells the compiler to trust
you and widens the literal to the whole union, so a wrong mapping
(`north: 'north' as Direction`) compiles silently.
**Correction:** Prefer letting the compiler _check_ instead of asserting:
`as const` keeps the values as literal types, and literals are verified
assignable to the union at the return site. Rule of thumb: `as const`
narrows and stays checked; `as SomeType` overrides the checker.
**Recurred 2026-09-07 — 05/ex08:** inside `assertIsUser`, cast the
unvalidated input with `value as User` _before_ checking it, then only
tested `!== undefined`. Casting to the target type made the fields look
already-typed, so the `typeof` checks that actually prove the claim got
skipped and `{ name: 42, age: 36 }` slipped through. Rule: inside a
guard/assertion, cast only to something honest like
`Record<string, unknown>`; the narrowing to `User` is what the
_signature_ earns, not what a cast grants.
**Recurred 2026-08-22 — 02/ex08:** first attempt annotated or cast every
line (`: string`, `: readonly [1,2,3]`, `as {...}[]`) in an exercise that
forbids annotations. Corrected quickly once prompted: `let` to widen,
`as const` to narrow, drop return annotations and let the body infer.
Quiz target: "inputs are annotated, outputs are inferred."
**Status:** open

## 2026-08-10 — 01/ex02

**Mistake:** Used `||` to supply a fallback for possibly-missing values
(`items[0] || fallback`, `text?.length || 0`). `||` falls back on _any_
falsy value (`''`, `0`, `false`), not just `null`/`undefined`.
**Correction:** Use `??` (nullish coalescing) when the intent is "only if
null or undefined". `[''][0] || 'x'` returns `'x'` — a wrong answer;
`[''][0] ?? 'x'` returns `''` — correct.
**Recurred 2026-08-26 — 03/checkpoint:** proposed `...(overrides.debug && { debug: overrides.debug })` to guard a spread. `&&` short-circuits on `false`, so `{ debug: false }` was silently ignored. Same root idea: _falsy ≠ missing_. Guard on presence (`!== undefined` / `in`), not truthiness.
**Recurred 2026-08-28 — 04/ex02:** branched on an optional parameter with
`if (end)`, so `range(2, 0)` took the "no second argument" path and returned
`[0, 1]` instead of `[]`. Third sighting of _falsy ≠ missing_, now in the
optional-parameter setting. The test suite did not cover a falsy argument;
cases were added. Question to ask when branching on an optional: "am I
asking whether it was **passed**, or whether it is **truthy**?" — for
optionals it is always the former, so `!== undefined`.
**Good sign 2026-09-05 — 04/checkpoint:** gave `pad` a default parameter
(`char = ' '`) instead of `char || ' '`, so the explicit `''` argument was
honored. Defaults fire only on `undefined` — the right tool.
**Recurred same day:** a follow-up edit replaced the default with
`char || ' '`, which turned the explicit `''` into a space and broke the
test. The default had been chosen without the reasoning behind it. Quiz
target: "default parameter asks _passed?_, `||` asks _truthy?_".
**Caught again 2026-11-20 — backfill of 01/ex02, 01/checkpoint, 03/ex01:**
new edge-case tests (`firstOrDefault([''], 'z')`, `describeBook` with
`author: ''`) failed on the original `||` code. All fixed to `??`. Module 01
LESSON now teaches `??` vs `||` right where the first fallback is needed.
**Status:** improving

## 2026-11-23 — 07/ex07

**Mistake:** Wrote `Dict<K extends string, V = string>` when the spec fixed
the key type to `string`. The extra required `K` meant plain `Dict` no longer
compiled, and `Dict<number>` put `number` into the `K` slot (error: does not
satisfy `string`).
**Correction:** Type arguments fill slots **by position**, and any slot
without a default is required. Make something a type parameter only if callers
need to choose it. Here the key is always `string`, so `Dict<V = string> =
Record<string, V>`.
**Status:** fixed after one nudge. Quiz target: "what does `Dict<number>`
bind, and why must defaulted params come last?"

## 2026-11-25 — 07/checkpoint 7b (groupBy)

**Mistake 1:** Typed the key callback as `K extends keyof T` (with
`items: T`), mixing up a key *function* (`p => ...`) with a key *name*
(`'age'`, as in `pluck`/`indexBy`).
**Correction:** A callback is typed `(item: T) => K`. `K` is inferred from
what the callback returns, and the rule on it goes on the type parameter
(`K extends string | number`). See `playground/07-generics/cp__callback-key.md`.
**Mistake 2:** `map.has(k) ? map.get(k) : ...` gave TS2345 (`T[] | undefined`).
**Correction:** `has` doesn't narrow `get`, because they are two separate
calls. Call `get` once, store it in a `const`, and narrow that `const`.
**Status:** both fixed after hints. Still writes `get(k) || []`: harmless for
arrays, but it's the same `||` habit as the falsy ≠ missing entry. Quiz
target: "why doesn't `has()` narrow `get()`?"

## 2026-11-25 — 07/checkpoint 7b (partition)

**Gap:** Couldn't connect module 04 overloads with module 05 type guards.
Asked for the full solution for the guard overload.
**Correction:** The kind of predicate picks the overload. Put the
`(item: T) => item is S` overload first, then the plain `boolean` one. The
implementation is hidden from callers, so every allowed call shape needs its
own overload line, even one that looks exactly like the implementation.
See `playground/07-generics/cp__guard-overload.md`.
**Status:** understood after the solution was explained. Quiz target: "why does
the guard overload go first?" and "what breaks if you delete the
overload that matches the implementation?"

## 2026-12-03 — 08/ex01 (keyof, typeof)

**Mistake 1:** Wrote `type Point = { … }` by hand, then built `PointKey`
and `LabelType` from it. The exercise asks to *derive* them from the
`point` value. A copy drifts: the hand-written `0: string; 1: number`
already disagreed with `point`. Also edited the given `point`
(added `as const` and extra keys), which changes what the tests expect.
**Correction:** `typeof point` is the source of truth. Build every type
from it. Don't edit given values; experiment in `playground/`.
**Mistake 2:** `keysOf<T extends Record<string, unknown>, K extends keyof T>(obj: T): K[]`
returning `Object.keys(obj)`. Three problems: `K` is used once, so the
caller can pick `K = 'x'` (07 "Smells"); `Record<string, unknown>` rejects
interfaces (TS2345, no index signature); `Object.keys` returns `string[]`
on purpose (TS2322, LESSON 08 "How it shows up at runtime").
**Status (later the same day):** mistake 2 fixed (`T extends object`, `as Array<keyof T>`;
return type now written too). Mistake 1 fixed after three hints, with
a detour: `keyof typeof point['label']` (an extra `keyof` gave `keyof string`).
All 5 tests pass. Quiz
target: "why does `Object.keys` return `string[]`, not `(keyof T)[]`?" and
"what goes stale if `point` gains a `z`?"
