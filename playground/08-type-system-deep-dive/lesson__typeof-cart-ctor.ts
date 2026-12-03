// Purpose: read the hover `typeof Cart = { new (): Cart }` — a construct signature, and what fits it.
// Run: npm run playground lesson__typeof-cart-ctor
//
// The two ❌ lines are INTENTIONAL type errors. The runner reports them, then runs anyway.
export {}

class Cart { items: string[] = [] }

type CartCtor = typeof Cart        // hover: { new (): Cart }  (the class value)
type CartInstance = Cart           // hover: Cart              (what `new` builds)
type HandWritten = new () => Cart  // the same construct signature, written by hand

// 1. The class value fits all three ctor spellings.
const ctor: CartCtor = Cart
const sameThing: HandWritten = Cart
const objectForm: { new (): Cart } = Cart

// 2. `new` on the ctor gives an instance.
const cart: CartInstance = new ctor()
cart.items.push('apple')
console.log('new ctor().items ->', cart.items)
console.log('ctor === Cart ->', ctor === Cart, sameThing === Cart, objectForm === Cart)
console.log('typeof ctor (runtime) ->', typeof ctor)
console.log('typeof cart (runtime) ->', typeof cart)

// 3. Structural: ANY class whose `new ()` builds a Cart-shaped object fits.
class Basket { items: string[] = ['pear'] }
const notReallyCart: CartCtor = Basket
console.log('new Basket via CartCtor ->', new notReallyCart().items)

// 4. Statics join the ctor type, not the instance type.
class LimitedCart { static max = 3; items: string[] = [] }
type LimitedCtor = typeof LimitedCart   // { new (): LimitedCart; max: number; prototype: LimitedCart }
const limited: LimitedCtor = LimitedCart
console.log('LimitedCart.max via ctor ->', limited.max)

// 5. Mistake: an instance is not a constructor.
// ❌ error TS2741: Property 'prototype' is missing in type 'Cart' but required in type 'typeof Cart'.
const wrong: CartCtor = cart
console.log('wrong is a function? ->', typeof wrong === 'function')

// 6. Mistake: a construct signature needs `new`.
try {
  // ❌ error TS2348: Value of type 'typeof Cart' is not callable. Did you mean to include 'new'?
  ctor()
} catch (e) {
  console.log('ctor() at runtime ->', (e as Error).message)
}
