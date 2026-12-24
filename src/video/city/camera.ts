import { OrthographicCamera, Vector3 } from "three";
import type { Point } from "./map";

export interface CameraView {
  target: Point;
  /** Height of the point the camera looks at. */
  targetHeight: number;
  /** Pixels per world unit. */
  zoom: number;
  /** Rotation around the target, in radians. */
  azimuth: number;
  width: number;
  height: number;
  /** Where on screen the target should appear, in pixels. */
  center: { x: number; y: number };
}

const DISTANCE = 70;
/** The classic isometric tilt: all three axes look equally long. */
const ELEVATION = Math.atan(1 / Math.SQRT2);

export function applyView(camera: OrthographicCamera, view: CameraView): void {
  const { target, targetHeight, zoom, azimuth, width, height, center } = view;
  camera.position.set(
    target[0] + Math.sin(azimuth) * Math.cos(ELEVATION) * DISTANCE,
    targetHeight + Math.sin(ELEVATION) * DISTANCE,
    target[1] + Math.cos(azimuth) * Math.cos(ELEVATION) * DISTANCE,
  );
  camera.lookAt(target[0], targetHeight, target[1]);
  // Shift the frustum so the target lands on `center` instead of mid-frame.
  // Bounds are in world units, so zoom stays at 1.
  camera.zoom = 1;
  camera.left = -center.x / zoom;
  camera.right = (width - center.x) / zoom;
  camera.top = center.y / zoom;
  camera.bottom = -(height - center.y) / zoom;
  camera.near = 0.1;
  camera.far = DISTANCE * 3;
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
}

/** Turns a move on screen (in video pixels) into a move on the ground. */
export function screenToGround(dx: number, dy: number, { azimuth, zoom }: Pick<CameraView, "azimuth" | "zoom">): Point {
  const right = dx / zoom;
  // The ground is seen at an angle, so going "down" the screen covers more of it.
  const towardCamera = dy / (zoom * Math.sin(ELEVATION));
  return [
    right * Math.cos(azimuth) + towardCamera * Math.sin(azimuth),
    -right * Math.sin(azimuth) + towardCamera * Math.cos(azimuth),
  ];
}

/** Screen position of a world point, so crisp HTML labels can sit on 3D objects. */
export function projectToScreen(view: CameraView, position: readonly [number, number, number]) {
  const camera = new OrthographicCamera();
  applyView(camera, view);
  const projected = new Vector3(...position).project(camera);
  return { x: ((projected.x + 1) / 2) * view.width, y: ((1 - projected.y) / 2) * view.height };
}
