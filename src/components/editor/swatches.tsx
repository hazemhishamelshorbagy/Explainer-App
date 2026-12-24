"use client";

import { palette } from "@/scene-kit/theme";

const COLORS = [palette.ink, palette.white, palette.coral, palette.sun, palette.blue, palette.success, palette.lilac];

/** A row of colors, any other color, and a way back to the original. */
export function Swatches({
  label,
  value,
  resetLabel,
  onChange,
}: {
  label: string;
  value: string | null;
  /** Text of the button that clears the color. */
  resetLabel: string;
  onChange: (color: string | null) => void;
}) {
  return (
    <div role="group" aria-label={label} className="space-y-1.5">
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold">{label}</p>
        {value && (
          <button type="button" onClick={() => onChange(null)} className="text-xs font-semibold text-accent underline">
            {resetLabel}
          </button>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {COLORS.map((color) => (
          <button
            key={color}
            type="button"
            aria-label={`${label} ${color}`}
            aria-pressed={value === color}
            onClick={() => onChange(color)}
            className="size-7 rounded-full border border-border aria-pressed:ring-2 aria-pressed:ring-accent"
            style={{ background: color }}
          />
        ))}
        <input
          type="color"
          aria-label={`${label}, any color`}
          value={value ?? palette.ink}
          onChange={(event) => onChange(event.target.value)}
          className="h-8 w-10 rounded border border-border bg-surface"
        />
      </div>
    </div>
  );
}
