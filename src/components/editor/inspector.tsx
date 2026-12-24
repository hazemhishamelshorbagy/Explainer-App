"use client";

import { useState } from "react";
import { Button, LabeledField } from "@/components/ui";
import { getSceneDefinition } from "@/scene-kit/registry";
import { FieldInput } from "./field-input";
import { LookPicker } from "./look-picker";
import { useEditor } from "./store";
import { VoicePanel } from "./voice-panel";

export function Inspector() {
  const scene = useEditor((state) => state.project.scenes.find(({ id }) => id === state.selectedId));
  const updateScene = useEditor((state) => state.updateScene);
  const [picking, setPicking] = useState(false);
  if (!scene) return null;
  const definition = getSceneDefinition(scene.type);

  return (
    <section
      aria-label="Scene settings"
      className="space-y-6 border-border bg-surface p-5 max-lg:border-t lg:min-h-0 lg:overflow-y-auto lg:border-l"
    >
      <LabeledField label="What you'll say">
        {(input) => (
          <textarea
            {...input}
            rows={4}
            maxLength={5000}
            placeholder="Write it the way you'd say it to a friend."
            value={scene.narration}
            onChange={(event) => {
              const narration = event.target.value;
              // The caption follows the script until you edit it separately.
              const caption = scene.caption === scene.narration ? narration : scene.caption;
              updateScene(scene.id, { narration, caption });
            }}
          />
        )}
      </LabeledField>

      <VoicePanel key={scene.id} scene={scene} />

      <LabeledField
        label="Caption on screen"
        hint="Shown a few words at a time. Leave it empty for no caption."
        action={
          scene.caption !== scene.narration && (
            <button
              type="button"
              className="text-xs font-semibold text-accent underline underline-offset-2"
              onClick={() => updateScene(scene.id, { caption: scene.narration })}
            >
              Copy the script
            </button>
          )
        }
      >
        {(input) => (
          <textarea
            {...input}
            rows={2}
            maxLength={5000}
            value={scene.caption}
            onChange={(event) => updateScene(scene.id, { caption: event.target.value })}
          />
        )}
      </LabeledField>

      <div className="space-y-4 border-t border-border pt-5">
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-sm font-semibold">Look: {definition?.name ?? "missing"}</h3>
          <Button onClick={() => setPicking(true)}>Change look</Button>
        </div>
        {definition &&
          Object.entries(definition.fields).map(([key, field]) => (
            <FieldInput
              key={`${scene.id}-${key}`}
              field={field}
              stored={scene.values[key]}
              onChange={(value) => updateScene(scene.id, { values: { ...scene.values, [key]: value } })}
            />
          ))}
      </div>

      {picking && (
        <LookPicker
          current={scene.type}
          onClose={() => setPicking(false)}
          onPick={(type) => {
            updateScene(scene.id, { type });
            setPicking(false);
          }}
        />
      )}
    </section>
  );
}
