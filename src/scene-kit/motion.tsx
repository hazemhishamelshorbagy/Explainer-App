import { Children, cloneElement, isValidElement, type ReactElement, type ReactNode } from "react";
import type { ItemStyle } from "@/core/project";

export interface Motion {
  opacity: number;
  /** Design pixels. */
  x: number;
  y: number;
  scale: number;
}

export const STILL: Motion = { opacity: 1, x: 0, y: 0, scale: 1 };

/** Where an item is while it comes in (`shown` 0 to 1) or leaves (1 to 0). */
export function motionAt(kind: NonNullable<ItemStyle["enter"]>, shown: number, leaving = false): Motion {
  const away = (1 - shown) * (leaving ? -1 : 1);
  const opacity = Math.min(1, Math.max(0, shown));
  switch (kind) {
    case "none":
    case "type": // the text itself appears letter by letter, see revealText
      return STILL;
    case "fade":
      return { ...STILL, opacity };
    case "rise":
      return { ...STILL, opacity, y: away * 90 };
    case "slide":
      return { ...STILL, opacity, x: away * -260 };
    case "pop":
      return { ...STILL, scale: Math.max(0, shown) };
  }
}

export function combine(a: Motion, b: Motion): Motion {
  return { opacity: a.opacity * b.opacity, x: a.x + b.x, y: a.y + b.y, scale: a.scale * b.scale };
}

export function countText(node: ReactNode): number {
  return Children.toArray(node).reduce<number>((sum, child) => {
    if (typeof child === "string" || typeof child === "number") return sum + String(child).length;
    return isValidElement<{ children?: ReactNode }>(child) ? sum + countText(child.props.children) : sum;
  }, 0);
}

/**
 * Shows the first `count` letters. The rest stay in place but see-through, so
 * lines don't jump while typing and Arabic letters keep their joined shapes.
 */
export function revealText(node: ReactNode, count: number): ReactNode {
  let left = count;
  const walk = (current: ReactNode): ReactNode =>
    Children.map(current, (child) => {
      if (typeof child === "string" || typeof child === "number") {
        const text = String(child);
        const visible = Math.max(0, Math.min(text.length, left));
        left -= text.length;
        return (
          <>
            {text.slice(0, visible)}
            <span style={{ color: "transparent" }}>{text.slice(visible)}</span>
          </>
        );
      }
      if (!isValidElement(child)) return child;
      const element = child as ReactElement<{ children?: ReactNode }>;
      return element.props.children === undefined ? child : cloneElement(element, {}, walk(element.props.children));
    });
  return walk(node);
}
