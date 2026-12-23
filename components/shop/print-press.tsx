"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { Logo } from "@/components/brand/logo";
import { RemoteImage } from "@/components/ui/remote-image";
import { isModelName } from "@/lib/shop/model-name";

export type PressItem = {
  id: string;
  name: string;
  href: string;
  image: string;
  /** The line under the name: the price when there is one, else the category. */
  caption?: string;
};

/** Must match `.press` in globals.css: 12 bands, 240ms a pass. */
const PRINT_MS = 12 * 240;
/** How long a finished print is left to be looked at. */
const HOLD_MS = 4600;

/**
 * The hero's wide-format printer, printing the store's own catalog.
 *
 * The carriage shuttles along its rail and the paper feeds down one band per
 * pass, so a product's photograph appears the way it would on the machines
 * Grand sells: bottom edge first, line by line. The next job pushes the
 * finished print down and out, as a continuous roll does.
 *
 * The printing is three CSS animations kept in step by shared variables
 * (`.press-*` in globals.css); this component only decides which job is on,
 * and `key` restarts them. With reduced motion they resolve to the finished
 * print. With no photographed products it prints the logo, once.
 */
export function PrintPress({
  items,
  label,
  viewLabel,
  pauseLabel,
  playLabel,
}: {
  items: PressItem[];
  label: string;
  viewLabel: string;
  pauseLabel: string;
  playLabel: string;
}) {
  const [job, setJob] = useState<{ current: number; previous: number | null; run: number }>({
    current: 0,
    previous: null,
    run: 0,
  });
  const [paused, setPaused] = useState(false);
  const [held, setHeld] = useState(false);
  const count = items.length;

  const print = (index: number) =>
    setJob((now) =>
      index === now.current ? now : { current: index, previous: now.current, run: now.run + 1 },
    );

  useEffect(() => {
    if (count < 2 || paused || held) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const timer = window.setTimeout(() => {
      setJob((now) => ({
        current: (now.current + 1) % count,
        previous: now.current,
        run: now.run + 1,
      }));
    }, PRINT_MS + HOLD_MS);
    return () => window.clearTimeout(timer);
  }, [count, paused, held, job.run]);

  const previous = job.previous === null ? undefined : items[job.previous];

  return (
    <div className="press" role="group" aria-label={label}>
      {/* --- the machine --- */}
      <div className="press-body">
        <Logo className="h-9 w-auto sm:h-10" />

        {count > 1 ? (
          <div className="flex items-center">
            {items.map((item, index) => (
              <button
                key={item.id}
                type="button"
                onClick={() => print(index)}
                aria-label={item.name}
                aria-pressed={index === job.current}
                className="group hidden h-11 w-7 place-items-center sm:grid"
              >
                <span
                  className={`h-4 w-1.5 rounded-[2px] transition-colors duration-300 ${
                    index === job.current ? "bg-brand" : "bg-navy/25 group-hover:bg-navy/60"
                  }`}
                />
              </button>
            ))}
            <button
              type="button"
              onClick={() => setPaused((now) => !now)}
              aria-label={paused ? playLabel : pauseLabel}
              className="ms-1 grid size-11 place-items-center rounded-full text-navy/70 transition hover:bg-navy/10 hover:text-navy"
            >
              <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className="size-4">
                <path d={paused ? "M8 5v14l11-7z" : "M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"} />
              </svg>
            </button>
          </div>
        ) : null}
      </div>

      <div className="press-rail" aria-hidden="true">
        <div key={job.run} className="press-shuttle">
          <span className="press-carriage" />
        </div>
      </div>

      {/* --- the paper --- */}
      <div
        className="press-window"
        onPointerEnter={() => setHeld(true)}
        onPointerLeave={() => setHeld(false)}
        onFocus={() => setHeld(true)}
        onBlur={() => setHeld(false)}
      >
        <div key={job.run} className="press-roll">
          <Sheet item={items[job.current]} viewLabel={viewLabel} priority={job.run === 0} />
          {/* The last job, pushed out by this one. The first time there is
              none, and the paper simply grows out of the machine. */}
          {job.previous === null ? null : <Sheet item={previous} viewLabel={viewLabel} spent />}
        </div>
        <span key={`band-${job.run}`} aria-hidden="true" className="press-band" />
      </div>
    </div>
  );
}

/** One print: the photograph, its caption, and the control strip in the margin. */
function Sheet({
  item,
  viewLabel,
  priority = false,
  spent = false,
}: {
  item?: PressItem;
  viewLabel: string;
  priority?: boolean;
  /** The finished job on its way out: still visible, no longer a control. */
  spent?: boolean;
}) {
  if (!item) {
    return (
      <div className="press-sheet grid place-items-center">
        <Logo className="h-auto w-3/5" />
        <ControlStrip className="absolute inset-x-5 bottom-5" />
      </div>
    );
  }

  return (
    <div className="press-sheet" inert={spent}>
      <Link href={item.href} className="group text-navy flex h-full flex-col gap-3 p-4 sm:p-5">
        <span className="relative block min-h-0 flex-1 overflow-hidden">
          <RemoteImage
            src={item.image}
            alt=""
            sizes="(min-width: 1024px) 34rem, 90vw"
            priority={priority}
          />
        </span>
        <span className="flex items-center justify-between gap-4">
          <span className="flex min-w-0 flex-col">
            <span
              className={`truncate text-base font-bold sm:text-lg ${isModelName(item.name) ? "uppercase" : ""}`}
            >
              <bdi>{item.name}</bdi>
            </span>
            <span className="text-sm opacity-70">{item.caption ?? viewLabel}</span>
          </span>
          <span
            aria-hidden="true"
            className="bg-navy group-hover:bg-brand grid size-10 shrink-0 place-items-center rounded-full text-white transition-colors"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
              className="size-4.5 rtl:-scale-x-100"
            >
              <path d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          </span>
        </span>
        <ControlStrip />
      </Link>
    </div>
  );
}

const INKS = ["--ink-c", "--ink-m", "--ink-y", "--ink-k", "--brand-red", "--brand-navy"];

/** The patches a press operator checks colour against: C, M, Y, K, then the brand's two. */
function ControlStrip({ className = "" }: { className?: string }) {
  return (
    <span aria-hidden="true" className={`flex h-1.5 ${className}`}>
      {INKS.map((ink) => (
        <span key={ink} className="flex-1" style={{ background: `var(${ink})` }} />
      ))}
    </span>
  );
}
