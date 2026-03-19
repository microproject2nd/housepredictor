/** Prediction History panel — INR, localStorage-backed */
import { Trash2, Clock, MapPin } from "lucide-react";
import type { PredictionRecord } from "./types";

interface Props {
  history:   PredictionRecord[];
  onClear:   () => void;
  onRestore: (r: PredictionRecord) => void;
}

function formatINR(n: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency", currency: "INR", maximumFractionDigits: 0,
  }).format(n);
}

function formatINRShort(n: number) {
  if (n >= 1_00_00_000) return `₹${(n / 1_00_00_000).toFixed(2)} Cr`;
  if (n >= 1_00_000)    return `₹${(n / 1_00_000).toFixed(1)} L`;
  return formatINR(n);
}

function timeAgo(ts: number) {
  const diff  = Date.now() - ts;
  const mins  = Math.floor(diff / 60_000);
  const hours = Math.floor(diff / 3_600_000);
  const days  = Math.floor(diff / 86_400_000);
  if (mins  < 1)  return "just now";
  if (mins  < 60) return `${mins}m ago`;
  if (hours < 24) return `${hours}h ago`;
  return `${days}d ago`;
}

export default function PredictionHistory({ history, onClear, onRestore }: Props) {
  if (history.length === 0) {
    return (
      <div className="text-center py-10 text-muted-foreground">
        <Clock size={30} className="mx-auto mb-3 opacity-25" />
        <p className="text-sm font-semibold">No predictions yet</p>
        <p className="text-[0.6875rem] mt-1 opacity-60">Your history will appear here</p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between mb-2">
        <span className="text-[0.6875rem] font-semibold uppercase tracking-widest text-muted-foreground">
          {history.length} saved
        </span>
        <button
          onClick={onClear}
          className="flex items-center gap-1 text-[0.6875rem] text-muted-foreground hover:text-destructive transition-colors"
        >
          <Trash2 size={11} /> Clear all
        </button>
      </div>

      {history.map((r, i) => (
        <button
          key={r.id}
          onClick={() => onRestore(r)}
          className="w-full text-left rounded-xl border border-border bg-muted/30 hover:bg-accent/60 hover:border-primary/30 px-4 py-3 transition-all duration-200 group hover:shadow-sm"
          style={{ animationDelay: `${i * 40}ms` }}
        >
          <div className="flex items-start justify-between gap-2">
            <p className="font-mono text-base font-bold text-foreground group-hover:text-primary transition-colors">
              {formatINRShort(r.price)}
            </p>
            <span className="text-[0.6rem] text-muted-foreground font-mono whitespace-nowrap mt-0.5">
              {timeAgo(r.timestamp)}
            </span>
          </div>
          <div className="flex items-center gap-3 mt-1">
            <span className="flex items-center gap-1 text-[0.6875rem] text-muted-foreground">
              <MapPin size={10} />{r.location}
            </span>
            <span className="text-[0.6875rem] text-muted-foreground">
              {r.inputs.area} ft² · {r.inputs.bedrooms}bd · {r.inputs.bathrooms}ba
            </span>
          </div>
          <div className="flex items-center gap-1 mt-1.5">
            <div className="h-1.5 flex-1 rounded-full bg-muted overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-primary to-[hsl(var(--primary-glow))]"
                style={{ width: `${r.confidence}%` }}
              />
            </div>
            <span className="font-mono text-[0.625rem] text-muted-foreground w-8 text-right">
              {r.confidence}%
            </span>
          </div>
        </button>
      ))}
    </div>
  );
}
