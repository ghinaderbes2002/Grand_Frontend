"use client";

import { useState } from "react";

/**
 * Longitude, latitude and the side each label sits on, in the order the
 * dictionary lists the cities. Index 0 is Damascus, where the routes start.
 */
const PLACES: ReadonlyArray<{ lon: number; lat: number; label: "left" | "right" | "top" }> = [
  { lon: 36.29, lat: 33.51, label: "left" },
  { lon: 37.16, lat: 36.2, label: "top" },
  { lon: 36.71, lat: 34.73, label: "right" },
  { lon: 36.75, lat: 35.13, label: "right" },
  { lon: 35.89, lat: 34.89, label: "left" },
  { lon: 35.79, lat: 35.52, label: "left" },
  { lon: 40.14, lat: 35.34, label: "right" },
  { lon: 41.23, lat: 37.05, label: "left" },
];

/* 100 units to a degree of longitude, 122 to one of latitude: the ratio at 35°N. */
const WIDTH = 700;
const HEIGHT = 520;
const project = ({ lon, lat }: { lon: number; lat: number }) => ({
  x: (lon - 34.95) * 100,
  y: (37.45 - lat) * 122,
});

const LABEL_SIDE = {
  left: "right-full mr-1.5 top-1/2 -translate-y-1/2",
  right: "left-full ml-1.5 top-1/2 -translate-y-1/2",
  top: "bottom-full mb-1.5 left-1/2 -translate-x-1/2",
};

/**
 * The cities Grand serves, set out where they really are, with a route drawn
 * to each from Damascus. No borders: the positions alone carry the shape.
 */
export function ReachMap({ cities }: { cities: string[] }) {
  const [active, setActive] = useState<number | null>(null);
  const points = cities.slice(0, PLACES.length).map((name, index) => ({
    name,
    side: PLACES[index].label,
    ...project(PLACES[index]),
  }));
  const hub = points[0];
  if (!hub) return null;

  return (
    <div className="relative w-full" style={{ aspectRatio: `${WIDTH} / ${HEIGHT}` }}>
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        aria-hidden="true"
        className="absolute inset-0 size-full"
      >
        {points.slice(1).map((point, index) => {
          const lit = active === index + 1;
          // Each route bows to one side, so near-parallel ones separate.
          const midX = (hub.x + point.x) / 2 + (hub.y - point.y) * 0.16;
          const midY = (hub.y + point.y) / 2 + (point.x - hub.x) * 0.16;
          return (
            <path
              key={point.name}
              d={`M${hub.x} ${hub.y}Q${midX} ${midY} ${point.x} ${point.y}`}
              pathLength={1}
              fill="none"
              stroke="currentColor"
              strokeWidth={lit ? 3.5 : 1.5}
              className={`route-draw transition-opacity duration-300 ${
                active === null ? "opacity-50" : lit ? "opacity-100" : "opacity-20"
              }`}
            />
          );
        })}
      </svg>

      <ul>
        {points.map((point, index) => (
          <li
            key={point.name}
            onPointerEnter={() => setActive(index)}
            onPointerLeave={() => setActive(null)}
            className="absolute size-3 -translate-x-1/2 -translate-y-1/2"
            style={{ left: `${(point.x / WIDTH) * 100}%`, top: `${(point.y / HEIGHT) * 100}%` }}
          >
            <span
              aria-hidden="true"
              className={`block size-full rounded-full transition-transform duration-300 ${
                index === 0 ? "bg-navy ring-4 ring-white" : "bg-white"
              } ${active === index ? "scale-150" : ""}`}
            />
            <span
              // The ground colour behind each name breaks the routes passing under it.
              className={`bg-brand absolute cursor-default rounded px-1 font-bold whitespace-nowrap ${LABEL_SIDE[point.side]} ${
                index === 0 ? "text-lg sm:text-2xl" : "text-xs sm:text-base"
              }`}
            >
              {point.name}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
