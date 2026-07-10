"use client";

import { useEffect, useMemo, useRef, useState } from "react";

import type { Ticket } from "@/lib/types";

const DAYS = 14;
const DAY_MS = 24 * 60 * 60 * 1000;
const HEIGHT = 280;
const MARGIN = { top: 16, right: 12, bottom: 28, left: 36 };
const MAX_BAR_WIDTH = 24;

const dayLabel = new Intl.DateTimeFormat("en", {
  month: "short",
  day: "numeric",
});

interface DayBucket {
  key: string;
  label: string;
  count: number;
}

function startOfDay(date: Date): number {
  const copy = new Date(date);
  copy.setHours(0, 0, 0, 0);
  return copy.getTime();
}

function buildBuckets(tickets: Ticket[]): DayBucket[] {
  const today = startOfDay(new Date());
  const buckets = new Map<number, DayBucket>();
  for (let i = DAYS - 1; i >= 0; i--) {
    const day = today - i * DAY_MS;
    buckets.set(day, {
      key: String(day),
      label: dayLabel.format(day),
      count: 0,
    });
  }
  tickets.forEach((ticket) => {
    const day = startOfDay(new Date(ticket.createdAt));
    const bucket = buckets.get(day);
    if (bucket) {
      bucket.count += 1;
    }
  });
  return [...buckets.values()];
}

/** Rounded top corners, square baseline — the mark grows from the axis. */
function barPath(x: number, y: number, w: number, h: number): string {
  const r = Math.min(4, w / 2, h);
  const bottom = y + h;
  return [
    `M${x},${bottom}`,
    `V${y + r}`,
    `Q${x},${y} ${x + r},${y}`,
    `H${x + w - r}`,
    `Q${x + w},${y} ${x + w},${y + r}`,
    `V${bottom}`,
    "Z",
  ].join("");
}

export function TicketVolumeChart({ tickets }: { tickets: Ticket[] }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [active, setActive] = useState<number | null>(null);

  useEffect(() => {
    const element = containerRef.current;
    if (!element) {
      return;
    }
    const observer = new ResizeObserver((entries) => {
      setWidth(entries[0].contentRect.width);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const buckets = useMemo(() => buildBuckets(tickets), [tickets]);
  const maxCount = Math.max(...buckets.map((bucket) => bucket.count));
  const empty = maxCount === 0;

  // Clean integer ticks: at most 4 steps above zero.
  const tickStep = Math.max(1, Math.ceil(maxCount / 4));
  const yMax = Math.max(tickStep * Math.ceil(maxCount / tickStep), tickStep * 2);
  const ticks = [];
  for (let value = 0; value <= yMax; value += tickStep) {
    ticks.push(value);
  }

  const plotWidth = Math.max(0, width - MARGIN.left - MARGIN.right);
  const plotHeight = HEIGHT - MARGIN.top - MARGIN.bottom;
  const band = buckets.length > 0 ? plotWidth / buckets.length : 0;
  const barWidth = Math.min(MAX_BAR_WIDTH, band * 0.55);
  const labelEvery = band >= 52 ? 1 : 2;

  const yFor = (value: number) =>
    MARGIN.top + plotHeight - (value / yMax) * plotHeight;

  const activeBucket = active === null ? null : buckets[active];
  const tooltipX =
    active === null
      ? 0
      : Math.min(
          Math.max(MARGIN.left + active * band + band / 2, 48),
          Math.max(width - 48, 48),
        );

  return (
    <div ref={containerRef} className="relative">
      {width > 0 && (
        <svg
          width={width}
          height={HEIGHT}
          role="img"
          aria-label={`Tickets created per day over the last ${DAYS} days`}
        >
          {ticks.map((value) => (
            <g key={value}>
              <line
                x1={MARGIN.left}
                x2={width - MARGIN.right}
                y1={yFor(value)}
                y2={yFor(value)}
                className="stroke-border"
                strokeWidth={1}
                shapeRendering="crispEdges"
              />
              <text
                x={MARGIN.left - 8}
                y={yFor(value)}
                textAnchor="end"
                dominantBaseline="middle"
                className="fill-muted-foreground font-mono text-[10.5px] tabular-nums"
              >
                {value}
              </text>
            </g>
          ))}

          {buckets.map((bucket, index) => {
            const x = MARGIN.left + index * band + (band - barWidth) / 2;
            const y = yFor(bucket.count);
            const barHeight = MARGIN.top + plotHeight - y;
            return (
              <g key={bucket.key}>
                {bucket.count > 0 && (
                  <path
                    d={barPath(x, y, barWidth, barHeight)}
                    style={{
                      fill: "var(--chart-1)",
                      filter: active === index ? "brightness(1.18)" : undefined,
                    }}
                  />
                )}
                {index % labelEvery === 0 && (
                  <text
                    x={MARGIN.left + index * band + band / 2}
                    y={HEIGHT - 8}
                    textAnchor="middle"
                    className="fill-muted-foreground text-[10.5px]"
                  >
                    {bucket.label}
                  </text>
                )}
                {/* Full-height hit target: bigger than the mark, keyboard-reachable. */}
                <rect
                  x={MARGIN.left + index * band}
                  y={MARGIN.top}
                  width={band}
                  height={plotHeight}
                  fill="transparent"
                  tabIndex={0}
                  aria-label={`${bucket.label}: ${bucket.count} ticket${bucket.count === 1 ? "" : "s"}`}
                  className="cursor-default outline-none"
                  onMouseEnter={() => setActive(index)}
                  onMouseLeave={() => setActive(null)}
                  onFocus={() => setActive(index)}
                  onBlur={() => setActive(null)}
                />
              </g>
            );
          })}
        </svg>
      )}

      {activeBucket && (
        <div
          className="pointer-events-none absolute z-10 -translate-x-1/2 rounded-lg border border-border bg-popover px-2.5 py-1.5 shadow-lg"
          style={{ left: tooltipX, top: yFor(activeBucket.count) - 54 }}
        >
          <p className="text-[13px] font-semibold whitespace-nowrap">
            {activeBucket.count} ticket{activeBucket.count === 1 ? "" : "s"}
          </p>
          <p className="text-[11px] whitespace-nowrap text-muted-foreground">
            {activeBucket.label}
          </p>
        </div>
      )}

      {empty && (
        <p className="absolute inset-0 flex items-center justify-center text-[12.5px] text-faint">
          No tickets created in the last {DAYS} days.
        </p>
      )}

      <table className="sr-only">
        <caption>Tickets created per day, last {DAYS} days</caption>
        <thead>
          <tr>
            <th scope="col">Day</th>
            <th scope="col">Tickets created</th>
          </tr>
        </thead>
        <tbody>
          {buckets.map((bucket) => (
            <tr key={bucket.key}>
              <td>{bucket.label}</td>
              <td>{bucket.count}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
