import { memo, type ReactNode } from "react";
import { usePalette } from "@/scene-kit/theme";
import { Bank, Database, Phone, ServerRacks } from "./buildings";
import { Box, Cylinder } from "./parts";
import { Car } from "./world";

interface ModelProps {
  color: string | null;
  time: number;
}

function Tree({ color }: ModelProps) {
  const palette = usePalette();
  return (
    <group>
      <Cylinder radius={0.16} height={1} position={[0, 0.5, 0]} color="#b98d6b" segments={10} />
      <mesh position={[0, 1.75, 0]} castShadow>
        <icosahedronGeometry args={[1, 3]} />
        <meshStandardMaterial color={color ?? palette.leaf} roughness={0.9} />
      </mesh>
    </group>
  );
}

function House({ color }: ModelProps) {
  const palette = usePalette();
  return (
    <group>
      <Box size={[2.8, 2.4, 2.8]} position={[0, 1.2, 0]} color={color ?? "#f7c8b8"} />
      <Box size={[3.1, 0.3, 3.1]} position={[0, 2.52, 0]} color={palette.white} />
      <Box size={[0.1, 0.7, 0.7]} position={[1.4, 1.44, 0.6]} color="#8fb4d9" radius={0.03} />
      <Box size={[0.7, 0.7, 0.1]} position={[-0.5, 1.44, 1.4]} color="#8fb4d9" radius={0.03} />
    </group>
  );
}

function Tower({ color }: ModelProps) {
  const palette = usePalette();
  return (
    <group>
      <Box size={[3.2, 7.4, 3.2]} position={[0, 3.7, 0]} color={color ?? palette.blue} />
      {[1.4, 2.8, 4.2, 5.6].map((y) => (
        <Box key={y} size={[3.3, 0.55, 3.3]} position={[0, y, 0]} color={palette.white} radius={0.05} />
      ))}
      <Box size={[1.2, 0.8, 1.2]} position={[0, 7.7, 0]} color={palette.white} />
    </group>
  );
}

function CloudModel({ color, time }: ModelProps) {
  const palette = usePalette();
  const puffs = [
    [0, 0, 1.25],
    [-1.35, -0.25, 0.9],
    [1.35, -0.2, 0.95],
    [0.55, 0.55, 0.9],
  ] as const;
  return (
    <group position={[0, 4.4 + Math.sin(time * 1.6) * 0.15, 0]} rotation={[0, Math.PI / 4, 0]}>
      {puffs.map(([x, y, radius]) => (
        <mesh key={x} position={[x, y, 0]} castShadow>
          <sphereGeometry args={[radius, 32, 24]} />
          <meshStandardMaterial color={color ?? palette.white} roughness={0.9} />
        </mesh>
      ))}
    </group>
  );
}

function Person({ color }: ModelProps) {
  const palette = usePalette();
  return (
    <group>
      <Cylinder radius={0.5} topRadius={0.32} height={1.4} position={[0, 0.7, 0]} color={color ?? palette.coral} />
      <mesh position={[0, 1.8, 0]} castShadow>
        <sphereGeometry args={[0.42, 32, 24]} />
        <meshStandardMaterial color="#e8b795" roughness={0.9} />
      </mesh>
    </group>
  );
}

/**
 * Things that can be placed anywhere in the city. To add one, draw it above and
 * list it here. Width and height size the box you click in the editor.
 */
export const MODELS: Record<
  string,
  { name: string; width: number; height: number; animated?: boolean; Model: (props: ModelProps) => ReactNode }
> = {
  tree: { name: "Tree", width: 2, height: 2.7, Model: Tree },
  house: { name: "House", width: 4, height: 2.7, Model: House },
  tower: { name: "Tower", width: 4.4, height: 8, Model: Tower },
  person: { name: "Person", width: 1.1, height: 2.2, Model: Person },
  car: {
    name: "Parked car",
    width: 2.2,
    height: 1.3,
    Model: ({ color }) => <Car x={0} z={0} size={1} color={color} heading={0} time={0} />,
  },
  cloud: { name: "Cloud", width: 4.4, height: 5.6, animated: true, Model: CloudModel },
  phone: { name: "Phone", width: 4, height: 7.4, Model: (props) => <Phone {...props} press={0} barrier={0} /> },
  server: {
    name: "Server",
    width: 5.4,
    height: 5.4,
    animated: true,
    Model: (props) => <ServerRacks {...props} press={0} barrier={0} />,
  },
  database: {
    name: "Database",
    width: 5,
    height: 4.8,
    animated: true,
    Model: (props) => <Database {...props} press={0} barrier={0} />,
  },
  bank: { name: "Bank", width: 8, height: 5.8, Model: (props) => <Bank {...props} press={0} barrier={0} /> },
};

/** Memoized with plain props, so still things aren't rebuilt on every frame. */
export const CityModel = memo(function CityModel({
  model,
  x,
  z,
  size,
  turn,
  color,
  time,
}: ModelProps & { model: string; x: number; z: number; size: number; turn: number }) {
  const entry = MODELS[model];
  if (!entry) return null;
  return (
    <group position={[x, 0, z]} rotation={[0, (turn * Math.PI) / 180, 0]} scale={size}>
      <entry.Model color={color} time={time} />
    </group>
  );
});
