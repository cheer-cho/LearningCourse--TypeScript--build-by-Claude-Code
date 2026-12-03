# What are Source and Sink?

Demo: `npm run playground cp__source-sink`

This is for checkpoint 7c, Part 1. Forget generics for a second.
These are two of the most common shapes in all of programming.

- A **Source** is something you **ask** for a value. `read()` gives you one.
- A **Sink** is something you **hand** a value to. `write(value)` takes it.

Water analogy: a Source is a tap, a Sink is a drain.

## Real things that are Sources and Sinks

```mermaid
flowchart LR
    subgraph Sources["Source&lt;T&gt; — read(): T"]
        D["dice<br/>Source&lt;number&gt;"]
        C["clock<br/>Source&lt;string&gt;"]
        I["ID generator<br/>Source&lt;number&gt;"]
        F["feature flag / env var<br/>Source&lt;string&gt;"]
    end
    P(["your code"])
    subgraph Sinks["Sink&lt;T&gt; — write(v: T): void"]
        L["logger<br/>Sink&lt;string&gt;"]
        A["array collector<br/>Sink&lt;number&gt;"]
        T["analytics tracker<br/>Sink&lt;ClickEvent&gt;"]
        W["file / network<br/>Sink&lt;string&gt;"]
    end
    Sources -- "read()" --> P -- "write(v)" --> Sinks
```

*Caption: values flow OUT of a Source and INTO a Sink. Your code sits in
the middle and doesn't need to know which tap or which drain it got.*

## Why wrap a value in `{ read }` instead of just passing the value?

Because a Source answers **at the moment you ask**. A plain value is
frozen at the moment you made it.

| | Plain value `const t = Date.now()` | `clock: Source<number>` |
|---|---|---|
| When is the value made? | Once, now | Every time you call `read()` |
| Changes later? | Never | Yes: dice, clock, live settings |
| Can have hidden state? | No | Yes: an ID counter moves on each read |

## Behavior summary

| | Source&lt;T&gt; | Sink&lt;T&gt; |
|---|---|---|
| The one method | `read: () => T` | `write: (value: T) => void` |
| Direction of T | comes **out** (output) | goes **in** (input) |
| Variance | `out T`, covariant | `in T`, contravariant |
| Everyday examples | `Math.random`, `Date.now`, iterator `.next()`, a config getter | `console.log`, `array.push`, `res.send`, `socket.send` |
| Plain-English | "give me one" | "here, take this" |

## Where Part 1's two functions come in

Sources and Sinks rarely have exactly the type you need. So you build
**adapters** around them, without touching the original.

```mermaid
flowchart LR
    S1["Source&lt;number&gt;<br/>(ID generator)"] -- "mapSource" --> S2["Source&lt;string&gt;<br/>gives '#1', '#2', ..."]
    K1["Sink&lt;string&gt;<br/>(logger)"] -- "contramapSink" --> K2["Sink&lt;ClickEvent&gt;<br/>accepts events"]
```

*Caption: mapSource changes what comes OUT of a tap. contramapSink
changes what a drain will ACCEPT. Same idea, opposite ends of the pipe.*

| Situation | Adapter |
|---|---|
| "I have numbers coming out, I want labels coming out" | `mapSource` |
| "My logger only takes strings, but I want to write events into it" | `contramapSink` |

## contramapSink step by step: a plug adapter

You have a sink that only takes strings, and you have Dogs. You don't
change that sink. You put a **new sink in front of it** that takes Dogs.

```mermaid
sequenceDiagram
    participant You
    participant New as new Sink (takes Dog)
    participant Fn as fn (Dog to string)
    participant Old as old Sink (takes string)
    You->>New: write(rex)
    New->>Fn: rex
    Fn-->>New: "Rex"
    New->>Old: write("Rex")
    Note over Old: does the real work<br/>(prints, stores, sends...)
```

*Caption: the new sink takes a Dog, uses fn to turn it into a string,
and hands that string to the old sink. The old sink is untouched and
still only takes strings.*

| | Takes | Who you call `write` on |
|---|---|---|
| old sink | `string` only, before and after | not you: the new sink calls it |
| new sink | `Dog` only (not `Dog` + `string`) | you |
| `fn` | `Dog` → `string` (new input → old input) | the new sink |

It's like a travel plug adapter. The wall socket doesn't change. The
adapter takes your plug and passes the power through to the socket.

## Gotchas

- `mapSource` must be **lazy**: making the new Source must not call
  `read()`. Think "tap attached to a tap", not "a cup of water".
- For `contramapSink`, ask which way the converter points. The new sink
  receives the *new* type, and the *old* sink is still the one doing the work.
