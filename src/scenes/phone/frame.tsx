import { BatteryFull, Signal, Wifi } from "lucide-react";
import { createContext, useContext, type ReactNode } from "react";
import { spring, useCurrentFrame, useVideoConfig } from "remotion";
import { useStage, type StageInfo } from "@/scene-kit/stage";
import { usePalette } from "@/scene-kit/theme";
import { ICONS } from "@/video/icons";

/** The phone is always drawn on this grid, then sized to the video. */
export const PHONE = { width: 640, height: 1032, bezel: 16 };

/** Real pixels per step of the phone's grid. */
export const PhoneUnit = createContext(1);
export const usePhoneUnit = () => useContext(PhoneUnit);

/** The phone stands in the middle in every format, so it stays put from scene to scene. */
export function placePhone({ unit, content }: StageInfo) {
  const k = Math.min((PHONE.width * unit * 1.1) / PHONE.width, content.height / PHONE.height);
  const width = PHONE.width * k;
  const height = PHONE.height * k;
  return {
    k,
    width,
    height,
    left: content.left + (content.width - width) / 2,
    top: content.top + (content.height - height) / 2,
  };
}

/** 0 to 1 with a small bounce, starting at a share of the scene. */
export function usePopAt() {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  return (share: number) =>
    spring({ frame: frame - share * durationInFrames, fps, config: { damping: 15, stiffness: 130 } });
}

/** When line `index` of `count` appears: spread over the scene, with time left to read the last one. */
export const lineTime = (index: number, count: number) => 0.06 + (index / Math.max(1, count)) * 0.86;

/** Reads "cart: My cart" as an icon and a label. */
export function parseIcon(line: string) {
  const [first, ...rest] = line.split(":");
  const Icon = Object.hasOwn(ICONS, first.trim().toLowerCase()) ? ICONS[first.trim().toLowerCase()] : undefined;
  return Icon && rest.length > 0 ? { Icon, label: rest.join(":").trim() } : { Icon: ICONS.star, label: line.trim() };
}

export function PhoneFrame({ screen, ink, children }: { screen: string; ink: string; children: ReactNode }) {
  const palette = usePalette();
  const place = placePhone(useStage());
  const { k } = place;
  return (
    <PhoneUnit.Provider value={k}>
      <div
        style={{
          position: "absolute",
          left: place.left,
          top: place.top,
          width: place.width,
          height: place.height,
          padding: PHONE.bezel * k,
          borderRadius: 88 * k,
          background: "#10162a",
          boxShadow: `0 ${30 * k}px ${70 * k}px rgba(16, 22, 42, 0.35)`,
        }}
      >
        <div
          style={{
            position: "relative",
            width: "100%",
            height: "100%",
            overflow: "hidden",
            borderRadius: 72 * k,
            background: screen,
            color: palette.ink,
          }}
        >
          {children}
          <div
            style={{
              position: "absolute",
              insetInline: 0,
              top: 0,
              height: 62 * k,
              padding: `0 ${44 * k}px`,
              display: "flex",
              direction: "ltr",
              alignItems: "center",
              justifyContent: "space-between",
              color: ink,
              fontSize: 25 * k,
              fontWeight: 700,
            }}
          >
            9:41
            <div style={{ display: "flex", gap: 8 * k }}>
              <Signal size={26 * k} />
              <Wifi size={26 * k} />
              <BatteryFull size={28 * k} />
            </div>
          </div>
          <div
            style={{
              position: "absolute",
              left: "50%",
              top: 16 * k,
              width: 150 * k,
              height: 34 * k,
              marginLeft: -75 * k,
              borderRadius: 99,
              background: "#10162a",
            }}
          />
        </div>
      </div>
    </PhoneUnit.Provider>
  );
}
