import { describe, expect, it } from "vitest";
import { findRoute, PLACES, pointOnRoute, ROADS, type PlaceId } from "@/video/city/map";

const ids = Object.keys(PLACES) as PlaceId[];
const pairs = ids.flatMap((from) => ids.map((to) => [from, to] as const));

const isOnRoad = ([x, z]: readonly [number, number]) =>
  ROADS.some(([a, b]) => {
    const within = (value: number, p: number, q: number) => value >= Math.min(p, q) - 1e-6 && value <= Math.max(p, q) + 1e-6;
    return within(x, a[0], b[0]) && within(z, a[1], b[1]);
  });

describe("city routes", () => {
  it.each(pairs)("%s to %s starts, ends and stays on the road", (from, to) => {
    const route = findRoute(from, to);
    expect(route[0]).toEqual(PLACES[from].stop);
    expect(route.at(-1)).toEqual(PLACES[to].stop);
    for (let share = 0; share <= 1; share += 0.05) expect(isOnRoad(pointOnRoute(route, share).point)).toBe(true);
  });

  it("doesn't detour past the destination", () => {
    expect(findRoute("phone", "gateway")).toHaveLength(2);
    expect(findRoute("bank", "server")).toHaveLength(2);
  });
});
