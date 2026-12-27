import { ThreeCanvas } from "@remotion/three";
import { Check, X } from "lucide-react";
import { useContext, useMemo } from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useRemotionEnvironment, useVideoConfig } from "remotion";
import { OrthographicCamera } from "three";
import { defineScene } from "@/scene-kit/define-scene";
import { textDirection } from "@/scene-kit/direction";
import { EditableText } from "@/scene-kit/editable-text";
import { field } from "@/scene-kit/fields";
import { PresenterContext, SceneContext, useBackground, useEnter, useProgress, useStage } from "@/scene-kit/stage";
import { fonts, usePalette } from "@/scene-kit/theme";
import { Building } from "@/video/city/buildings";
import { projectToScreen, type CameraView } from "@/video/city/camera";
import { CameraHandle, Hotspot } from "@/video/city/hotspot";
import { DEFAULT_STYLE } from "@/core/project";
import { findRoute, PLACES, pointOnRoute, SCENERY, type PlaceId, type Point } from "@/video/city/map";
import { CityModel, MODELS } from "@/video/city/models";
import { GroundRing } from "@/video/city/parts";
import { PRESENTER_ITEM, placePresenter } from "@/video/presenter-place";
import { CameraRig, Car, Ground, Lights, Signal } from "@/video/city/world";

type Ending = "glow" | "success" | "error";

interface CityProps {
  headline: string;
  from: PlaceId;
  to: PlaceId;
  traveler: "car" | "signal" | "none";
  shot: "follow" | "overview";
  ending: Ending;
  label: string;
  zoom: number;
  angle: number;
  panX: number;
  panY: number;
}

const RING_COLOR = { glow: "#ffc857", success: "#1f9d6f", error: "#d93a45" } as const satisfies Record<Ending, string>;
const PLACE_IDS = Object.keys(PLACES) as PlaceId[];
const CITY_CENTER = [0, -1] as const;
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/**
 * One shot in the shared 3D city. Every shot starts and ends at the same zoom
 * and angle, so a shot that starts where the last one ended looks continuous.
 */
