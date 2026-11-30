/**
 * What checkpoint 7c Part 2 is asking: pass a CLASS around like a value,
 * and let someone else call `new` on it later, with arguments the
 * compiler still checks.
 *
 * Run: npm run playground cp__construct
 */

{
  class Point {
    constructor(
      public x: number,
      public y: number,
    ) { }
  }
  class User {
    constructor(public name: string) { }
  }

  // ── 1. A class is a value. You can store it and `new` it later. ──────

  const Shape = Point; // no `new` yet: just the class itself
  const p = new Shape(1, 2); // the `new` happens here
  console.log('new Shape(1, 2)            ->', p);

  // ── 2. Why would anyone do that? Real use cases ─────────────────────

  // (a) A plugin registry: pick a class by name at runtime, build it.
  const plugins = { point: Point, user: User };
  const chosen = 'user'; // imagine this came from a config file
  const made = new plugins[chosen]('Ada');
  console.log('build from a registry      ->', made);

  // (b) Test fixtures: "give me 3 of these".
  function threeUsers(C: typeof User): User[] {
    return ['a', 'b', 'c'].map((n) => new C(n));
  }
  console.log('threeUsers(User)           ->', threeUsers(User));

  // (c) Libraries you already use: `expect(fn).toThrow(RangeError)`,
  //     `getRepository(User)` in an ORM, `new Map<string, number>()` passed
  //     as a factory. They all take the class, not an instance.

  // threeUsers only works for User. Part 2 asks for ONE function that works
  // for ANY class, and still knows (1) what type it returns and (2) which
  // arguments that class's constructor accepts.

  // ── 3. TypeScript already knows a constructor's parameter list ──────
  //    as a TUPLE type. Hover these in your editor.

  type PointArgs = ConstructorParameters<typeof Point>; // [x: number, y: number]
  type UserArgs = ConstructorParameters<typeof User>; //   [name: string]
  const goodArgs: PointArgs = [1, 2];
  // const badArgs: PointArgs = [1, 'two'];  // ❌ string is not number
  console.log('a PointArgs tuple          ->', goodArgs);
  const userArgs: UserArgs = ['Grace'];
  console.log('a UserArgs tuple           ->', userArgs);

  // The tuple is the "shape of the arguments". If your generic function can
  // CAPTURE that tuple from Ctor, it can demand that ...args match it.

  // ── 4. The loose version: works at runtime, checks nothing ──────────

  function constructLoose<T>(Ctor: new (...args: any[]) => T, ...args: any[]): T {
    return new Ctor(...args);
  }
  const oops = constructLoose(Point, 1, 'two'); // ⚠️ compiles! nothing links args to Ctor
  console.log("constructLoose(Point, 1, 'two') ->", oops, '(y is a string: bug)');

  // T is captured (the return type is right), but the arguments are not.
  // That's why the hint says you need a SECOND type parameter.
}