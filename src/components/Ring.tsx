import { masteryColor } from "@/lib/mastery";

export function Ring({ pct, size = 56, stroke = 6, label }: { pct: number; size?: number; stroke?: number; label?: string }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative inline-grid place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} stroke="#e5e7eb" strokeWidth={stroke} fill="none" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={masteryColor(pct)}
          strokeWidth={stroke}
          fill="none"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - Math.min(1, pct))}
          strokeLinecap="round"
          style={{ transition: "stroke-dashoffset .6s" }}
        />
      </svg>
      <span className="absolute text-xs font-bold">{label ?? `${Math.round(pct * 100)}%`}</span>
    </div>
  );
}

export function Bar({ pct, color }: { pct: number; color?: string }) {
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
      <div className="h-full rounded-full transition-all" style={{ width: `${Math.round(Math.min(1, pct) * 100)}%`, background: color ?? masteryColor(pct) }} />
    </div>
  );
}
