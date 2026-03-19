// ─── Prediction coefficients — calibrated for Indian real estate (INR) ───────

export const COEFFICIENTS = {
  base:        5_00_000,   // ₹5 Lakh base value
  area:            3_000,  // ₹3,000 per sq ft
  bedrooms:    5_00_000,   // ₹5 Lakh per bedroom
  bathrooms:   3_00_000,   // ₹3 Lakh per bathroom
  stories:     2_00_000,   // ₹2 Lakh per story
  parking:     1_00_000,   // ₹1 Lakh per parking space
} as const;

// ─── Location multipliers (Indian cities) ────────────────────────────────────

export interface LocationOption {
  value:      string;
  label:      string;
  multiplier: number;
  region:     string;
}

export const LOCATIONS: LocationOption[] = [
  { value: "mumbai",      label: "Mumbai, Maharashtra",  multiplier: 2.50, region: "West"       },
  { value: "delhi",       label: "Delhi / NCR",          multiplier: 2.20, region: "North"      },
  { value: "bangalore",   label: "Bengaluru, Karnataka", multiplier: 1.90, region: "South"      },
  { value: "hyderabad",   label: "Hyderabad, Telangana", multiplier: 1.70, region: "South"      },
  { value: "chennai",     label: "Chennai, Tamil Nadu",  multiplier: 1.60, region: "South"      },
  { value: "pune",        label: "Pune, Maharashtra",    multiplier: 1.50, region: "West"       },
  { value: "kolkata",     label: "Kolkata, West Bengal", multiplier: 1.30, region: "East"       },
  { value: "ahmedabad",   label: "Ahmedabad, Gujarat",   multiplier: 1.20, region: "West"       },
  { value: "jaipur",      label: "Jaipur, Rajasthan",    multiplier: 1.10, region: "North"      },
  { value: "tier2",       label: "Tier-2 City",          multiplier: 1.00, region: "General"    },
  { value: "rural",       label: "Rural / Village",      multiplier: 0.55, region: "General"    },
];

export const DEFAULT_LOCATION = "tier2";

// ─── Confidence scoring ───────────────────────────────────────────────────────

export function computeConfidence(
  area: number, bedrooms: number, bathrooms: number,
  stories: number, parking: number,
): number {
  const scores = [
    rangeScore(area,      300,  6000),
    rangeScore(bedrooms,    1,     5),
    rangeScore(bathrooms,   1,     4),
    rangeScore(stories,     1,     4),
    rangeScore(parking,     0,     3),
  ];
  const raw = scores.reduce((a, b) => a + b, 0) / scores.length;
  return Math.round(72 + raw * 25);
}

function rangeScore(val: number, lo: number, hi: number): number {
  if (val >= lo && val <= hi) return 1;
  const dist = val < lo ? (lo - val) / lo : (val - hi) / hi;
  return Math.max(0, 1 - dist * 0.8);
}
