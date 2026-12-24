import { useContext, useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { EditingContext, type Editing } from "./editing";
import { SceneContext, useStage } from "./stage";

/** Replaces the text with a place to type, in the same font, size and spot. */
function InlineEditor({ editing, initial }: { editing: Editing; initial: string }) {
  const element = useRef<HTMLDivElement>(null);
  const firstText = useRef(initial);
  useEffect(() => {
    const node = element.current;
    if (!node) return;
    // The browser owns this text from here on. React never touches it again.
    node.textContent = firstText.current;
    node.focus({ preventScroll: true });
    window.getSelection()?.selectAllChildren(node);
  }, []);
  return (
    <div
      ref={element}
      contentEditable="plaintext-only"
      suppressContentEditableWarning
      role="textbox"
      aria-label="Text on the video"
      aria-multiline={editing.multiline}
      spellCheck={false}
      onInput={(event) => editing.onText(event.currentTarget.innerText.replace(/\n$/, ""))}
      onKeyDown={(event) => {
        event.stopPropagation(); // the space bar must type, not play
        if (event.key === "Escape" || (event.key === "Enter" && !editing.multiline)) {
          event.preventDefault();
          editing.onDone();
        }
      }}
      style={{ outline: "none", cursor: "text", userSelect: "text", minWidth: "1ch", whiteSpace: "pre-wrap" }}
    />
  );
}

/**
 * Text (or any item) you can click on the video. `item` is the name of the
 * field it shows, or "field.0" for the first line of a list.
 */
export function EditableText({ item, style, children }: { item: string; style?: CSSProperties; children: ReactNode }) {
  const scene = useContext(SceneContext);
  const editing = useContext(EditingContext);
  const { unit } = useStage();
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const custom = scene?.styles[item];
  const isSelected = editing?.target?.item === item && editing.target.sceneId === scene?.id;

  const share = frame / durationInFrames;
  const isVisible = !custom || (share >= custom.from && (share < custom.until || custom.until === 1));
  if (!isVisible && !isSelected) return null;

  return (
    <div
      data-scene={scene?.id}
      data-item={item}
      style={{
        ...style,
        // `translate` and `scale` add to a look's own `transform`, so moving
        // something by hand doesn't break its animation.
        ...(custom && { translate: `${custom.x * unit}px ${custom.y * unit}px`, scale: String(custom.scale) }),
        ...(custom?.color && { color: custom.color }),
        // Selected but not on screen at this moment: a ghost, so it can still be edited.
        ...(!isVisible && { opacity: 0.35 }),
      }}
    >
      {isSelected && editing.text !== null ? <InlineEditor editing={editing} initial={editing.text} /> : children}
    </div>
  );
}
