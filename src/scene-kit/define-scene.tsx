import type { ComponentType, ReactNode } from "react";
import type { FieldValue } from "@/core/project";
import { resolveValues, type Fields, type ValuesOf } from "./fields";

export interface SceneDefinition {
  /** Saved inside projects, so never change it once a look is in use. */
  id: string;
  name: string;
  description: string;
  dimension: "2D" | "3D";
  fields: Fields;
  render: (stored: Record<string, FieldValue>) => ReactNode;
}

/** Declares a look. Export the result as the default export of a file in src/scenes. */
export function defineScene<F extends Fields>(options: {
  id: string;
  name: string;
  description: string;
  dimension: "2D" | "3D";
  fields: F;
  Component: ComponentType<ValuesOf<F>>;
}): SceneDefinition {
  const { Component, ...definition } = options;
  return {
    ...definition,
    render: (stored) => <Component {...resolveValues(options.fields, stored)} />,
  };
}
