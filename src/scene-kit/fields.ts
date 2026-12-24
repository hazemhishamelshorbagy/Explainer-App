import type { FieldValue } from "@/core/project";

/**
 * A scene describes its editable fields with these builders. The editor draws
 * the form from them, and TypeScript works out the component's props from them.
 */
export interface TextField {
  kind: "text";
  label: string;
  default: string;
}
export interface CodeField {
  kind: "code";
  label: string;
  default: string;
}
export interface LinesField {
  kind: "lines";
  label: string;
  hint?: string;
  /** Start of a line that isn't shown, e.g. "bank: ". Kept when the line is edited on the video. */
  prefix?: RegExp;
  default: string[];
}
export interface NumberField {
  kind: "number";
  label: string;
  hint?: string;
  min: number;
  max: number;
  /** Draws a slider next to the number. */
  slider?: boolean;
  /** Shown after the label, e.g. "%". */
  unit?: string;
  default: number;
}
export interface SelectField<V extends string = string> {
  kind: "select";
  label: string;
  options: Record<V, string>;
  default: V;
}

export type Field = TextField | CodeField | LinesField | NumberField | SelectField;
export type Fields = Record<string, Field>;

export type ValueOf<F> =
  F extends SelectField<infer V> ? V : F extends LinesField ? string[] : F extends NumberField ? number : string;

export type ValuesOf<F extends Fields> = { [K in keyof F]: ValueOf<F[K]> };

export const field = {
  text: (options: Omit<TextField, "kind">): TextField => ({ kind: "text", ...options }),
  code: (options: Omit<CodeField, "kind">): CodeField => ({ kind: "code", ...options }),
  lines: (options: Omit<LinesField, "kind">): LinesField => ({ kind: "lines", ...options }),
  number: (options: Omit<NumberField, "kind">): NumberField => ({ kind: "number", ...options }),
  select: <V extends string>(options: {
    label: string;
    options: Record<V, string>;
    default: NoInfer<V>;
  }): SelectField<V> => ({ kind: "select", ...options }),
};

/** The stored value if it still fits the field, otherwise the field's default. */
export function resolveValue(target: Field, stored: FieldValue | undefined): FieldValue {
  switch (target.kind) {
    case "text":
    case "code":
      return typeof stored === "string" ? stored : target.default;
    case "lines":
      return Array.isArray(stored) ? stored : target.default;
    case "number":
      return typeof stored === "number" && Number.isFinite(stored)
        ? Math.min(target.max, Math.max(target.min, stored))
        : target.default;
    case "select":
      return typeof stored === "string" && Object.hasOwn(target.options, stored) ? stored : target.default;
  }
}

export function resolveValues<F extends Fields>(fields: F, stored: Record<string, FieldValue>): ValuesOf<F> {
  const entries = Object.entries(fields).map(([key, target]) => [key, resolveValue(target, stored[key])]);
  // resolveValue returns the matching type for each field kind, which
  // Object.fromEntries can't express.
  return Object.fromEntries(entries) as ValuesOf<F>;
}
