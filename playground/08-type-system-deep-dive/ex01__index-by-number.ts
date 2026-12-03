// Purpose: `T[number]` indexes with a key TYPE, not a key value — so you get every element at once.
// Run: npm run playground ex01__index-by-number
//
// The two ❌ lines are INTENTIONAL type errors. The runner reports it, then runs anyway.
export {}

const COLORS = ['red', 'green', 'blue'] as const
type Colors = typeof COLORS
//   ^? readonly ['red', 'green', 'blue']

// ── 1. One key at a time — a single literal key gives a single element ──
type First = Colors[0]   // 'red'
type Second = Colors[1]  // 'green'

// ── 2. A UNION of keys gives a UNION of results (one lookup per member) ──
type FirstTwo = Colors[0 | 1]      // 'red' | 'green'
type All3 = Colors[0 | 1 | 2]      // 'red' | 'green' | 'blue'

// ── 3. `number` = "every numeric key" — the same as writing them all ──
type Color = Colors[number]        // 'red' | 'green' | 'blue'

// Proof that 2 and 3 are the same type (both lines compile):
const a: All3 = 'blue'
const b: Color = a
// const c: Color = 'purple'       // would be TS2322

// ── 4. It works because arrays have a numeric index signature ──
// Under the hood, Array<T> declares  `[n: number]: T`.
// So for a plain array, `[number]` just reads that signature.
type Names = string[]
type Name = Names[number]          // string

// ── 5. Same idea on objects: key type `string` reads a string index signature ──
type Prices = Record<string, number>
type Price = Prices[string]        // number

// ── 6. A specific key that doesn't exist is an error ──
// ❌ TS2493: Tuple type 'readonly ["red", "green", "blue"]' of length '3' has no element at index '3'.
type Fourth = Colors[3]

// ── 7. An OBJECT with numeric keys has no `[n: number]` signature ──
const point = { x: 0, y: 0, label: 'origin', 0: 1, 1: 'xyz' } as const
type Point = typeof point
type PointKeys = keyof Point                 // 0 | 1 | 'x' | 'y' | 'label'

// ❌ TS2537: Type '{ ...; readonly 0: 1; readonly 1: "xyz"; }' has no matching index signature for type 'number'.
type PointNum = Point[number]

// ✅ Name the keys yourself...
type ByHand = Point[0 | 1]                   // 1 | 'xyz'
// ✅ ...or let keyof find them: keep only the keys that are numbers.
type NumKeys = keyof Point & number          // 0 | 1
type ByKeyof = Point[keyof Point & number]   // 1 | 'xyz'

const h: ByHand = 'xyz'
const k: ByKeyof = h

// ── 8. Adding the signature: it goes on a TYPE, then you annotate the value ──
// (Writing `[n: number]: T` inside the object literal itself is a syntax error, TS1005.)
type PointWithSig = {
  readonly [n: number]: 1 | 'xyz'   // every numeric key must hold 1 | 'xyz'
  readonly x: 0
  readonly y: 0
  readonly label: 'origin'
}
const point2: PointWithSig = { x: 0, y: 0, label: 'origin', 0: 1, 1: 'xyz' }
type Point2Num = PointWithSig[number]        // 1 | 'xyz'  — now it works

// The price: TS now believes ANY number is a key.
// With noUncheckedIndexedAccess (on in this course) it admits "might be missing":
const missing = point2[5]                    // 1 | 'xyz' | undefined

// Runtime mirror: `[number]` is like asking for COLORS[i] for EVERY i at once.
const everyIndex = COLORS.map((_, i) => COLORS[i])
console.log('COLORS[0]       ->', COLORS[0])
console.log('COLORS[i] for all i ->', everyIndex)
console.log('a (All3), b (Color) ->', a, b)
const n: Name = 'Ada'
const p: Price = 9.99
console.log('Names[number] value ->', n, '| Prices[string] value ->', p)
console.log('point2[5] ->', missing, '(type says 1 | "xyz" | undefined)')
console.log('point[0], point[1] ->', point[0], point[1], '| ByKeyof value ->', k)

// silence unused-type warnings
export type { First, Second, FirstTwo, Fourth, PointKeys, PointNum, NumKeys, Point2Num }
