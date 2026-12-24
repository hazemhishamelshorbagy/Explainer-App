"use client";

import { LabeledField, SliderInput } from "@/components/ui";
import type { FieldValue } from "@/core/project";
import { resolveValue, type Field } from "@/scene-kit/fields";

/** Draws the right input for a field a look declared. */
export function FieldInput({
  field,
  stored,
  onChange,
}: {
  field: Field;
  stored: FieldValue | undefined;
  onChange: (value: FieldValue) => void;
}) {
  const value = resolveValue(field, stored);
  const hint = "hint" in field ? field.hint : undefined;
  return (
    <LabeledField label={"unit" in field && field.unit ? `${field.label} (${field.unit})` : field.label} hint={hint}>
      {(input) => {
        switch (field.kind) {
          case "text":
            return (
              <input {...input} type="text" value={String(value)} onChange={(event) => onChange(event.target.value)} />
            );
          case "code":
            return (
              <textarea
                {...input}
                className={`${input.className} font-mono`}
                rows={10}
                wrap="off"
                spellCheck={false}
                value={String(value)}
                onChange={(event) => onChange(event.target.value)}
              />
            );
          case "lines":
            return (
              <textarea
                {...input}
                rows={3}
                value={Array.isArray(value) ? value.join("\n") : ""}
                onChange={(event) => onChange(event.target.value.split("\n"))}
              />
            );
          case "number":
            if (field.slider) {
              return (
                <SliderInput
                  id={input.id}
                  describedBy={input["aria-describedby"]}
                  min={field.min}
                  max={field.max}
                  value={Number(value)}
                  onChange={onChange}
                />
              );
            }
            return (
              <input
                {...input}
                type="number"
                min={field.min}
                max={field.max}
                value={Number(value)}
                onChange={(event) => {
                  if (!Number.isNaN(event.target.valueAsNumber)) onChange(event.target.valueAsNumber);
                }}
              />
            );
          case "select":
            return (
              <select {...input} value={String(value)} onChange={(event) => onChange(event.target.value)}>
                {Object.entries(field.options).map(([option, label]) => (
                  <option key={option} value={option}>
                    {label}
                  </option>
                ))}
              </select>
            );
        }
      }}
    </LabeledField>
  );
}
