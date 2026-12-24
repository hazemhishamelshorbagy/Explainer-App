import { useMemo } from "react";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

type Vec3 = [number, number, number];

export function Box({
  size,
  position,
  rotation,
  color,
  radius = 0.12,
  emissive,
}: {
  size: Vec3;
  position?: Vec3;
  rotation?: Vec3;
  color: string;
  radius?: number;
  emissive?: string;
}) {
  const [w, h, d] = size;
  const geometry = useMemo(
    () => new RoundedBoxGeometry(w, h, d, 3, Math.min(radius, w / 2, h / 2, d / 2)),
    [w, h, d, radius],
  );
  return (
    <mesh geometry={geometry} position={position} rotation={rotation} castShadow receiveShadow>
      <meshStandardMaterial color={color} roughness={0.85} emissive={emissive ?? "#000000"} />
    </mesh>
  );
}

export function Cylinder({
  radius,
  height,
  position,
  color,
  topRadius = radius,
  segments = 40,
}: {
  radius: number;
  height: number;
  position?: Vec3;
  color: string;
  topRadius?: number;
  segments?: number;
}) {
  return (
    <mesh position={position} castShadow receiveShadow>
      <cylinderGeometry args={[topRadius, radius, height, segments]} />
      <meshStandardMaterial color={color} roughness={0.85} />
    </mesh>
  );
}

/** Flat ring on the ground, used for the glowing circles. */
export function GroundRing({
  radius,
  thickness,
  opacity,
  color,
  x,
  z,
}: {
  radius: number;
  thickness: number;
  opacity: number;
  color: string;
  x: number;
  z: number;
}) {
  return (
    <mesh position={[x, 0.09, z]} rotation={[-Math.PI / 2, 0, 0]} scale={radius}>
      <ringGeometry args={[1 - thickness, 1, 64]} />
      <meshBasicMaterial color={color} transparent opacity={opacity} depthWrite={false} />
    </mesh>
  );
}
