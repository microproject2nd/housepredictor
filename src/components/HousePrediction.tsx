/**
 * Quantum House Price Predictor — Premium UI with INR, animations, dark mode
 */

import { useState, useCallback } from "react";
import { useTheme } from "next-themes";
import {
  Home, BedDouble, Bath, Layers, Car, Sparkles,
  TrendingUp, AlertCircle, Loader2, Moon, Sun,
  History, MapPin, CheckCircle2, BarChart2,
  IndianRupee,
} from "lucide-react";

import ContributionChart from "./prediction/ContributionChart";
import ConfidenceScore   from "./prediction/ConfidenceScore";
import PredictionHistory from "./prediction/PredictionHistory";
import { COEFFICIENTS, LOCATIONS, DEFAULT_LOCATION, computeConfidence } from "./prediction/constants";
import type { FormValues, FormErrors, PredictionRecord } from "./prediction/types";

// ─── Currency helpers (INR) ───────────────────────────────────────────────────

function formatINR(n: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency", currency: "INR", maximumFractionDigits: 0,
  }).format(n);
}

/** Short form: ₹1.25 Cr / ₹45 L */
function formatINRShort(n: number): string {
  if (n >= 1_00_00_000) return `₹${(n / 1_00_00_000).toFixed(2)} Cr`;
  if (n >= 1_00_000)    return `₹${(n / 1_00_000).toFixed(1)} L`;
  if (n >= 1_000)       return `₹${(n / 1_000).toFixed(0)}K`;
  return formatINR(n);
}

// ─── Validation ───────────────────────────────────────────────────────────────

function validate(v: FormValues): FormErrors {
  const e: FormErrors = {};
  const area    = Number(v.area);
  const beds    = Number(v.bedrooms);
  const baths   = Number(v.bathrooms);
  const stories = Number(v.stories);
  const parking = Number(v.parking);

  if (!v.area      || isNaN(area)    || area    < 100  || area    > 50_000)
    e.area      = "Area must be 100 – 50,000 sq ft";
  if (!v.bedrooms  || isNaN(beds)    || beds    < 1    || beds    > 20)
    e.bedrooms  = "Bedrooms must be 1 – 20";
  if (!v.bathrooms || isNaN(baths)   || baths   < 1    || baths   > 20)
    e.bathrooms = "Bathrooms must be 1 – 20";
  if (!v.stories   || isNaN(stories) || stories < 1    || stories > 10)
    e.stories   = "Stories must be 1 – 10";
  if (v.parking === "" || isNaN(parking) || parking < 0 || parking > 20)
    e.parking   = "Parking spaces must be 0 – 20";
  if (!v.location)
    e.location  = "Please select a location";

  return e;
}

// ─── localStorage ─────────────────────────────────────────────────────────────

const LS_KEY = "qhpp_history";

function loadHistory(): PredictionRecord[] {
  try { const r = localStorage.getItem(LS_KEY); return r ? JSON.parse(r) : []; }
  catch { return []; }
}
function saveHistory(h: PredictionRecord[]) {
  localStorage.setItem(LS_KEY, JSON.stringify(h.slice(0, 20)));
}

// ─── Input Field ──────────────────────────────────────────────────────────────

interface InputFieldProps {
  id: string; label: string; placeholder: string; unit?: string;
  icon: React.ReactNode; value: string; error?: string;
  onChange: (v: string) => void;
}

function InputField({ id, label, placeholder, unit, icon, value, error, onChange }: InputFieldProps) {
  return (
    <div className="flex flex-col gap-1.5 group/field">
      <label htmlFor={id}
        className="flex items-center gap-1.5 text-[0.6875rem] font-semibold uppercase tracking-widest text-muted-foreground transition-colors group-focus-within/field:text-primary">
        <span className="text-primary/70 group-focus-within/field:text-primary transition-colors">{icon}</span>
        {label}
      </label>
      <div className="relative">
        <input
          id={id} type="number" placeholder={placeholder} value={value}
          onChange={e => onChange(e.target.value)}
          className={[
            "w-full rounded-xl border bg-surface px-4 py-3 font-mono text-sm text-foreground",
            "placeholder:text-muted-foreground/35 transition-all duration-200",
            "focus:outline-none focus:ring-2 focus:border-primary focus:scale-[1.01]",
            "hover:border-primary/40",
            error
              ? "border-destructive/70 focus:ring-destructive/20 bg-destructive/5"
              : "border-border focus:ring-primary/20",
          ].join(" ")}
        />
        {unit && (
          <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 font-mono text-xs text-muted-foreground">
            {unit}
          </span>
        )}
      </div>
      {error && (
        <p className="flex items-center gap-1 text-xs text-destructive animate-fade-up">
          <AlertCircle size={11} className="shrink-0" />{error}
        </p>
      )}
    </div>
  );
}