function City({ headline, from, to, traveler, shot, ending, label, ...cameraMove }: CityProps) {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const { isRendering } = useRemotionEnvironment();
  const stage = useStage();
  const { width, height, unit, content } = stage;
  const palette = usePalette();
  const background = useBackground(palette.sky);
  const headlineIn = useEnter(4);
  const time = frame / fps;
  const staysPut = from === to;
  const scene = useContext(SceneContext);
  const styleOf = (object: string) => scene?.styles[`3d.${object}`] ?? DEFAULT_STYLE;
  const positionOf = (place: PlaceId) => {
    const { x, y } = styleOf(place);
    return [PLACES[place].building[0] + x, PLACES[place].building[1] + y] as const;
  };
  const places = PLACE_IDS.map((place) => ({ place, position: positionOf(place), style: styleOf(place) })).filter(
    ({ style }) => !style.hidden,
  );
  // The starting trees and houses plus everything added by hand, with changes applied.
  const things = [...SCENERY, ...(scene?.objects ?? []).map((object) => ({ ...object, size: 1, color: null }))]
    .map((thing) => ({ thing, style: styleOf(thing.id) }))
    .filter(({ thing, style }) => !style.hidden && MODELS[thing.model])
    .map(({ thing, style }) => ({
      ...thing,
      x: thing.x + style.x,
      z: thing.z + style.y,
      size: thing.size * style.scale,
      turn: style.rotate,
      color: style.color ?? thing.color,
    }));
  const travelerStyle = styleOf("traveler");
  const hasTraveler = traveler !== "none" && !staysPut && !travelerStyle.hidden;

  const travel = useProgress(0.1, 0.58);
  const route = useMemo(() => findRoute(from, to), [from, to]);
  const { point, heading } = pointOnRoute(route, travel);

  const arrivalFrame = (staysPut ? 0.3 : 0.58) * durationInFrames;
  const arrival = spring({ frame: frame - arrivalFrame, fps, config: { damping: 11, stiffness: 150 } });
  const share = frame / durationInFrames;
  const pullBack = interpolate(share, [0, 0.22, 0.6, 0.88], [0, 1, 1, 0], clamp);
  const easedPullBack = pullBack * pullBack * (3 - 2 * pullBack);

  const baseZoom = Math.min(content.width, content.height) / 14.5;
  const overviewZoom = Math.min(content.width / 38, content.height / 30);
  const zoomShare = shot === "overview" ? overviewZoom / baseZoom : 0.8;
  const towardCenter = shot === "overview" ? easedPullBack : 0;

  // Look between the road and the building so both stay in frame.
  const focusOf = (place: PlaceId) => {
    const { stop, building } = PLACES[place];
    return [(stop[0] + building[0]) / 2, (stop[1] + building[1]) / 2] as const;
  };
  const cameraRoute = [
    mix(focusOf(from)[0], focusOf(to)[0], travel),
    mix(focusOf(from)[1], focusOf(to)[1], travel),
  ] as const;
  // Follow the traveler mid-way, and settle on the places at both ends.
  const onTraveler = staysPut ? 0 : Math.sin(Math.PI * travel);
  const target = [
    mix(mix(cameraRoute[0], point[0], onTraveler), CITY_CENTER[0], towardCenter),
    mix(mix(cameraRoute[1], point[1], onTraveler), CITY_CENTER[1], towardCenter),
  ] as const;

  // Step aside for the presenter, so nothing important happens behind them. The far view shows it all anyway.
  const presenter = useContext(PresenterContext);
  const person = presenter && scene?.showPresenter && placePresenter(stage, presenter, scene.styles[PRESENTER_ITEM]);
  const personAt = person ? (person.left + person.width / 2 - content.left) / content.width - 0.5 : 0;
  const aside = Math.abs(personAt) < 0.1 ? 0 : -Math.sign(personAt) * 0.32 * (person ? person.width : 0);

  const view: CameraView = {
    target,
    targetHeight: 2,
    zoom: (cameraMove.zoom / 100) * baseZoom * mix(1, zoomShare, staysPut ? 0 : easedPullBack),
    azimuth: Math.PI / 4 + (cameraMove.angle * Math.PI) / 180 + Math.sin(Math.PI * share) * 0.12,
    width,
    height,
    center: {
      x: content.left + content.width / 2 + aside * (1 - towardCenter) + cameraMove.panX * unit,
      y: content.top + content.height * 0.6 + cameraMove.panY * unit,
    },
  };
  const nearness = ([x, z]: Point) => x * Math.sin(view.azimuth) + z * Math.cos(view.azimuth);

  const camera = useMemo(() => Object.assign(new OrthographicCamera(), { manual: true }), []);

  const passingGateway = Math.abs(point[0] - PLACES.gateway.building[0]);
  const throughGateway = point[1] === PLACES.gateway.stop[1] && !(to === "gateway" && ending !== "success");
  const barrier = Math.max(
    throughGateway && !staysPut && to !== "gateway" ? interpolate(passingGateway, [2.6, 5], [1, 0], clamp) : 0,
    to === "gateway" && ending === "success" ? Math.min(1, arrival) : 0,
    from === "gateway" && !staysPut ? interpolate(passingGateway, [2.6, 5], [1, 0], clamp) : 0,
  );
  const press =
    from === "phone" && staysPut ? interpolate(frame - arrivalFrame, [-6, 0, 8, 16], [0, 1, 1, 0], clamp) : 0;

  const destination = PLACES[to];
  const [placeX, placeZ] = positionOf(to);
  const ringCenter = to === "gateway" ? destination.stop : [placeX, placeZ];
  const roof = projectToScreen(view, [placeX, destination.height * styleOf(to).scale + 0.9, placeZ]);
  // The label sits on the roof, but never climbs over a two-line headline.
  const badge = { x: roof.x, y: Math.max(roof.y, content.top + (headline ? 260 : 80) * unit) };
  const Icon = ending === "error" ? X : Check;

  return (
    <AbsoluteFill style={{ background, fontFamily: fonts.display, color: palette.ink }}>
      <ThreeCanvas
        width={width}
        height={height}
        orthographic
        camera={camera}
        shadows="percentage"
        flat
        dpr={1}
        frameloop={isRendering ? "never" : "demand"}
      >
        <CameraRig view={view} />
        <Lights />
        <Ground />
        {things.map(({ id, model, x, z, size, turn, color }) => (
          <CityModel
            key={id}
            model={model}
            x={x}
            z={z}
            size={size}
            turn={turn}
            color={color}
            time={MODELS[model].animated ? time : 0}
          />
        ))}
        {places.map(({ place, position, style }) => (
          <Building
            key={place}
            place={place}
            position={position}
            size={style.scale}
            turn={style.rotate}
            color={style.color}
            bounce={place === to ? 1 + Math.max(0, 1 - Math.abs(frame - arrivalFrame - 5) / 5) * 0.05 : 1}
            state={{ time, press, barrier }}
          />
        ))}
        {frame > arrivalFrame &&
          [0, 0.33, 0.66].map((offset) => {
            const wave = ((frame - arrivalFrame) / (fps * 1.8) + offset) % 1;
            return (
              <GroundRing
                key={offset}
                x={ringCenter[0]}
                z={ringCenter[1]}
                radius={2.6 + wave * 4}
                thickness={0.07}
                opacity={Math.min(1, arrival) * (1 - wave) * 0.85}
                color={RING_COLOR[ending]}
              />
            );
          })}
        {traveler === "car" && hasTraveler && (
          <Car
            x={point[0]}
            z={point[1]}
            size={travelerStyle.scale}
            color={travelerStyle.color}
            heading={heading}
            time={travel > 0 && travel < 1 ? time : 0}
          />
        )}
        {traveler === "signal" && hasTraveler && (
          <Signal x={point[0]} z={point[1]} size={travelerStyle.scale} color={travelerStyle.color} time={time} />
        )}
      </ThreeCanvas>

      <CameraHandle />
      {/* Nearest last, so a click lands on the object in front. */}
      {[
        ...places.map(({ place, position, style }) => ({
          item: `3d.${place}`,
          position,
          width: PLACES[place].width * style.scale,
          height: PLACES[place].height * style.scale,
        })),
        ...things.map(({ id, model, x, z, size }) => ({
          item: `3d.${id}`,
          position: [x, z] as const,
          width: MODELS[model].width * size,
          height: MODELS[model].height * size,
        })),
      ]
        .toSorted((a, b) => nearness(a.position) - nearness(b.position))
        .map((spot) => (
          <Hotspot key={spot.item} view={view} {...spot} />
        ))}
      {hasTraveler && (
        <Hotspot
          item="3d.traveler"
          view={view}
          position={point}
          width={2.2 * travelerStyle.scale}
          height={1.3 * travelerStyle.scale}
          fixed
        />
      )}

      {headline && (
        <EditableText
          item="headline"
          style={{
            position: "absolute",
            // Arabic starts from the right.
            ...(textDirection(headline) === "rtl"
              ? { right: width - content.left - content.width }
              : { left: content.left }),
            top: content.top,
            maxWidth: content.width,
            background: palette.white,
            borderRadius: 26 * unit,
            padding: `${20 * unit}px ${32 * unit}px ${24 * unit}px`,
            fontSize: 60 * unit,
            fontWeight: 800,
            lineHeight: 1.05,
            letterSpacing: "-0.025em",
            opacity: headlineIn,
            transform: `translateY(${(1 - headlineIn) * 30 * unit}px)`,
          }}
        >
          {headline}
        </EditableText>
      )}

      {label && (
        <EditableText
          item="label"
          style={{
            position: "absolute",
            left: badge.x,
            top: badge.y,
            transform: `translate(-50%, -100%) scale(${arrival})`,
            transformOrigin: "50% 100%",
            display: "flex",
            alignItems: "center",
            gap: 14 * unit,
            background: palette.white,
            borderRadius: 999,
            padding: `${12 * unit}px ${26 * unit}px`,
            fontSize: 38 * unit,
            fontWeight: 700,
            whiteSpace: "nowrap",
          }}
        >
          {ending !== "glow" && <Icon size={42 * unit} strokeWidth={3.5} color={RING_COLOR[ending]} />}
          {label}
        </EditableText>
      )}
    </AbsoluteFill>
  );
}

