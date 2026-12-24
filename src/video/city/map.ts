/**
 * The city plan. Everything in the 3D world is placed from this file, so a new
 * stop only needs an entry here and a building in buildings.tsx.
 * x and z are ground coordinates, y is up. 1 unit is roughly one car length.
 */
export type Point = readonly [x: number, z: number];

export const PLACES = {
  phone: { name: "Phone", stop: [-16, 8], building: [-16, 3.5], width: 4, height: 7.4 },
  gateway: { name: "API gateway", stop: [-5.5, 8], building: [-3, 8], width: 5, height: 5 },
  server: { name: "Payment server", stop: [4, -2], building: [-1, -2], width: 5.4, height: 5.4 },
  database: { name: "Database", stop: [4, -14], building: [-0.5, -14], width: 5, height: 4.8 },
  bank: { name: "Bank", stop: [16, -2], building: [16, -7], width: 8, height: 5.8 },
} as const satisfies Record<string, { name: string; stop: Point; building: Point; width: number; height: number }>;

export type PlaceId = keyof typeof PLACES;

const CORNER: Point = [4, 8];

/** Straight road pieces, also drawn on the ground. */
export const ROADS: readonly (readonly [Point, Point])[] = [
  [PLACES.phone.stop, CORNER],
  [CORNER, PLACES.database.stop],
  [PLACES.server.stop, PLACES.bank.stop],
];

/** Every place's way back to the server crossing, where all the roads meet. */
const TO_CROSSING: Record<PlaceId, readonly Point[]> = {
  phone: [PLACES.phone.stop, PLACES.gateway.stop, CORNER, PLACES.server.stop],
  gateway: [PLACES.gateway.stop, CORNER, PLACES.server.stop],
  server: [PLACES.server.stop],
  database: [PLACES.database.stop, PLACES.server.stop],
  bank: [PLACES.bank.stop, PLACES.server.stop],
};

/** The road points a car passes between two places. */
export function findRoute(from: PlaceId, to: PlaceId): Point[] {
  const out = [...TO_CROSSING[from]];
  const back = [...TO_CROSSING[to]];
  // Drop the part both ways share, keeping the point where they split.
  while (out.length > 1 && back.length > 1 && out.at(-2) === back.at(-2)) {
    out.pop();
    back.pop();
  }
  return [...out, ...back.reverse().slice(1)];
}

const distance = (a: Point, b: Point) => Math.hypot(b[0] - a[0], b[1] - a[1]);

/** Position and heading after covering `share` (0 to 1) of a route. */
export function pointOnRoute(route: readonly Point[], share: number): { point: Point; heading: number } {
  const total = route.slice(1).reduce((sum, point, index) => sum + distance(route[index], point), 0);
  let remaining = Math.min(1, Math.max(0, share)) * total;
  for (let i = 1; i < route.length; i++) {
    const [a, b] = [route[i - 1], route[i]];
    const length = distance(a, b);
    if (remaining <= length || i === route.length - 1) {
      const t = length === 0 ? 0 : remaining / length;
      return {
        point: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t],
        heading: Math.atan2(-(b[1] - a[1]), b[0] - a[0]),
      };
    }
    remaining -= length;
  }
  return { point: route[0], heading: 0 };
}

export interface CityThing {
  id: string;
  model: string;
  x: number;
  z: number;
  size: number;
  color: string | null;
}

const TREES: readonly [x: number, z: number, size: number][] = [
  [-20, 5, 1],
  [-20.5, 11, 1.2],
  [-12, 4, 0.9],
  [-10.5, 1.5, 1.2],
  [-9, 11.5, 1],
  [-14, 12, 0.8],
  [0.5, 11.5, 1.1],
  [7.5, 10, 1.2],
  [8, 5, 0.9],
  [9, 2.2, 1.1],
  [13, 2, 0.9],
  [20, 1.5, 1.2],
  [8, -6, 1.1],
  [9.5, -11, 1],
  [8, -16, 1.2],
  [21.5, -5, 1],
  [-6, -7, 1.1],
  [-7.5, -14, 1.2],
  [-6, -18, 0.9],
  [2, -19, 1],
  [-12, -4, 1.2],
  [-15, -9, 1],
];

const HOUSES: readonly [x: number, z: number, height: number, color: string][] = [
  [-11, -9, 2.6, "#f7c8b8"],
  [-15, -3, 2, "#cfe0f7"],
  [12.5, 7, 2.2, "#f9e2ac"],
  [17, 7, 3, "#d8cdf5"],
  [-3, 14, 1.8, "#f7c8b8"],
  [13, -15, 3.2, "#cfe0f7"],
  [18, -14, 2.2, "#f9e2ac"],
];

/** Trees and houses the city starts with. Their ids are saved in projects, so only add at the end. */
export const SCENERY: readonly CityThing[] = [
  ...TREES.map(([x, z, size], index) => ({ id: `tree-${index}`, model: "tree", x, z, size, color: null })),
  ...HOUSES.map(([x, z, height, color], index) => ({
    id: `house-${index}`,
    model: "house",
    x,
    z,
    size: height / 2.4,
    color,
  })),
];
