import { tri } from "./cast";
import { palace } from "./na";
import { position, type Layout } from "./card-types";
export function layouts(byBits: ReadonlyMap<string, { id: number }>) {
  const square = tri.flatMap((l) => tri.map((u) => byBits.get(l + u)!.id));
  const palaceIds: number[] = [];
  for (const [b, c] of byBits) {
    const { p, order } = palace(b);
    palaceIds[p * 8 + order] = c.id;
  }
  const arrays: Record<Layout, number[]> = {
    king: square.slice().sort((a, b) => a - b),
    square,
    circle: [square[0], ...square.slice(32), ...square.slice(1, 32).reverse()],
    palace: palaceIds,
  };
  function build(order: number[]) {
    const slots = new Map(order.map((id, i) => [position(id), i + 1]));
    if (slots.size !== 64) throw Error("Invalid layout");
    return {
      order: Object.freeze(order),
      slot: (id: number) => slots.get(position(id))!,
    };
  }
  return {
    king: build(arrays.king),
    square: build(square),
    circle: build(arrays.circle),
    palace: build(palaceIds),
  };
}
