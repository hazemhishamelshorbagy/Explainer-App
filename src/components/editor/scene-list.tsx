"use client";

import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import clsx from "clsx";
import { Copy, GripVertical, LoaderCircle, Mic, MicOff, Plus, Trash2 } from "lucide-react";
import { useEffect, useRef } from "react";
import { Button, IconButton } from "@/components/ui";
import { isVoiceOld, type Scene } from "@/core/project";
import { formatDuration, sceneFrames } from "@/core/timeline";
import { getSceneDefinition } from "@/scene-kit/registry";
import { useSpeech } from "@/voice/cloned-voice";
import { CloneAll } from "./clone-all";
import { useEditor } from "./store";

function SceneRow({ scene, index, canDelete }: { scene: Scene; index: number; canDelete: boolean }) {
  const isSpeaking = useSpeech((jobs) => jobs[scene.id] !== undefined);
  const selected = useEditor((state) => state.selectedId === scene.id);
  const select = useEditor((state) => state.select);
  const duplicate = useEditor((state) => state.duplicateScene);
  const remove = useEditor((state) => state.removeScene);
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({
    id: scene.id,
  });
  const number = index + 1;

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={clsx(
        "flex items-stretch rounded-xl border bg-surface",
        selected ? "border-accent ring-1 ring-accent" : "border-border",
        isDragging && "z-10 opacity-80",
      )}
    >
      <button
        type="button"
        ref={setActivatorNodeRef}
        {...attributes}
        {...listeners}
        aria-label={`Move scene ${number}`}
        className="grid w-7 flex-none cursor-grab touch-none place-items-center rounded-l-xl text-muted hover:bg-accent-soft"
      >
        <GripVertical aria-hidden className="size-4" />
      </button>
      <button
        type="button"
        aria-current={selected}
        onClick={() => select(scene.id)}
        className="min-w-0 flex-1 py-2.5 pl-1 text-left"
      >
        <span className="line-clamp-2 text-sm leading-snug font-medium">
          {number}. {scene.narration.trim() || <span className="text-muted">Nothing written yet</span>}
        </span>
        <span className="mt-1 flex items-center gap-1.5 text-xs text-muted tabular-nums">
          {getSceneDefinition(scene.type)?.name ?? "Missing look"}, {formatDuration(sceneFrames(scene))}
          {isSpeaking && (
            <LoaderCircle role="img" aria-label="Making the voice" className="size-3.5 animate-spin text-accent" />
          )}
          {!isSpeaking &&
            scene.clip &&
            (isVoiceOld(scene) ? (
              <MicOff role="img" aria-label="The voice says the old text" className="size-3.5 text-danger" />
            ) : (
              <Mic role="img" aria-label="Voice recorded" className="size-3.5 text-success" />
            ))}
        </span>
      </button>
      <div className="flex flex-col justify-center pr-1">
        <IconButton label={`Duplicate scene ${number}`} className="size-7" onClick={() => duplicate(scene.id)}>
          <Copy aria-hidden className="size-3.5" />
        </IconButton>
        <IconButton
          label={`Delete scene ${number}`}
          className="size-7"
          disabled={!canDelete}
          onClick={() => remove(scene.id)}
        >
          <Trash2 aria-hidden className="size-3.5" />
        </IconButton>
      </div>
    </li>
  );
}

export function SceneList() {
  const scenes = useEditor((state) => state.project.scenes);
  const addScene = useEditor((state) => state.addScene);
  const moveScene = useEditor((state) => state.moveScene);
  const selectedIndex = useEditor((state) => state.project.scenes.findIndex(({ id }) => id === state.selectedId));
  const list = useRef<HTMLOListElement>(null);

  // A long video has more scenes than fit. Keep the selected one in sight, but only where
  // the list scrolls by itself: on a small screen this would move the whole page.
  useEffect(() => {
    const box = list.current?.closest("section");
    if (box && box.scrollHeight > box.clientHeight) {
      list.current?.children[selectedIndex]?.scrollIntoView({ block: "nearest" });
    }
  }, [selectedIndex]);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (over) moveScene(String(active.id), String(over.id));
  };

  return (
    <section aria-label="Scenes" className="flex flex-col gap-3 p-4 lg:min-h-0 lg:overflow-y-auto">
      <CloneAll />
      <DndContext id="scenes" sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
        <SortableContext items={scenes} strategy={verticalListSortingStrategy}>
          <ol ref={list} className="space-y-2">
            {scenes.map((scene, index) => (
              <SceneRow key={scene.id} scene={scene} index={index} canDelete={scenes.length > 1} />
            ))}
          </ol>
        </SortableContext>
      </DndContext>
      <Button onClick={addScene}>
        <Plus aria-hidden className="size-4" />
        Add scene
      </Button>
    </section>
  );
}