const placeOptions = Object.fromEntries(PLACE_IDS.map((id) => [id, PLACES[id].name])) as Record<PlaceId, string>;

export default defineScene({
  id: "city",
  name: "3D city",
  description: "The camera follows a request through one 3D city. Start each scene where the last one ended.",
  dimension: "3D",
  fields: {
    headline: field.text({ label: "Headline", default: "Follow the request" }),
    from: field.select({ label: "Starts at", options: placeOptions, default: "phone" }),
    to: field.select({ label: "Goes to", options: placeOptions, default: "gateway" }),
    traveler: field.select({
      label: "What travels",
      options: { car: "Car", signal: "Glowing signal", none: "Nothing" },
      default: "car",
    }),
    shot: field.select({
      label: "Camera",
      options: { follow: "Follow closely", overview: "Pull back to see the city" },
      default: "follow",
    }),
    label: field.text({ label: "Label on arrival", default: "Checked" }),
    ending: field.select({
      label: "On arrival",
      options: { glow: "Glow", success: "Green check", error: "Red cross" },
      default: "success",
    }),
    zoom: field.number({ label: "Camera zoom", unit: "%", slider: true, min: 40, max: 250, default: 100 }),
    angle: field.number({ label: "Turn the camera", unit: "°", slider: true, min: -180, max: 180, default: 0 }),
    panX: field.number({ label: "Slide the view sideways", slider: true, min: -1000, max: 1000, default: 0 }),
    panY: field.number({
      label: "Slide the view up or down",
      hint: "You can also drag any empty spot of the city on the video.",
      slider: true,
      min: -1000,
      max: 1000,
      default: 0,
    }),
  },
  Component: City,
});
