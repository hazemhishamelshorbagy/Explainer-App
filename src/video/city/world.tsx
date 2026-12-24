import { useThree } from "@react-three/fiber";
import { memo, useLayoutEffect } from "react";
import { OrthographicCamera } from "three";
import { usePalette } from "@/scene-kit/theme";
import { applyView, type CameraView } from "./camera";
import { ROADS, type Point } from "./map";
import { Box } from "./parts";

const ROAD_WIDTH = 2.6;

function Road({ from, to }: { from: Point; to: Point }) {
  const palette = usePalette();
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

/** Ground and roads. Only changes with the theme, so React can skip it. */
export const Ground = memo(function Ground() {
  const palette = usePalette();
  return (
    <group>
      <Box size={[50, 1, 42]} position={[1, -0.53, -2]} color={palette.ground} radius={0.4} />
      <Box size={[50, 1.6, 42]} position={[1, -1.9, -2]} color={palette.groundEdge} radius={0.4} />
      {ROADS.map(([from, to], index) => (
        <Road key={index} from={from} to={to} />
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
  const palette = usePalette();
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
  const palette = usePalette();
  return (
    <mesh position={[x, 1.1 + Math.sin(time * 6) * 0.12, z]} scale={size} castShadow>
      <sphereGeometry args={[0.55, 32, 32]} />
      <meshStandardMaterial color={color ?? palette.sun} emissive={color ?? "#d98a00"} emissiveIntensity={0.7} />
    </mesh>
  );
}
