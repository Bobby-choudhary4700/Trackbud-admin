import type { AdminStats } from "@/lib/api/types";
import { money } from "@/lib/format";

const W = 720;
const H = 200;
const PAD = { top: 12, right: 8, bottom: 24, left: 56 };
const GAP = 2;

const dayLabel = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});
const label = (date: string) => dayLabel.format(new Date(`${date}T00:00:00Z`));

/**
 * Daily sales for the last 30 days: one series, so one colour and no
 * legend (the heading names it). Server-rendered SVG with no client JS;
 * each bar has a hover tooltip (<title>) and a wide hit area, and the same
 * numbers are available as a table.
 */
export function SalesChart({ days }: { days: AdminStats["last30Days"] }) {
  const max = Math.max(...days.map((d) => d.grossInPaise), 0);
  const top = niceCeiling(max);
  const plotW = W - PAD.left - PAD.right;
  const plotH = H - PAD.top - PAD.bottom;
  const slot = plotW / days.length;
  const barW = Math.max(2, slot - GAP);
  const y = (v: number) => PAD.top + plotH - (top ? (v / top) * plotH : 0);
  const ticks = [0, top / 2, top];

  return (
    <figure className="rounded-xl border bg-card p-5">
      <figcaption className="text-sm font-medium">
        Sales per day, last 30 days
      </figcaption>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="mt-4 h-auto w-full"
        role="img"
        aria-label="Daily sales over the last 30 days. The same figures are in the table below."
      >
        {ticks.map((tick) => (
          <g key={tick}>
            <line
              x1={PAD.left}
              x2={W - PAD.right}
              y1={y(tick)}
              y2={y(tick)}
              className="stroke-border"
              strokeWidth={1}
            />
            <text
              x={PAD.left - 8}
              y={y(tick)}
              textAnchor="end"
              dominantBaseline="middle"
              className="fill-muted-foreground text-[11px]"
            >
              {compactMoney(tick)}
            </text>
          </g>
        ))}
        {days.map((d, i) => {
          const x = PAD.left + i * slot + GAP / 2;
          const h = plotH - (y(d.grossInPaise) - PAD.top);
          const tooltip = `${label(d.date)}: ${money(d.grossInPaise)} from ${d.orders} order${d.orders === 1 ? "" : "s"}`;
          return (
            <g key={d.date} className="group">
              <title>{tooltip}</title>
              {/* Full-height hit area, wider than the bar. */}
              <rect
                x={PAD.left + i * slot}
                y={PAD.top}
                width={slot}
                height={plotH}
                className="fill-transparent group-hover:fill-muted"
              />
              {h > 0 && (
                <path
                  d={roundedTopBar(x, y(d.grossInPaise), barW, h, 4)}
                  className="fill-primary"
                />
              )}
            </g>
          );
        })}
        {[0, Math.floor(days.length / 2), days.length - 1].map((i) => (
          <text
            key={i}
            x={PAD.left + i * slot + slot / 2}
            y={H - 6}
            textAnchor={
              i === 0 ? "start" : i === days.length - 1 ? "end" : "middle"
            }
            className="fill-muted-foreground text-[11px]"
          >
            {label(days[i].date)}
          </text>
        ))}
      </svg>
      <details className="mt-3 text-sm">
        <summary className="cursor-pointer text-muted-foreground">
          Show as table
        </summary>
        <table className="mt-2 w-full text-left [&_td]:py-1 [&_th]:py-1 [&_th]:font-medium">
          <thead>
            <tr>
              <th scope="col">Day</th>
              <th scope="col" className="text-right">
                Orders
              </th>
              <th scope="col" className="text-right">
                Sales
              </th>
            </tr>
          </thead>
          <tbody>
            {days.map((d) => (
              <tr key={d.date}>
                <td>{label(d.date)}</td>
                <td className="text-right tabular-nums">{d.orders}</td>
                <td className="text-right tabular-nums">
                  {money(d.grossInPaise)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}

/** A round axis maximum (₹1k, ₹2k, ₹5k, ₹10k, …) above the largest value. */
function niceCeiling(paise: number): number {
  if (paise <= 0) return 0;
  const rupees = paise / 100;
  const magnitude = 10 ** Math.floor(Math.log10(rupees));
  const step = [1, 2, 5, 10].find((m) => m * magnitude >= rupees) ?? 10;
  return step * magnitude * 100;
}

function compactMoney(paise: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(paise / 100);
}

/** A bar anchored to the baseline with only its top corners rounded. */
function roundedTopBar(
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): string {
  const radius = Math.min(r, w / 2, h);
  return [
    `M${x},${y + h}`,
    `V${y + radius}`,
    `Q${x},${y} ${x + radius},${y}`,
    `H${x + w - radius}`,
    `Q${x + w},${y} ${x + w},${y + radius}`,
    `V${y + h}`,
    "Z",
  ].join(" ");
}
