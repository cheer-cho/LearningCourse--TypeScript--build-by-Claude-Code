/**
 * ex01 — keyof, typeof, and indexed access
 *
 * Type queries let you DERIVE a type from something that already
 * exists, instead of writing it out by hand.
 *
 * 1. PointKey: the union of point's property names (keyof + typeof).
 * 2. PointType: the shape of point, as a type (typeof).
 * 3. LabelType: the type of point's `label` property (indexed access).
 * 4. Color: the union of COLORS' elements (T[number]).
 * 5. keysOf(obj): the keys of any object, precisely typed as (keyof T)[].
 *
 * Check: npm test -- 08 -t ex01
 */

export const point = {
  x: 0, y: 0, label: 'origin'
};

// export type Point = {
//   x: number;
//   y: number;
//   label: string;
// };

// export type Point = { x: 0, y: 0, label: 'origin'; };

// TODO: keyof typeof point
export type PointKey = keyof typeof point;

// TODO: typeof point
export type PointType = typeof point;

// class Cart {
//   items: string[] = [];
// }
// class Cart2 {
//   xyz: number[] = []
// }
// type CartCtor = typeof Cart;
// type CartInstance = Cart
// const ctor: CartCtor = Cart2;
// const cart: CartInstance = new ctor()
// cart.items.push('1')

// TODO: indexed access — the type of point.label
export type LabelType = typeof point['label'];

export const COLORS = ['red', 'green', 'blue'] as const;
// export const COLORS_NO_CONST = ['red', 'green', 'blue'];

// TODO: the union of COLORS' element types
export type Color = (typeof COLORS)[number];
// export type x = typeof COLORS;
// export type y = x[number];

// export type a = typeof COLORS_NO_CONST;
// export type b = a[number];

// TODO: type the parameter and return type, then implement.
export function keysOf<T extends object>(
  obj: T
): (keyof T)[] {
  return Object.keys(obj) as (keyof T)[];
}
