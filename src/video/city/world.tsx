import { useThree } from "@react-three/fiber";
import { memo, useLayoutEffect } from "react";
import { OrthographicCamera } from "three";
import { palette } from "@/scene-kit/theme";
import { applyView, type CameraView } from "./camera";
import { ROADS, type Point } from "./map";
import { Box, Cylinder } from "./parts";

const ROAD_WIDTH = 2.6;

function Road({ from, to }: { from: Point; to: Point }) {
  const alongX = from[1] === to[1];
  const length = Math.abs(alongX ? to[0] - from[0] : to[1] - from[1]);
  const center: [number, number, number] = [(from[0] + to[0]) / 2, 0, (from[1] + to[1]) / 2];
  const dashes = Math.floor(length / 1.8);
  return (
    <group position={center}>
      <Box
        size={alongX ? [length + ROAD_WIDTH, 0.1, ROAD_WIDTH] : [ROAD_WIDTH, 0.1, length + ROAD_WIDTH]}
        color={palette.road}
        radius={0.04}
      />
      {Array.from({ length: dashes }, (_, index) => {
        const offset = (index - (dashes - 1) / 2) * 1.8;
        return (
          <mesh key={index} position={alongX ? [offset, 0.06, 0] : [0, 0.06, offset]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={alongX ? [0.8, 0.12] : [0.12, 0.8]} />
            <meshBasicMaterial color={palette.roadLine} />
          </mesh>
        );
      })}
    </group>
  );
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

/** Ground, roads, trees and houses. Never changes, so React can skip it. */
export const Scenery = memo(function Scenery() {
  return (
    <group>
      <Box size={[50, 1, 42]} position={[1, -0.53, -2]} color={palette.ground} radius={0.4} />
      <Box size={[50, 1.6, 42]} position={[1, -1.9, -2]} color={palette.groundEdge} radius={0.4} />
      {ROADS.map(([from, to], index) => (
        <Road key={index} from={from} to={to} />
      ))}
      {TREES.map(([x, z, size], index) => (
        <group key={index} position={[x, 0, z]} scale={size}>
          <Cylinder radius={0.16} height={1} position={[0, 0.5, 0]} color="#b98d6b" segments={10} />
          <mesh position={[0, 1.75, 0]} castShadow>
            <icosahedronGeometry args={[1, 3]} />
            <meshStandardMaterial color={index % 3 ? palette.leaf : "#94d1a8"} roughness={0.9} />
          </mesh>
        </group>
      ))}
      {HOUSES.map(([x, z, height, color], index) => (
        <group key={index} position={[x, 0, z]}>
          <Box size={[2.8, height, 2.8]} position={[0, height / 2, 0]} color={color} />
          <Box size={[3.1, 0.3, 3.1]} position={[0, height + 0.12, 0]} color={palette.white} />
          <Box size={[0.1, 0.7, 0.7]} position={[1.4, height * 0.6, 0.6]} color="#8fb4d9" radius={0.03} />
          <Box size={[0.7, 0.7, 0.1]} position={[-0.5, height * 0.6, 1.4]} color="#8fb4d9" radius={0.03} />
        </group>
      ))}
    </group>
  );
});

export function Lights() {
  return (
    <>
      <hemisphereLight args={["#ffffff", "#b9d8c6", 1.9]} />
      <directionalLight
        position={[-14, 34, 20]}
        intensity={2.1}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.04}
        shadow-camera-left={-34}
        shadow-camera-right={34}
        shadow-camera-top={34}
        shadow-camera-bottom={-34}
        shadow-camera-far={110}
      />
    </>
  );
}

/** Moves the real camera to the view worked out for this frame. */
export function CameraRig({ view }: { view: CameraView }) {
  const camera = useThree((state) => state.camera);
  const invalidate = useThree((state) => state.invalidate);
  useLayoutEffect(() => {
    if (!(camera instanceof OrthographicCamera)) return;
    applyView(camera, view);
    invalidate();
  }, [camera, view, invalidate]);
  return null;
}

interface TravelerProps {
  x: number;
  z: number;
  size: number;
  color: string | null;
  time: number;
}

export function Car({ x, z, size, color, heading, time }: TravelerProps & { heading: number }) {
  return (
    <group position={[x, 0.05 + Math.abs(Math.sin(time * 9)) * 0.04, z]} rotation={[0, heading, 0]} scale={size}>
      <Box size={[2.1, 0.55, 1.15]} position={[0, 0.55, 0]} color={color ?? palette.coral} radius={0.2} />
      <Box size={[1.1, 0.5, 0.95]} position={[-0.1, 1, 0]} color={palette.white} radius={0.18} />
      <Box size={[0.08, 0.3, 0.75]} position={[0.47, 1, 0]} color="#8fb4d9" radius={0.03} />
      <Box size={[0.08, 0.16, 0.8]} position={[1.04, 0.6, 0]} color={palette.sun} emissive="#a87400" radius={0.03} />
      {[-0.65, 0.65].flatMap((wheelX) =>
        [-0.55, 0.55].map((wheelZ) => (
          <mesh key={`${wheelX}${wheelZ}`} position={[wheelX, 0.28, wheelZ]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.28, 0.28, 0.2, 20]} />
            <meshStandardMaterial color={palette.ink} />
          </mesh>
        )),
      )}
    </group>
  );
}

export function Signal({ x, z, size, color, time }: TravelerProps) {
  return (
    <mesh position={[x, 1.1 + Math.sin(time * 6) * 0.12, z]} scale={size} castShadow>
      <sphereGeometry args={[0.55, 32, 32]} />
      <meshStandardMaterial color={color ?? palette.sun} emissive={color ?? "#d98a00"} emissiveIntensity={0.7} />
    </mesh>
  );
}
