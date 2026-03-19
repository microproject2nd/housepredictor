// ─── Shared types for the Quantum House Price Predictor ─────────────────────

export interface FormValues {
  area:      string;
  bedrooms:  string;
  bathrooms: string;
  stories:   string;
  parking:   string;
  location:  string;
}

export interface FormErrors {
  area?:      string;
  bedrooms?:  string;
  bathrooms?: string;
  stories?:   string;
  parking?:   string;
  location?:  string;
}

export interface PredictionRecord {
  id:        string;
  timestamp: number;
  inputs:    FormValues;
  price:     number;
  confidence: number;
  location:  string;
}

export interface ContributionBreakdown {
  base:     number;
  area:     number;
  bedrooms: number;
  bathrooms:number;
  stories:  number;
  parking:  number;
  location: number; // multiplier effect
  total:    number;
}
