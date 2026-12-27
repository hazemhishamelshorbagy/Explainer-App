"use client";

import { useState } from "react";
import { Button, LabeledField } from "@/components/ui";
import type { Scene } from "@/core/project";
import { getSceneDefinition } from "@/scene-kit/registry";
import { FieldInput } from "./field-input";
import { ItemPanel } from "./item-panel";
import { describeItem } from "./items";
import { LookPicker } from "./look-picker";
import { useEditor } from "./store";
import { SceneStyle, VideoStyle } from "./style-settings";
import { VoicePanel } from "./voice-panel";

export function Inspector() {
  const scene = useEditor((state) => state.project.scenes.find(({ id }) => id === state.selectedId));
  const selectedItem = useEditor((state) => state.selectedItem);
  if (!scene) return null;
  const details = selectedItem && describeItem(scene, selectedItem);

  return (
    <section
      aria-label="Scene settings"
      className="space-y-6 border-border bg-surface p-5 max-lg:border-t lg:min-h-0 lg:overflow-y-auto lg:border-l"
    >
      {selectedItem && details ? (
        <ItemPanel key={`${scene.id}-${selectedItem}`} scene={scene} item={selectedItem} details={details} />
      ) : (
        <SceneSettings scene={scene} />
      )}
    </section>
  );
}

function SceneSettings({ scene }: { scene: Scene }) {
  const updateScene = useEditor((state) => state.updateScene);
  const [picking, setPicking] = useState(false);
  const definition = getSceneDefinition(scene.type);
  return (
    <>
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
        hint="Shown a few words at a time. Changing it here doesn't change the voice. Leave it empty for no caption."
        action={
          scene.caption !== scene.narration && (
            <span className="flex gap-3 text-xs font-semibold text-accent">
              {scene.caption.trim() && (
                <button
                  type="button"
                  className="underline underline-offset-2"
                  onClick={() => updateScene(scene.id, { narration: scene.caption })}
                >
                  Say this text
                </button>
              )}
              <button
                type="button"
                className="underline underline-offset-2"
                onClick={() => updateScene(scene.id, { caption: scene.narration })}
              >
                Copy the script
              </button>
            </span>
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
      <SceneStyle scene={scene} />
      <VideoStyle />
    </>
  );
}
