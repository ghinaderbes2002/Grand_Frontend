"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";

/**
 * A horizontal, snap-scrolling row of cards with arrows, a progress bar and
 * mouse drag.
 *
 * The slides are server-rendered children; this only owns the scrolling. It is
 * a plain overflow container underneath, so touch swiping, trackpads, the
 * keyboard and screen readers all work with no help from the script — the
 * arrows and the drag are additions on top.
 *
 * Direction-aware: in RTL `scrollLeft` runs from 0 to negative, so "next"
 * scrolls the other way and the progress reads the magnitude.
 */
export function ProductRail({
  children,
  prevLabel,
  nextLabel,
  label,
}: {
  children: ReactNode;
  prevLabel: string;
  nextLabel: string;
  /** Names the list for assistive tech, e.g. "Featured products". */
  label: string;
}) {
  const ref = useRef<HTMLUListElement>(null);
  const [progress, setProgress] = useState(0);
  const [edges, setEdges] = useState({ start: true, end: false });

  const measure = useCallback(() => {
    const rail = ref.current;
    if (!rail) return;
    const max = rail.scrollWidth - rail.clientWidth;
    const position = Math.abs(rail.scrollLeft);
    setProgress(max > 0 ? position / max : 1);
    setEdges({ start: position <= 4, end: position >= max - 4 });
  }, []);

  useEffect(() => {
    const rail = ref.current;
    if (!rail) return;

    measure();
    rail.addEventListener("scroll", measure, { passive: true });
    const observer = new ResizeObserver(measure);
    observer.observe(rail);

    // Mouse drag. Touch already scrolls natively, so only a mouse is handled.
    let startX = 0;
    let startScroll = 0;
    let pressed = false;

    const onDown = (event: PointerEvent) => {
      if (event.pointerType !== "mouse" || event.button !== 0) return;
      pressed = true;
      startX = event.clientX;
      startScroll = rail.scrollLeft;
    };
    const onMove = (event: PointerEvent) => {
      if (!pressed) return;
      const delta = event.clientX - startX;
      if (rail.dataset.dragging !== "true" && Math.abs(delta) < 6) return;
      rail.dataset.dragging = "true";
      rail.scrollLeft = startScroll - delta;
    };
    const onUp = () => {
      pressed = false;
      if (rail.dataset.dragging !== "true") return;
      // Held for one tick so the click the release produces does not land
      // on a card and navigate away mid-drag.
      setTimeout(() => {
        delete rail.dataset.dragging;
      }, 0);
    };

    rail.addEventListener("pointerdown", onDown);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);

    return () => {
      rail.removeEventListener("scroll", measure);
      observer.disconnect();
      rail.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
  }, [measure]);

  const step = (forward: boolean) => {
    const rail = ref.current;
    if (!rail) return;
    const rtl = getComputedStyle(rail).direction === "rtl";
    const distance = rail.clientWidth * 0.85 * (forward ? 1 : -1) * (rtl ? -1 : 1);
    rail.scrollBy({ left: distance, behavior: "smooth" });
  };

  return (
    <div className="flex flex-col gap-6">
      <ul ref={ref} aria-label={label} className="rail select-none">
        {children}
      </ul>

      <div className="flex items-center gap-4">
        {/* The progress track: how far along the row the visitor has come. */}
        <div className="bg-border relative h-1 flex-1 overflow-hidden rounded-full" aria-hidden="true">
          <div
            className="bg-brand absolute inset-y-0 start-0 rounded-full transition-[width] duration-300"
            style={{ width: `${Math.max(12, progress * 100)}%` }}
          />
        </div>

        <div className="flex items-center gap-2">
          <RailButton label={prevLabel} disabled={edges.start} onClick={() => step(false)}>
            <ChevronIcon className="size-5 rotate-180 rtl:rotate-0" />
          </RailButton>
          <RailButton label={nextLabel} disabled={edges.end} onClick={() => step(true)}>
            <ChevronIcon className="size-5 rtl:rotate-180" />
          </RailButton>
        </div>
      </div>
    </div>
  );
}

function RailButton({
  label,
  disabled,
  onClick,
  children,
}: {
  label: string;
  disabled: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className="border-border bg-card hover:bg-accent hover:text-accent-foreground hover:border-accent flex size-12 items-center justify-center rounded-full border transition duration-300 hover:scale-105 active:scale-95 disabled:pointer-events-none disabled:opacity-35"
    >
      {children}
    </button>
  );
}

function ChevronIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="m9 6 6 6-6 6" />
    </svg>
  );
}
