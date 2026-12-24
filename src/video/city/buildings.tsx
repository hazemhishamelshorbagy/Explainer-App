import type { ReactNode } from "react";
import { usePalette } from "@/scene-kit/theme";
import type { PlaceId, Point } from "./map";
import { Box, Cylinder } from "./parts";

export interface BuildingState {
  /** Seconds since the scene started, for idle motion such as blinking lights. */
  time: number;
  /** 0 to 1: how far the pay button is pressed. */
  press: number;
  /** 0 to 1: how far the gateway barrier is open. */
  barrier: number;
  /** Main color, or null for the original one. */
  color: string | null;
}

export function Phone({ press, color }: BuildingState) {
  const palette = usePalette();
  return (
    <group rotation={[0, Math.PI / 4, 0]}>
      <Cylinder radius={2.9} height={0.4} position={[0, 0.2, 0]} color={palette.white} />
      <Box size={[3.6, 6.8, 0.55]} position={[0, 3.8, 0]} color={color ?? palette.ink} radius={0.27} />
      <Box size={[3.2, 6.3, 0.1]} position={[0, 3.8, 0.27]} color="#eaf4ff" radius={0.05} />
      <Box size={[1.1, 0.16, 0.1]} position={[0, 6.6, 0.33]} color={palette.ink} />
      <Box size={[2.5, 1.5, 0.12]} position={[0, 5.2, 0.35]} color={palette.lilac} />
      <Box size={[2.5, 0.28, 0.12]} position={[0, 3.95, 0.35]} color="#c3d3e6" />
      <Box size={[1.7, 0.28, 0.12]} position={[-0.4, 3.45, 0.35]} color="#c3d3e6" />
      <Box
        size={[2.5, 0.95, 0.4]}
        position={[0, 1.75, 0.5 - press * 0.28]}
        color={press > 0.5 ? palette.coralDark : palette.coral}
      />
    </group>
  );
}

export function Gateway({ barrier, color }: BuildingState) {
  const palette = usePalette();
  return (
    <group>
      <Box size={[1.3, 4.2, 1.1]} position={[0, 2.1, -2.3]} color={color ?? palette.lilac} />
      <Box size={[1.3, 4.2, 1.1]} position={[0, 2.1, 2.3]} color={color ?? palette.lilac} />
      <Box size={[1.7, 1, 5.9]} position={[0, 4.4, 0]} color={palette.white} />
      <Box size={[0.2, 0.4, 3.6]} position={[-0.85, 4.4, 0]} color={barrier > 0.5 ? palette.success : palette.coral} />
      <group position={[-0.95, 1.1, -1.7]} rotation={[-barrier * 1.35, 0, 0]}>
        {[0, 1, 2, 3].map((index) => (
          <Box
            key={index}
            size={[0.22, 0.3, 0.86]}
            position={[0, 0, 0.42 + index * 0.84]}
            color={index % 2 ? palette.white : palette.coral}
            radius={0.04}
          />
        ))}
      </group>
    </group>
  );
}

export function ServerRacks({ time, color }: BuildingState) {
  const palette = usePalette();
  return (
    <group>
      <Box size={[6, 0.4, 5]} position={[0, 0.2, 0]} color={palette.white} />
      {[-1.45, 1.45].map((z, rack) => (
        <group key={rack} position={[0, 0, z]}>
          <Box
            size={[3.6, 4.8, 2.3]}
            position={[0, 2.8, 0]}
            color={color ?? (rack ? "#33426b" : "#1f2a44")}
            radius={0.18}
          />
          {[0, 1, 2, 3, 4].map((row) => {
            const on = Math.sin(time * 5 + row * 1.9 + rack * 2.4) > -0.2;
            return (
              <group key={row} position={[1.8, 1.2 + row * 0.82, 0]}>
                <Box size={[0.14, 0.52, 1.9]} color="#4c5d8f" radius={0.05} />
                <Box
                  size={[0.14, 0.2, 0.2]}
                  position={[0.06, 0, 0.65]}
                  color={on ? "#7ff0b5" : "#3f6b5b"}
                  emissive={on ? "#2fae76" : undefined}
                  radius={0.04}
                />
                <Box size={[0.14, 0.12, 0.9]} position={[0.06, 0, -0.3]} color="#7f90c4" radius={0.04} />
              </group>
            );
          })}
        </group>
      ))}
    </group>
  );
}

export function Database({ time, color }: BuildingState) {
  const palette = usePalette();
  return (
    <group>
      <Cylinder radius={3} height={0.4} position={[0, 0.2, 0]} color={palette.white} />
      {[0, 1, 2].map((index) => (
        <group key={index} position={[0, 1.15 + index * 1.42 + Math.sin(time * 2 + index) * 0.05, 0]}>
          <Cylinder radius={2.2} height={1.15} color={color ?? palette.blue} />
          <Cylinder radius={2.24} height={0.18} position={[0, 0.35, 0]} color={palette.white} />
        </group>
      ))}
    </group>
  );
}

export function Bank({ color }: BuildingState) {
  const palette = usePalette();
  return (
    <group>
      <Box size={[8, 0.45, 5.6]} position={[0, 0.22, 0]} color={palette.white} />
      <Box size={[7.2, 0.45, 4.8]} position={[0, 0.65, 0]} color="#efe9dc" />
      <Box size={[6, 3.2, 3]} position={[0, 2.4, -0.5]} color="#f6dfae" />
      <Box size={[1.4, 2.3, 0.2]} position={[0, 2, 1.05]} color={palette.ink} />
      {[-2.7, -1.3, 1.3, 2.7].map((x) => (
        <Cylinder key={x} radius={0.33} height={3.1} position={[x, 2.4, 1.75]} color={palette.white} />
      ))}
      <Box size={[7, 0.55, 4.8]} position={[0, 4.2, 0]} color={palette.white} />
      {/* A three-sided cylinder lying on its side makes the triangular roof. */}
      <mesh position={[0, 4.95, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[3.9, 4.6, 1]} castShadow>
        <cylinderGeometry args={[1, 1, 1, 3, 1, false, Math.PI]} />
        <meshStandardMaterial color={color ?? palette.coral} roughness={0.85} flatShading />
      </mesh>
    </group>
  );
}

const BUILDINGS: Record<PlaceId, (state: BuildingState) => ReactNode> = {
  phone: Phone,
  gateway: Gateway,
  server: ServerRacks,
  database: Database,
  bank: Bank,
};

export function Building({
  place,
  position: [x, z],
  size,
  turn,
  bounce,
  color,
  state,
}: {
  place: PlaceId;
  position: Point;
  size: number;
  /** Degrees. */
  turn: number;
  /** Stretches the height for a moment when something arrives. */
  bounce: number;
  color: string | null;
  state: Omit<BuildingState, "color">;
}) {
  const Model = BUILDINGS[place];
  return (
    <group position={[x, 0, z]} rotation={[0, (turn * Math.PI) / 180, 0]} scale={[size, size * bounce, size]}>
      <Model {...state} color={color} />
    </group>
  );
}
