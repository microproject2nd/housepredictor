/** AI Confidence Score — visual arc gauge + label */

interface Props {
  score: number; // 0-100
}

export default function ConfidenceScore({ score }: Props) {
  // Arc parameters
  const r   = 36;
  const cx  = 56;
  const cy  = 52;
  const circumference = Math.PI * r; // half circle

  // Color thresholds
  const color =
    score >= 90 ? "hsl(172 65% 40%)"  :
    score >= 75 ? "hsl(186 85% 38%)"  :
    score >= 60 ? "hsl(43 96% 50%)"   :
                  "hsl(0 84% 60%)";

  const label =
    score >= 90 ? "Very High"   :
    score >= 75 ? "High"        :
    score >= 60 ? "Moderate"    :
                  "Low";

  const dashLen  = (score / 100) * circumference;
  const dashGap  = circumference - dashLen;

  return (
    <div className="flex flex-col items-center gap-1">
      <svg width="112" height="64" viewBox="0 0 112 64" aria-label={`AI Confidence: ${score}%`}>
        {/* Track */}
        <path
          d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`}
          fill="none"
          stroke="hsl(var(--muted))"
          strokeWidth="8"
          strokeLinecap="round"
        />
        {/* Fill */}
        <path
          d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`}
          fill="none"
          stroke={color}
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={`${dashLen} ${dashGap}`}
          style={{ transition: "stroke-dasharray 0.8s cubic-bezier(0.25,0.1,0.25,1)" }}
        />
        {/* Score text */}
        <text x={cx} y={cy - 4} textAnchor="middle" fontSize="18" fontWeight="800"
          fontFamily="var(--font-mono, monospace)" fill={color}>
          {score}%
        </text>
      </svg>
      <p className="text-[0.6875rem] font-bold uppercase tracking-widest" style={{ color }}>
        {label} Confidence
      </p>
      <p className="text-[0.625rem] text-muted-foreground text-center">
        Based on input distribution vs training data
      </p>
    </div>
  );
}
