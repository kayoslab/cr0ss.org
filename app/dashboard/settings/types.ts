export type BodyProfile = {
  weight_kg: number;
  height_cm?: number | null;
  body_fat_percentage?: number | null;
  muscle_percentage?: number | null;
  vd_l_per_kg?: number | null;
  half_life_hours?: number | null;
  caffeine_sensitivity?: number | null;
  bioavailability?: number | null;
  age?: number | null;
  sex?: string | null;
  notes?: string | null;
};

export type BodyFormState = {
  weight_kg: string;
  height_cm: string;
  body_fat_percentage: string;
  muscle_percentage: string;
  vd_l_per_kg: string;
  half_life_hours: string;
  caffeine_sensitivity: string;
  bioavailability: string;
  age: string;
  sex: string;
  notes: string;
};

export type GoalPeriod = 'monthly' | 'daily';

export type GoalValue = {
  target: number;
  period: GoalPeriod;
};

export type Goals = {
  running_distance_km: GoalValue;
  steps: GoalValue;
  reading_minutes: GoalValue;
  outdoor_minutes: GoalValue;
  writing_minutes: GoalValue;
  coding_minutes: GoalValue;
  focus_minutes: GoalValue;
};

export type DayPayload = {
  date: string; // YYYY-MM-DD
  sleep_score: number;
  focus_minutes: number;
  steps: number;
  reading_minutes: number;
  outdoor_minutes: number;
  writing_minutes: number;
  coding_minutes: number;
};

export type CoffeeBrewingMethod =
  'espresso' | 'v60' | 'chemex' | 'moka' | 'aero' | 'cold_brew' | 'other';

export type CoffeeLogPayload = {
  date: string; // YYYY-MM-DD
  time?: string; // HH:mm
  type: CoffeeBrewingMethod;
  amount_ml?: number;
  coffee_cf_id?: string | null; // "0" for None (treated as no link)
};

export type WorkoutPayload = {
  date: string; // YYYY-MM-DD
  workout_type:
    | 'running'
    | 'climbing'
    | 'bouldering'
    | 'rowing'
    | 'cycling'
    | 'hiking'
    | 'strength'
    | 'other';
  duration_min: number;
  intensity?: 'low' | 'moderate' | 'high' | 'max';
  perceived_effort?: number; // 1-10
  details?: Record<string, string | number | boolean | object>;
  notes?: string;
};

export type CoffeeRow = { id: string; name: string; roaster: string };

export type StravaStatus = {
  connected: boolean;
  athlete?: { id: string; name: string | null };
  lastSync?: string | null;
};

export const methodDefaults: Record<CoffeeBrewingMethod, number> = {
  espresso: 38,
  v60: 250,
  chemex: 300,
  moka: 60,
  aero: 200,
  cold_brew: 250,
  other: 200,
};

export const emptyGoals: Goals = {
  running_distance_km: { target: 0, period: 'monthly' },
  steps: { target: 0, period: 'daily' },
  reading_minutes: { target: 0, period: 'daily' },
  outdoor_minutes: { target: 0, period: 'daily' },
  writing_minutes: { target: 0, period: 'daily' },
  coding_minutes: { target: 0, period: 'daily' },
  focus_minutes: { target: 0, period: 'daily' },
};

export const emptyDay = (dateStr: string): DayPayload => ({
  date: dateStr,
  sleep_score: 0,
  focus_minutes: 0,
  steps: 0,
  reading_minutes: 0,
  outdoor_minutes: 0,
  writing_minutes: 0,
  coding_minutes: 0,
});
