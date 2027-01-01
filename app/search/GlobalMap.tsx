"use client";

import { useMemo, useState } from "react";
import { CITIES, type City } from "./cities";

/**
 * 会員の移動経路を示す地図。線は実在の会員の「移動前 → 移動後」だけから引く。
 * 絞り込みで経路が決まると、その 1 本を強調する。
 */

type Route = { from: string; to: string };

const VIEW_W = 1200;
const VIEW_H = 600;
const CENTER_LNG = 139.69; // Tokyo — keeps Japan dead-centre

/** Equirectangular projection, centred on Japan. */
function project(lng: number, lat: number): [number, number] {
  let l = lng - CENTER_LNG;
  if (l > 180) l -= 360;
  if (l < -180) l += 360;
  const x = ((l + 180) / 360) * VIEW_W;
  const y = ((90 - lat) / 180) * VIEW_H;
  return [x, y];
}

/** Gentle quadratic arc that always bows upward/outward. */
function arcPath(a: Pt, b: Pt): string {
  const mx = (a.x + b.x) / 2;
  const my = (a.y + b.y) / 2;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const dist = Math.hypot(dx, dy) || 1;
  const nx = -dy / dist;
  const ny = dx / dist;
  const k = dist * 0.16;
  let cx = mx + nx * k;
  let cy = my + ny * k;
  if (cy > my) {
    cx = mx - nx * k;
    cy = my - ny * k;
  }
  return `M${a.x.toFixed(1)},${a.y.toFixed(1)} Q${cx.toFixed(1)},${cy.toFixed(
    1,
  )} ${b.x.toFixed(1)},${b.y.toFixed(1)}`;
}

type Pt = { x: number; y: number };
type Positioned = City & Pt;

/** スマホ幅 (約 1/3 縮小) でも読める大きさで、国名だけを出す */
type LabelDef = {
  code: string;
  text: string;
  anchor: "start" | "middle" | "end";
  dx: number;
  dy: number;
};
const LABELS: LabelDef[] = [
  { code: "TYO", text: "日本", anchor: "start", dx: 14, dy: 4 },
  { code: "SIN", text: "シンガポール", anchor: "end", dx: -14, dy: 14 },
  { code: "HKG", text: "香港", anchor: "end", dx: -14, dy: 0 },
  { code: "BKK", text: "タイ", anchor: "end", dx: -14, dy: 8 },
  { code: "NYC", text: "アメリカ", anchor: "middle", dx: -30, dy: -18 },
  { code: "LON", text: "イギリス", anchor: "start", dx: 12, dy: 2 },
  { code: "SYD", text: "オーストラリア", anchor: "end", dx: -14, dy: 20 },
];

export function GlobalMap({
  routes,
  highlightedFlow,
}: {
  routes: Route[];
  highlightedFlow?: Route | null;
}) {
  const [hovered, setHovered] = useState<string | null>(null);

  const positioned = useMemo<Positioned[]>(
    () =>
      CITIES.map((c) => {
        const [x, y] = project(c.lng, c.lat);
        return { ...c, x, y };
      }),
    [],
  );

  const lookup = useMemo(
    () => Object.fromEntries(positioned.map((c) => [c.code, c] as const)),
    [positioned],
  );

  return (
    <div
      className="w-full overflow-hidden aspect-[1200/375]"
    >
      <svg
        role="img"
        aria-label="会員の移動経路"
        viewBox="0 90 1200 375"
        preserveAspectRatio="xMidYMid meet"
        className="w-full h-full block select-none"
      >
        <defs>
          <marker
            id="gm-arrow"
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="5"
            markerHeight="5"
            orient="auto"
          >
            <path d="M0 0 L10 5 L0 10 z" fill="#1A4D2E" />
          </marker>
        </defs>

        {/* Soft abstract land masses (decorative) */}
        <g fill="#E4E6E4" opacity="0.55">
          <ellipse cx="330" cy="150" rx="265" ry="82" />
          <ellipse cx="540" cy="200" rx="155" ry="70" />
          <ellipse cx="240" cy="330" rx="122" ry="118" />
          <ellipse cx="590" cy="392" rx="84" ry="44" />
          <ellipse cx="1000" cy="170" rx="172" ry="102" />
          <ellipse cx="1110" cy="385" rx="92" ry="115" />
        </g>

        <g fill="none" strokeLinecap="round">
          {(highlightedFlow
            ? [
                ...routes.filter(
                  (r) =>
                    r.from !== highlightedFlow.from ||
                    r.to !== highlightedFlow.to,
                ),
                highlightedFlow,
              ]
            : routes
          ).map((f) => {
            const a = lookup[f.from];
            const b = lookup[f.to];
            if (!a || !b) return null;
            const isHi = f === highlightedFlow;
            return (
              <path
                key={`${f.from}-${f.to}`}
                d={arcPath(a, b)}
                stroke="#1A4D2E"
                strokeWidth={isHi ? 6 : 3}
                opacity={isHi ? 1 : highlightedFlow ? 0.15 : 0.5}
                markerEnd={isHi ? "url(#gm-arrow)" : undefined}
              />
            );
          })}
        </g>

        {/* City dots */}
        <g>
          {positioned.map((c) => {
              const r = c.tier === 1 ? 7 : 5;
              const isHi =
                highlightedFlow &&
                (c.code === highlightedFlow.from ||
                  c.code === highlightedFlow.to);
              const dim = highlightedFlow && !isHi;
              return (
                <circle
                  key={c.code}
                  cx={c.x}
                  cy={c.y}
                  r={r + (isHi ? 1.4 : 0)}
                  fill="#1A4D2E"
                  opacity={dim ? 0.3 : 1}
                  stroke="#FFFFFF"
                  strokeWidth="1"
                  onMouseEnter={() => setHovered(c.code)}
                  onMouseLeave={() => setHovered(null)}
                  style={{ cursor: "pointer" }}
                />
              );
            })}
        </g>

        {/* Country labels */}
        <g>
          {LABELS.map((l) => {
            const c = lookup[l.code];
            if (!c) return null;
            const isHi =
              highlightedFlow &&
              (l.code === highlightedFlow.from ||
                l.code === highlightedFlow.to);
            const dim = highlightedFlow && !isHi && l.code !== "TYO";
            return (
              <g key={l.code} opacity={dim ? 0.3 : 1}>
                <text
                  x={c.x + l.dx}
                  y={c.y + l.dy}
                  fontSize={32}
                  fontWeight={600}
                  fill="#1B1F1D"
                  textAnchor={l.anchor}
                  paintOrder="stroke"
                  stroke="#FFFFFF"
                  strokeWidth={6}
                  pointerEvents="none"
                >
                  {l.text}
                </text>
              </g>
            );
          })}

          {/* Hover label for any unlabelled city */}
          {hovered &&
            !LABELS.some((l) => l.code === hovered) &&
            lookup[hovered] && (
              <text
                x={lookup[hovered]!.x}
                y={lookup[hovered]!.y - 8}
                fontSize={12}
                fontWeight={600}
                fill="#1B1F1D"
                textAnchor="middle"
                paintOrder="stroke"
                stroke="#FFFFFF"
                strokeWidth={3}
                pointerEvents="none"
              >
                {lookup[hovered]!.name}
              </text>
            )}
        </g>
      </svg>
    </div>
  );
}
