"use client";

import { useEffect, useRef, type ComponentPropsWithoutRef, type ElementType } from "react";

type PointerFieldProps<T extends ElementType> = {
  as?: T;
} & Omit<ComponentPropsWithoutRef<T>, "as">;

/**
 * Tracks the pointer over an element and hands its position to CSS.
 *
 * Writes `--mx` / `--my` on the element itself: the pointer in px from its
 * top-left corner. The visual effect lives in `globals.css` (`.zoom-lens`, the
 * product gallery's magnifier); this component only moves numbers. Updates are
 * batched to one per animation frame, touch input is ignored (there is no
 * hover to respond to), and nothing is attached under reduced motion.
 *
 * `data-pointer="on"` is set while the pointer is inside, so CSS can tighten a
 * transition while tracking and relax it again on the way out.
 */
export function PointerField<T extends ElementType = "div">({
  as,
  children,
  ...props
}: PointerFieldProps<T>) {
  const ref = useRef<HTMLElement>(null);
  const Component = (as ?? "div") as ElementType;

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (!window.matchMedia("(hover: hover)").matches) return;

    let frame = 0;
    let rect: DOMRect | null = null;

    const onEnter = () => {
      rect = element.getBoundingClientRect();
      element.dataset.pointer = "on";
    };

    const onMove = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        // Re-measured on enter only: the element does not move under a
        // stationary page, and measuring per frame would force layout.
        const box = rect ?? element.getBoundingClientRect();
        const x = event.clientX - box.left;
        const y = event.clientY - box.top;
        element.style.setProperty("--mx", `${x}px`);
        element.style.setProperty("--my", `${y}px`);
      });
    };

    const onLeave = () => {
      cancelAnimationFrame(frame);
      rect = null;
      delete element.dataset.pointer;
    };

    // The page can scroll under a resting pointer; the cached box would drift.
    const onScroll = () => {
      if (element.dataset.pointer === "on") rect = element.getBoundingClientRect();
    };

    element.addEventListener("pointerenter", onEnter);
    element.addEventListener("pointermove", onMove);
    element.addEventListener("pointerleave", onLeave);
    window.addEventListener("scroll", onScroll, { passive: true });

    return () => {
      cancelAnimationFrame(frame);
      element.removeEventListener("pointerenter", onEnter);
      element.removeEventListener("pointermove", onMove);
      element.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  return (
    <Component ref={ref} {...props}>
      {children}
    </Component>
  );
}
