/**
 * Calculate current and longest streaks over a most-recent-first
 * (`ORDER BY date DESC`) boolean series.
 */
export function calculateStreak(data: readonly boolean[]): {
  current: number;
  longest: number;
} {
  let current = 0;
  let longest = 0;
  let streak = 0;
  let inLeadingRun = true;

  for (const met of data) {
    if (met) {
      streak++;
      if (inLeadingRun) {
        current = streak;
      }
      if (streak > longest) {
        longest = streak;
      }
    } else {
      inLeadingRun = false;
      streak = 0;
    }
  }

  return { current, longest };
}
