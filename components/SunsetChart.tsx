"use client";

import { useCallback, useId, useMemo, useRef, useState } from "react";
import { SUNSET_2026_11_04 as DATA } from "@/lib/data/sunset-2026-11-04";

// Interactive version of the Mundra Field Note's sunset chart.
// Real Grid-India 15-minute data (4 Nov 2026). Drag, hover or use arrow keys to read any block.
// Colours come only from theme tokens (no hex), so it works in Root and Canopy.

const W = 720;
const H = 360;
const PAD = { top: 20, right: 16, bottom: 36, left: 44 };
const Y_MAX = 240; // GW
const PLOT_W = W - PAD.left - PAD.right;
const PLOT_H = H - PAD.top - PAD.bottom;

const x = (i: number) => PAD.left + (i / (DATA.length - 1)) * PLOT_W;
const y = (gw: number) => PAD.top + PLOT_H - (gw / Y_MAX) * PLOT_H;
const idx = (time: string) => DATA.findIndex((d) => d[0] === time);

function path(series: 1 | 2 | 3) {
  return DATA.map((d, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)},${y(d[series]).toFixed(1)}`).join(" ");
}

// The two swings the Field Note quotes, taken from the data itself.
const SOLAR_FROM = idx("15:00");
const SOLAR_TO = idx("18:00");
const THERMAL_FROM = idx("13:30");
const THERMAL_TO = idx("17:45");
const solarDrop = DATA[SOLAR_FROM][1] - DATA[SOLAR_TO][1];
const thermalRise = DATA[THERMAL_TO][2] - DATA[THERMAL_FROM][2];

const TICKS_X = ["00:00", "06:00", "12:00", "18:00", "23:45"];
const TICKS_Y = [0, 60, 120, 180, 240];

function to12h(t: string) {
  const [h, m] = t.split(":").map(Number);
  const suffix = h < 12 ? "AM" : "PM";
  const hh = h % 12 === 0 ? 12 : h % 12;
  return `${hh}:${String(m).padStart(2, "0")} ${suffix}`;
}

export function SunsetChart() {
  const [active, setActive] = useState<number | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const titleId = useId();
  const descId = useId();

  const paths = useMemo(() => ({ solar: path(1), thermal: path(2), demand: path(3) }), []);

  const pick = useCallback((clientX: number) => {
    const svg = svgRef.current;
    if (!svg) return;
    const r = svg.getBoundingClientRect();
    const sx = ((clientX - r.left) / r.width) * W;
    const i = Math.round(((sx - PAD.left) / PLOT_W) * (DATA.length - 1));
    setActive(Math.max(0, Math.min(DATA.length - 1, i)));
  }, []);

  const onKey = (e: React.KeyboardEvent) => {
    const cur = active ?? SOLAR_FROM;
    const next =
      e.key === "ArrowRight" ? cur + 1 :
      e.key === "ArrowLeft" ? cur - 1 :
      e.key === "Home" ? 0 :
      e.key === "End" ? DATA.length - 1 : null;
    if (next === null) return;
    e.preventDefault();
    setActive(Math.max(0, Math.min(DATA.length - 1, next)));
  };

  const d = active !== null ? DATA[active] : null;

  return (
    <figure className="my-6 rounded-lg border border-border bg-surface p-4 sm:p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p id={titleId} className="text-base font-semibold text-foreground">
          What happens when India&apos;s sun sets?
        </p>
        <ul className="flex gap-4 text-xs text-muted" aria-hidden="true">
          <li className="flex items-center gap-1.5"><span className="h-0.5 w-4 rounded bg-primary" />Solar</li>
          <li className="flex items-center gap-1.5"><span className="h-0.5 w-4 rounded bg-foreground" />Thermal</li>
          <li className="flex items-center gap-1.5"><span className="h-0 w-4 border-t border-dashed border-muted" />Demand met</li>
        </ul>
      </div>

      {/* Readout: what the reader is pointing at */}
      <p className="mt-2 min-h-[1.5rem] font-mono text-xs text-muted sm:text-sm" aria-live="polite">
        {d ? (
          <>
            <span className="text-foreground">{to12h(d[0])}</span>
            {" · "}
            <span className="text-primary">Solar {d[1].toFixed(1)} GW</span>
            {" · "}
            <span className="text-foreground">Thermal {d[2].toFixed(1)} GW</span>
            {" · "}Demand {d[3].toFixed(1)} GW
          </>
        ) : (
          "Drag or hover across the chart to read any 15-minute block."
        )}
      </p>

      <svg
        ref={svgRef}
        viewBox={`0 0 ${W} ${H}`}
        className="mt-1 block h-auto w-full cursor-crosshair select-none outline-none focus-visible:ring-2 focus-visible:ring-primary rounded"
        style={{ touchAction: "pan-y" }}
        role="img"
        aria-labelledby={titleId}
        aria-describedby={descId}
        tabIndex={0}
        onPointerMove={(e) => pick(e.clientX)}
        onPointerDown={(e) => pick(e.clientX)}
        onPointerLeave={(e) => { if (e.pointerType === "mouse") setActive(null); }}
        onKeyDown={onKey}
      >
        <desc id={descId}>
          {`All-India generation in 15-minute blocks on 4 November 2026. Solar fell ${solarDrop.toFixed(0)} GW between 3:00 PM and 6:00 PM, while thermal rose ${thermalRise.toFixed(0)} GW between 1:30 PM and 5:45 PM. Use the left and right arrow keys to step through the blocks.`}
        </desc>

        {/* Solar-drop window */}
        <rect
          x={x(SOLAR_FROM)} y={PAD.top} width={x(SOLAR_TO) - x(SOLAR_FROM)} height={PLOT_H}
          className="fill-primary" opacity={0.08}
        />
        <text x={(x(SOLAR_FROM) + x(SOLAR_TO)) / 2} y={PAD.top + 14} textAnchor="middle" className="fill-primary text-[12px] font-semibold">
          {`−${solarDrop.toFixed(0)} GW solar in 3 hours`}
        </text>

        {/* Grid and axes */}
        {TICKS_Y.map((gw) => (
          <g key={gw}>
            <line x1={PAD.left} x2={W - PAD.right} y1={y(gw)} y2={y(gw)} className="stroke-border" strokeWidth={1} />
            <text x={PAD.left - 8} y={y(gw) + 4} textAnchor="end" className="fill-muted text-[11px]">{gw}</text>
          </g>
        ))}
        <text x={PAD.left - 8} y={PAD.top - 6} textAnchor="end" className="fill-muted text-[11px]">GW</text>
        {TICKS_X.map((t) => (
          <text key={t} x={x(idx(t))} y={H - 12} textAnchor="middle" className="fill-muted text-[11px]">
            {to12h(t).replace(":00", "")}
          </text>
        ))}

        {/* Series */}
        <path d={paths.demand} fill="none" className="stroke-muted" strokeWidth={1.25} strokeDasharray="4 4" />
        <path d={paths.thermal} fill="none" className="stroke-foreground" strokeWidth={2.25} strokeLinejoin="round" />
        <path d={paths.solar} fill="none" className="stroke-primary" strokeWidth={2.75} strokeLinejoin="round" />

        {/* Thermal climb markers */}
        {[THERMAL_FROM, THERMAL_TO].map((i) => (
          <circle key={i} cx={x(i)} cy={y(DATA[i][2])} r={3.5} className="fill-foreground" />
        ))}
        <text x={x(THERMAL_TO) + 8} y={y(DATA[THERMAL_TO][2]) - 8} className="fill-foreground text-[12px] font-semibold">
          {`+${thermalRise.toFixed(0)} GW thermal`}
        </text>

        {/* Active block */}
        {d && active !== null && (
          <g pointerEvents="none">
            <line x1={x(active)} x2={x(active)} y1={PAD.top} y2={PAD.top + PLOT_H} className="stroke-muted" strokeWidth={1} />
            <circle cx={x(active)} cy={y(d[1])} r={4.5} className="fill-primary" />
            <circle cx={x(active)} cy={y(d[2])} r={4.5} className="fill-foreground" />
          </g>
        )}
      </svg>

      <figcaption className="mt-2 font-mono text-[11px] leading-snug text-muted">
        Grid-India SCADA data in 15-minute blocks. Excludes rooftop and behind-the-meter solar.
      </figcaption>
    </figure>
  );
}
