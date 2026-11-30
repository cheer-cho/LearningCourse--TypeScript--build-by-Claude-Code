/**
 * What Source<T> and Sink<T> ARE, with real things you already use.
 * A Source hands you values when you ask. A Sink takes values you give it.
 *
 * Run: npm run playground cp__source-sink
 */

type Source<out T> = { read: () => T };
type Sink<in T> = { write: (value: T) => void };

// ── Sources: "ask me, I give you a T" ────────────────────────────────

// 1. A dice. Every read() gives a fresh number.
const dice: Source<number> = { read: () => Math.floor(Math.random() * 6) + 1 };

// 2. A clock. read() tells you the time *right now*, not when you made it.
const clock: Source<string> = { read: () => new Date().toISOString() };

// 3. A counter / ID generator. It has hidden state; read() moves it on.
let next = 1;
const ids: Source<number> = { read: () => next++ };

// 4. A setting that can change (think: a feature flag, an env variable).
const settings = { theme: 'light' };
const theme: Source<string> = { read: () => settings.theme };

// ── Sinks: "give me a T, I do something with it" ─────────────────────

// 1. A logger. It prints whatever you write.
const consoleSink: Sink<string> = { write: (line) => console.log('  [log]', line) };

// 2. A collector. It stores what you write (handy in tests).
const collected: number[] = [];
const collector: Sink<number> = { write: (n) => { collected.push(n); } };

// 3. An analytics tracker. It sends events somewhere (here: fakes it).
type ClickEvent = { button: string; at: number };
const tracker: Sink<ClickEvent> = {
  write: (e) => console.log(`  [analytics] clicked ${e.button} at t=${e.at}`),
};

// ── Using them ──────────────────────────────────────────────────────

console.log('dice.read()     ->', dice.read());
console.log('ids.read() x3   ->', ids.read(), ids.read(), ids.read());
console.log('theme.read()    ->', theme.read());
settings.theme = 'dark';
console.log('theme.read()    ->', theme.read(), '(same Source, new value: it reads LIVE)');
console.log('clock.read()    ->', clock.read());

console.log('consoleSink.write("hello") ->');
consoleSink.write('hello');

collector.write(10);
collector.write(20);
console.log('collected       ->', collected);

console.log('tracker.write({...}) ->');
tracker.write({ button: 'buy', at: 42 });

// ── Why bother? Code that only needs "a place to read from" or
//    "a place to write to" doesn't care WHICH one it gets. ────────────

function pump<T>(from: Source<T>, to: Sink<T>, times: number): void {
  for (let i = 0; i < times; i++) to.write(from.read());
}

console.log('pump(ids, collector, 2):');
pump(ids, collector, 2);
console.log('collected       ->', collected);

// Swap the pieces, same pump. That's the whole point.
const diceLog: Sink<number> = { write: (n) => console.log('  [log] rolled', n) };
console.log('pump(dice, diceLog, 3):');
pump(dice, diceLog, 3);

// ── The mismatch that Part 1's two functions solve ──────────────────
// consoleSink accepts STRINGS. tracker events are OBJECTS.
// pump(someEventSource, consoleSink, 1) would be a type error:
// you'd need a Sink<ClickEvent> that turns each event into a string
// first and then hands it to consoleSink. Building that adapter,
// generically, is contramapSink. (Same idea for Sources: mapSource.)
