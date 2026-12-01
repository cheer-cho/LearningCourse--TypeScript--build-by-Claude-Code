/**
 * Checkpoint 7c Part 5, the idea: a type parameter used as a RECEIPT of
 * everything registered so far. Each step makes a new value with a
 * bigger receipt. No Registry code here: just the building blocks.
 *
 * Run: npm run playground cp__growing-registry
 */

{
  // ── 1. The problem with a plain Map: its type never learns anything ─

  const settings = new Map<string, unknown>();
  settings.set('port', 8080);

  const port = settings.get('port'); //  unknown: the Map forgot it was a number
  const typo = settings.get('prot'); //  compiles! unknown again, no error
  console.log("Map get('port')  ->", port, '(type: unknown)');
  console.log("Map get('prot')  ->", typo, '(typo, but no compile error)');

  // ── 2. Why the registry must be immutable ──────────────────────────
  //    A variable's type is fixed when you declare it. Calling a method
  //    on it can never change that type. So the only way to get a value
  //    whose type "knows one more key" is to RETURN A NEW value.

  const receipt: { port: number } = { port: 8080 };
  // receipt.host = 'x';  // ❌ TS2339: 'host' does not exist. Mutating can't grow a type.
  const bigger = { ...receipt, host: 'localhost' }; // ✅ new value, new type
  console.log('new value, new type ->', bigger);

  // ── 3. Growing a type, step by step, with plain type aliases ───────

  type S0 = {}; //                            nothing registered
  type S1 = S0 & { port: number }; //          + port
  type S2 = S1 & { host: string }; //          + host

  type KeysOf0 = keyof S0; // never           -> get() can accept no key
  type KeysOf2 = keyof S2; // 'port' | 'host' -> get() accepts exactly these
  type PortType = S2['port']; // number       -> what get('port') returns

  // Compile-time proof (hover these):
  const k: KeysOf2 = 'host'; //  ✅
  // const bad: KeysOf2 = 'nope'; // ❌ not a registered key
  const p: PortType = 8080; //    ✅
  const none: KeysOf0[] = []; //  the only KeysOf0[] is an empty one
  console.log("keyof S2 accepts  ->", k, '| S2["port"] is a number ->', p, '| keyof {} ->', none);

  // ── 4. Trap: an "empty" receipt that isn't empty ───────────────────

  type LooksEmpty = Record<string, never>;
  type Oops = keyof LooksEmpty; // string! every key is "allowed"
  const allowed: Oops = 'literally-anything';
  console.log("keyof Record<string, never> accepts ->", allowed, '(so get() would accept typos)');
}