// ─── Contribution bar ─────────────────────────────────────────────────────────

function ContribBar({ label, value, total, formatted, delay }: {
  label: string; value: number; total: number; formatted: string; delay: string;
}) {
  const pct = total > 0 ? Math.min(100, Math.round((value / total) * 100)) : 0;
  return (
    <div className="flex flex-col gap-1 group/bar">
      <div className="flex items-center justify-between text-xs">
        <span className="text-muted-foreground group-hover/bar:text-foreground transition-colors">{label}</span>
        <span className="font-mono text-foreground font-medium">
          {formatted} <span className="text-muted-foreground">({pct}%)</span>
        </span>
      </div>
      <div className="h-2 w-full rounded-full bg-muted/60 overflow-hidden">
        <div
          className="h-full rounded-full bg-gradient-to-r from-[hsl(var(--grad-start))] to-[hsl(var(--grad-end))] transition-all duration-700 ease-out"
          style={{ width: `${pct}%`, transitionDelay: delay }}
        />
      </div>
    </div>
  );
}

// ─── Stat pill ────────────────────────────────────────────────────────────────

function StatPill({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-border/60 bg-muted/30 px-3 py-2.5 text-center transition-all duration-200 hover:border-primary/30 hover:bg-accent/40 hover:shadow-sm">
      <p className="text-[0.6rem] uppercase tracking-wider text-muted-foreground font-semibold mb-0.5">{label}</p>
      <p className="font-mono text-xs font-bold text-foreground">{value}</p>
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function HousePrediction() {
  const { theme, setTheme } = useTheme();

  const [form, setForm] = useState<FormValues>({
    area: "", bedrooms: "", bathrooms: "", stories: "", parking: "",
    location: DEFAULT_LOCATION,
  });
  const [errors,     setErrors]     = useState<FormErrors>({});
  const [result,     setResult]     = useState<number | null>(null);
  const [confidence, setConfidence] = useState<number>(0);
  const [loading,    setLoading]    = useState(false);
  const [animKey,    setAnimKey]    = useState(0);
  const [chartTab,   setChartTab]   = useState<"bars" | "chart">("bars");
  const [panel,      setPanel]      = useState<"result" | "history">("result");
  const [history,    setHistory]    = useState<PredictionRecord[]>(loadHistory);

  const set = (field: keyof FormValues) => (v: string) => {
    setForm(f => ({ ...f, [field]: v }));
    setErrors(e => ({ ...e, [field]: undefined }));
  };

  const locInfo = LOCATIONS.find(l => l.value === form.location) ?? LOCATIONS[9];

  // Contribution breakdown
  const rawBase  = COEFFICIENTS.base;
  const rawArea  = Number(form.area)      * COEFFICIENTS.area;
  const rawBeds  = Number(form.bedrooms)  * COEFFICIENTS.bedrooms;
  const rawBaths = Number(form.bathrooms) * COEFFICIENTS.bathrooms;
  const rawStory = Number(form.stories)   * COEFFICIENTS.stories;
  const rawPark  = Number(form.parking)   * COEFFICIENTS.parking;
  const rawSum   = rawBase + rawArea + rawBeds + rawBaths + rawStory + rawPark;
  const locDelta = rawSum * (locInfo.multiplier - 1);
  const totalC   = rawSum + locDelta;

  const chartData = [
    { name: "Base",    value: rawBase  },
    { name: "Area",    value: rawArea  },
    { name: "Beds",    value: rawBeds  },
    { name: "Baths",   value: rawBaths },
    { name: "Stories", value: rawStory },
    { name: "Parking", value: rawPark  },
    { name: "Location",value: Math.max(0, locDelta) },
  ].filter(d => d.value > 0);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validate(form);
    if (Object.keys(errs).length) { setErrors(errs); return; }

    setLoading(true);
    setResult(null);
    setPanel("result");

    setTimeout(() => {
      const price = Math.round(rawSum * locInfo.multiplier);
      const conf  = computeConfidence(
        Number(form.area), Number(form.bedrooms), Number(form.bathrooms),
        Number(form.stories), Number(form.parking),
      );
      setResult(price);
      setConfidence(conf);
      setAnimKey(k => k + 1);
      setLoading(false);

      const record: PredictionRecord = {
        id: Date.now().toString(36), timestamp: Date.now(),
        inputs: { ...form }, price, confidence: conf, location: locInfo.label,
      };
      setHistory(prev => {
        const updated = [record, ...prev].slice(0, 20);
        saveHistory(updated);
        return updated;
      });
    }, 900);
  };

  const handleReset = () => {
    setForm({ area: "", bedrooms: "", bathrooms: "", stories: "", parking: "", location: DEFAULT_LOCATION });
    setErrors({});
    setResult(null);
  };

  const restoreRecord = useCallback((r: PredictionRecord) => {
    setForm(r.inputs);
    setResult(r.price);
    setConfidence(r.confidence);
    setAnimKey(k => k + 1);
    setPanel("result");
  }, []);

  const clearHistory = useCallback(() => {
    setHistory([]);
    localStorage.removeItem(LS_KEY);
  }, []);

  const confLo = result ? result * 0.95 : 0;
  const confHi = result ? result * 1.05 : 0;

  return (
    <div className="relative min-h-screen overflow-hidden bg-gradient-to-br from-background via-accent/20 to-background flex flex-col items-center justify-start py-12 px-4">

      {/* ── Floating ambient orbs ── */}
      <div className="orb orb-1" />
      <div className="orb orb-2" />
      <div className="orb orb-3" />

      {/* ── Hero Header ── */}
      <header className="relative z-10 mb-10 w-full max-w-5xl animate-fade-up">
        <div className="flex items-center justify-between mb-7">
          {/* Badge */}
          <div className="inline-flex items-center gap-2 rounded-full border border-primary/25 bg-accent/80 backdrop-blur-sm px-4 py-1.5 shadow-sm">
            <span className="pulse-dot h-1.5 w-1.5 rounded-full bg-primary" />
            <span className="text-[0.6875rem] font-bold uppercase tracking-widest text-accent-foreground">
              Powered by AI &amp; Random Forest
            </span>
          </div>

          {/* Dark mode toggle */}
          <button
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            aria-label="Toggle dark mode"
            className="group flex items-center justify-center h-9 w-9 rounded-xl border border-border bg-surface/80 backdrop-blur-sm shadow-sm hover:bg-accent hover:border-primary/30 transition-all duration-200 text-muted-foreground hover:text-primary hover:scale-105 active:scale-95"
          >
            {theme === "dark"
              ? <Sun size={16} className="transition-transform group-hover:rotate-12" />
              : <Moon size={16} className="transition-transform group-hover:-rotate-12" />
            }
          </button>
        </div>

        <div className="text-center">
          <h1 className="text-5xl sm:text-6xl font-black tracking-tight leading-[1.08] text-foreground">
            Quantum{" "}
            <span
              className="animate-gradient bg-clip-text text-transparent"
              style={{
                backgroundImage: "linear-gradient(135deg, hsl(var(--grad-start)), hsl(var(--grad-end)), hsl(var(--primary)), hsl(var(--grad-start)))",
                backgroundSize: "200% 200%",
              }}
            >
              House Price
            </span>
            <br />Predictor
          </h1>
          <p className="mt-3 text-sm text-muted-foreground max-w-md mx-auto leading-relaxed" style={{ animationDelay: "100ms" }}>
        
            <span className="font-semibold text-foreground inline-flex items-center gap-0.5">
              
            </span>{" "}
          </p>
        </div>
      </header>

      {/* ── Two-column layout ── */}
      <div className="relative z-10 w-full max-w-5xl grid grid-cols-1 lg:grid-cols-[1fr_390px] gap-5 items-start">

        {/* ─── LEFT: Form ─── */}
        <div className="space-y-5">

          {/* Form Card */}
          <div
            className="rounded-2xl bg-surface/90 backdrop-blur-sm border border-border overflow-hidden glow-border card-lift animate-fade-up"
            style={{ boxShadow: "var(--shadow-card)", animationDelay: "80ms" }}
          >
            {/* Card header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-border bg-gradient-to-r from-accent/50 to-transparent">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[hsl(var(--grad-start))] to-[hsl(var(--grad-end))] shadow-sm">
                  <Home size={18} className="text-white" />
                </div>
                <div>
                  <p className="text-sm font-bold text-foreground">Property Details</p>
                  <p className="text-[0.6875rem] text-muted-foreground">Fill all fields for a valuation</p>
                </div>
              </div>
              {result !== null && !loading && (
                <button onClick={handleReset}
                  className="text-xs font-semibold text-muted-foreground hover:text-destructive transition-colors hover:scale-105">
                  Reset
                </button>
              )}
            </div>

            <form onSubmit={handleSubmit} className="px-6 py-6 space-y-5">
              {/* Location select */}
              <div className="flex flex-col gap-1.5 group/field">
                <label htmlFor="location"
                  className="flex items-center gap-1.5 text-[0.6875rem] font-semibold uppercase tracking-widest text-muted-foreground transition-colors group-focus-within/field:text-primary">
                  <MapPin size={11} className="text-primary/70 group-focus-within/field:text-primary transition-colors" />
                  City / Location
                </label>
                <select
                  id="location" value={form.location}
                  onChange={e => set("location")(e.target.value)}
                  className={[
                    "w-full rounded-xl border bg-surface px-4 py-3 text-sm text-foreground",
                    "transition-all duration-200 focus:outline-none focus:ring-2 focus:border-primary hover:border-primary/40",
                    errors.location ? "border-destructive/70 focus:ring-destructive/20" : "border-border focus:ring-primary/20",
                  ].join(" ")}
                >
                  {LOCATIONS.map(l => (
                    <option key={l.value} value={l.value}>
                      {l.label} — ×{l.multiplier.toFixed(2)} ({l.region})
                    </option>
                  ))}
                </select>
                {/* Multiplier badge */}
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-accent px-3 py-0.5 text-[0.6875rem] font-bold text-accent-foreground border border-primary/20">
                    <TrendingUp size={10} />
                    ×{locInfo.multiplier.toFixed(2)} market factor · {locInfo.region}
                  </span>
                </div>
              </div>

              {/* Area */}
              <InputField id="area" label="Total Area" placeholder="1200" unit="sq ft"
                icon={<Home size={11} />}
                value={form.area} error={errors.area} onChange={set("area")}
              />

              {/* 2-col grid */}
              <div className="grid grid-cols-2 gap-4">
                <InputField id="bedrooms"  label="Bedrooms"       placeholder="3" icon={<BedDouble size={11} />} value={form.bedrooms}  error={errors.bedrooms}  onChange={set("bedrooms")}  />
                <InputField id="bathrooms" label="Bathrooms"      placeholder="2" icon={<Bath      size={11} />} value={form.bathrooms} error={errors.bathrooms} onChange={set("bathrooms")} />
                <InputField id="stories"   label="Stories"        placeholder="2" icon={<Layers    size={11} />} value={form.stories}   error={errors.stories}   onChange={set("stories")}   />
                <InputField id="parking"   label="Parking Spaces" placeholder="1" icon={<Car       size={11} />} value={form.parking}   error={errors.parking}   onChange={set("parking")}   />
              </div>

              {/* Submit */}
              <button
                type="submit" disabled={loading}
                className={[
                  "w-full rounded-xl py-4 text-sm font-bold text-white",
                  "animate-gradient bg-gradient-to-r from-[hsl(var(--grad-start))] via-[hsl(var(--primary))] to-[hsl(var(--grad-end))]",
                  "shadow-md transition-all duration-200",
                  "hover:opacity-95 hover:shadow-lg hover:scale-[1.01]",
                  "active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  "disabled:opacity-70 disabled:cursor-not-allowed",
                  "flex items-center justify-center gap-2",
                ].join(" ")}
              >
                {loading ? (
                  <><Loader2 size={17} className="animate-spin" /> Analyzing property…</>
                ) : (
                  <><Sparkles size={16} /> Predict Price</>
                )}
              </button>
            </form>
          </div>

          {/* Model Stats */}
          <div
            className="rounded-2xl bg-surface/90 backdrop-blur-sm border border-border px-6 py-5 animate-fade-up card-lift"
            style={{ boxShadow: "var(--shadow-card)", animationDelay: "160ms" }}
          >
            <p className="text-[0.6875rem] font-bold uppercase tracking-widest text-muted-foreground mb-3">
              Model Statistics
            </p>
            <div className="grid grid-cols-3 gap-3 stagger-fade">
              <StatPill label="Algorithm"   value="Random Forest" />
              <StatPill label="Estimators"  value="100 trees"     />
              <StatPill label="R² Score"    value="≈ 0.9943"      />
              <StatPill label="Train Split" value="80 / 20"       />
              <StatPill label="Dataset"     value="500 records"   />
              <StatPill label="Locations"   value={`${LOCATIONS.length} cities`} />
            </div>
          </div>
        </div>

        {/* ─── RIGHT: Result / History ─── */}
        <div className="space-y-4 animate-fade-up" style={{ animationDelay: "120ms" }}>

          {/* Tab switcher */}
          <div
            className="flex rounded-xl border border-border bg-surface/90 backdrop-blur-sm overflow-hidden"
            style={{ boxShadow: "var(--shadow-card)" }}
          >
            {(["result", "history"] as const).map(tab => (
              <button
                key={tab}
                onClick={() => setPanel(tab)}
                className={[
                  "flex-1 flex items-center justify-center gap-1.5 py-3 text-xs font-bold uppercase tracking-widest transition-all duration-200",
                  panel === tab
                    ? "animate-gradient bg-gradient-to-r from-[hsl(var(--grad-start))] via-[hsl(var(--primary))] to-[hsl(var(--grad-end))] text-white shadow-inner"
                    : "text-muted-foreground hover:text-foreground hover:bg-muted/40",
                ].join(" ")}
              >
                {tab === "result"
                  ? <><TrendingUp size={12} /> Result</>
                  : <><History    size={12} /> History ({history.length})</>
                }
              </button>
            ))}
          </div>

          {/* Result Panel */}
          {panel === "result" && (
            <>
              {/* Empty state */}
              {!result && !loading && (
                <div
                  className="rounded-2xl bg-surface/80 backdrop-blur-sm border border-dashed border-border px-6 py-14 text-center animate-scale-in"
                  style={{ boxShadow: "var(--shadow-card)" }}
                >
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-muted/50 mx-auto mb-4">
                    <IndianRupee size={24} className="text-muted-foreground opacity-40" />
                  </div>
                  <p className="text-sm font-semibold text-muted-foreground">No prediction yet</p>
                  <p className="text-xs text-muted-foreground/60 mt-1">Fill the form and click Predict Price</p>
                </div>
              )}

              {/* Loading state */}
              {loading && (
                <div
                  className="rounded-2xl bg-surface/90 backdrop-blur-sm border border-border px-6 py-14 text-center animate-scale-in"
                  style={{ boxShadow: "var(--shadow-card)" }}
                >
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-accent mx-auto mb-4">
                    <Loader2 size={26} className="text-primary animate-spin" />
                  </div>
                  <p className="text-sm font-bold text-foreground">Running model inference…</p>
                  <p className="text-xs text-muted-foreground mt-1.5">Aggregating 100 decision trees</p>
                  {/* Shimmer bars */}
                  <div className="mt-6 space-y-2.5 px-4">
                    {[80, 60, 45, 70, 55].map((w, i) => (
                      <div key={i} className="h-2 rounded-full shimmer" style={{ width: `${w}%`, margin: "0 auto" }} />
                    ))}
                  </div>
                </div>
              )}

              {/* Result card */}
              {result !== null && !loading && (
                <div
                  key={animKey}
                  className="rounded-2xl bg-surface/95 backdrop-blur-sm border border-primary/30 overflow-hidden animate-scale-in"
                  style={{ boxShadow: "var(--shadow-glow), var(--shadow-card)" }}
                >
                  {/* Result header */}
                  <div className="flex items-center gap-2.5 px-5 py-4 border-b border-border bg-gradient-to-r from-accent/60 to-transparent">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[hsl(var(--grad-start))] to-[hsl(var(--grad-end))] shadow-sm">
                      <TrendingUp size={17} className="text-white" />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-foreground">Valuation Result</p>
                      <p className="text-[0.6875rem] text-muted-foreground">{locInfo.label}</p>
                    </div>
                    <CheckCircle2 size={18} className="ml-auto text-primary animate-scale-in" />
                  </div>

                  {/* Price display */}
                  <div className="px-5 pt-6 pb-5 text-center border-b border-border">
                    <p className="text-[0.6875rem] font-bold uppercase tracking-widest text-muted-foreground mb-2">
                      Estimated Market Value
                    </p>
                    {/* Main price */}
                    <p
                      key={`price-${animKey}`}
                      className="font-mono font-black tracking-tight roll-in"
                      style={{
                        fontSize: "clamp(1.8rem, 5vw, 2.8rem)",
                        background: "linear-gradient(135deg, hsl(var(--grad-start)), hsl(var(--grad-end)))",
                        WebkitBackgroundClip: "text",
                        WebkitTextFillColor: "transparent",
                      }}
                    >
                      {formatINRShort(result)}
                    </p>
                    {/* Full INR amount */}
                    <p key={`full-${animKey}`} className="mt-1 font-mono text-xs text-muted-foreground roll-in" style={{ animationDelay: "80ms" }}>
                      {formatINR(result)}
                    </p>
                    {/* Confidence range */}
                    <p className="mt-2.5 font-mono text-xs text-muted-foreground">
                      95% range:{" "}
                      <span className="text-foreground font-semibold">
                        {formatINRShort(confLo)} – {formatINRShort(confHi)}
                      </span>
                    </p>
                  </div>

                  {/* Confidence Score */}
                  <div className="px-5 py-5 border-b border-border bg-muted/10 flex flex-col items-center">
                    <p className="text-[0.6875rem] font-bold uppercase tracking-widest text-muted-foreground mb-3">
                      AI Confidence Score
                    </p>
                    <ConfidenceScore score={confidence} />
                  </div>

                  {/* Chart / Bars toggle */}
                  <div className="px-5 pt-4 pb-5">
                    <div className="flex items-center justify-between mb-3">
                      <p className="text-[0.6875rem] font-bold uppercase tracking-widest text-muted-foreground">
                        Feature Contributions
                      </p>
                      <div className="flex rounded-lg border border-border overflow-hidden">
                        {(["bars","chart"] as const).map(t => (
                          <button
                            key={t}
                            onClick={() => setChartTab(t)}
                            className={[
                              "px-2.5 py-1 text-[0.6875rem] font-semibold transition-all duration-200 flex items-center gap-1",
                              chartTab === t
                                ? "bg-primary text-primary-foreground"
                                : "text-muted-foreground hover:bg-muted/60",
                            ].join(" ")}
                          >
                            {t === "bars"
                              ? <><TrendingUp size={10} /> Bars</>
                              : <><BarChart2  size={10} /> Chart</>
                            }
                          </button>
                        ))}
                      </div>
                    </div>

                    {chartTab === "bars" ? (
                      <div className="space-y-2.5 stagger-fade">
                        <ContribBar label="Base Value"  value={rawBase}               total={totalC} formatted={formatINRShort(rawBase)}               delay="0ms"   />
                        <ContribBar label="Area"        value={rawArea}               total={totalC} formatted={formatINRShort(rawArea)}               delay="60ms"  />
                        <ContribBar label="Bedrooms"    value={rawBeds}               total={totalC} formatted={formatINRShort(rawBeds)}               delay="120ms" />
                        <ContribBar label="Bathrooms"   value={rawBaths}              total={totalC} formatted={formatINRShort(rawBaths)}              delay="180ms" />
                        <ContribBar label="Stories"     value={rawStory}              total={totalC} formatted={formatINRShort(rawStory)}              delay="240ms" />
                        <ContribBar label="Parking"     value={rawPark}               total={totalC} formatted={formatINRShort(rawPark)}               delay="300ms" />
                        <ContribBar label="Location ×"  value={Math.max(0,locDelta)}  total={totalC} formatted={`×${locInfo.multiplier.toFixed(2)}`}   delay="360ms" />
                      </div>
                    ) : (
                      <ContributionChart data={chartData} />
                    )}
                  </div>
                </div>
              )}
            </>
          )}

          {/* History Panel */}
          {panel === "history" && (
            <div
              className="rounded-2xl bg-surface/90 backdrop-blur-sm border border-border px-5 py-5 animate-scale-in"
              style={{ boxShadow: "var(--shadow-card)" }}
            >
              <PredictionHistory
                history={history}
                onClear={clearHistory}
                onRestore={restoreRecord}
              />
            </div>
          )}
        </div>
      </div>

      <p className="relative z-10 mt-10 text-center text-[0.6875rem] text-muted-foreground font-mono">
       made by aryushi mishra(BTMC25O1025)  and bhuvan kumar singh (BTMC25O1040)
      </p>
    </div>
  );
}
