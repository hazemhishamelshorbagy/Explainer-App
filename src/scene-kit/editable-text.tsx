import { useContext, useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import type { ItemStyle } from "@/core/project";
import { EditingContext, type Editing } from "./editing";
import { combine, countText, motionAt, revealText, STILL } from "./motion";
import { SceneContext, useStage } from "./stage";
import { fonts } from "./theme";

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

const EXIT_FRAMES = 12;
const LETTERS_PER_SECOND = 24;

/** Entrance and exit at this frame, plus how many letters are typed so far. */
function useItemMotion(custom: ItemStyle | undefined, enterKind: ItemStyle["enter"], letters: number) {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const start = Math.round((custom?.from ?? 0) * durationInFrames);
  const end = Math.round((custom?.until ?? 1) * durationInFrames);
  const isVisible = frame >= start && (frame < end || custom?.until === undefined || custom.until === 1);

  const entered = spring({ frame: frame - start, fps, config: { damping: 16, stiffness: 130 } });
  const stays = interpolate(frame, [end - EXIT_FRAMES, end - 1], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.inOut(Easing.quad),
  });
  const motion = combine(motionAt(enterKind ?? "none", entered), motionAt(custom?.exit ?? "none", stays, true));

  // Long text types faster, so it's always finished with time left to read it.
  const typingFrames = Math.min((letters / LETTERS_PER_SECOND) * fps, (end - start) * 0.6);
  const typed = enterKind === "type" ? Math.floor(((frame - start) / Math.max(1, typingFrames)) * letters) : letters;
  return { isVisible, motion, typed };
}

/**
 * Text (or any item) you can click on the video. `item` is the name of the
 * field it shows, or "field.0" for the first line of a list.
 */
export function EditableText({
  item,
  style,
  defaultEnter = null,
  children,
}: {
  item: string;
  style?: CSSProperties;
  /** Entrance used until another one is picked. */
  defaultEnter?: ItemStyle["enter"];
  children: ReactNode;
}) {
  const scene = useContext(SceneContext);
  const editing = useContext(EditingContext);
  const { unit } = useStage();
  const custom = scene?.styles[item];
  const isSelected = editing?.target?.item === item && editing.target.sceneId === scene?.id;
  const enterKind = custom?.enter ?? defaultEnter;
  const letters = enterKind === "type" ? countText(children) : 0;
  const { isVisible, motion: moving, typed } = useItemMotion(custom, enterKind, letters);
  if (!isVisible && !isSelected) return null;

  // A selected item holds still, so it can be edited at any moment.
  const motion = isSelected ? STILL : moving;
  const isMoving = motion !== STILL;
  const ownOpacity = Number(style?.opacity ?? 1);

  return (
    <div
      // Tells the editor what is where. Left out of renders and of a scene that is on its way out.
      {...(editing && { "data-scene": scene?.id, "data-item": item })}
      dir="auto"
      style={{
        ...style,
        // `translate`, `rotate` and `scale` add to a look's own `transform`, so
        // moving something by hand doesn't break its animation.
        ...((custom || isMoving) && {
          translate: `${((custom?.x ?? 0) + motion.x) * unit}px ${((custom?.y ?? 0) + motion.y) * unit}px`,
          rotate: `${custom?.rotate ?? 0}deg`,
          scale: String((custom?.scale ?? 1) * motion.scale),
          opacity: ownOpacity * (custom?.opacity ?? 1) * motion.opacity,
        }),
        ...(custom?.color && { color: custom.color }),
        ...(custom?.font && { fontFamily: fonts[custom.font] }),
        ...(typeof custom?.bold === "boolean" && { fontWeight: custom.bold ? 800 : 400 }),
        ...(custom?.italic && { fontStyle: "italic" }),
        ...(custom?.align && { textAlign: custom.align }),
        ...(custom?.background && {
          background: custom.background,
          // Text that had no box gets one with some room around it.
          ...(style?.padding === undefined && { padding: "0.2em 0.45em", borderRadius: "0.3em" }),
        }),
        // Selected but not on screen at this moment: a ghost, so it can still be edited.
        ...(!isVisible && { opacity: 0.35 }),
      }}
    >
      {isSelected && editing.text !== null ? (
        <InlineEditor editing={editing} initial={editing.text} />
      ) : enterKind === "type" && !isSelected && typed < letters ? (
        revealText(children, typed)
      ) : (
        children
      )}
    </div>
  );
}
