import { describe, expect, it } from 'vitest';
import { calculateStreak } from './streak';

describe('calculateStreak', () => {
  it('returns zeroes for an empty array', () => {
    expect(calculateStreak([])).toEqual({ current: 0, longest: 0 });
  });

  it('handles a single true day', () => {
    expect(calculateStreak([true])).toEqual({ current: 1, longest: 1 });
  });

  it('handles a single false day', () => {
    expect(calculateStreak([false])).toEqual({ current: 0, longest: 0 });
  });

  it('counts the full run when all days are true', () => {
    expect(calculateStreak([true, true, true, true])).toEqual({
      current: 4,
      longest: 4,
    });
  });

  it('returns zeroes when all days are false', () => {
    expect(calculateStreak([false, false, false])).toEqual({
      current: 0,
      longest: 0,
    });
  });

  it('handles a leading streak shorter than an older longest streak', () => {
    expect(
      calculateStreak([true, true, false, true, true, true, false, true])
    ).toEqual({ current: 2, longest: 3 });
  });

  it('handles a leading streak equal to the longest streak', () => {
    expect(calculateStreak([true, true, true, false, true, true])).toEqual({
      current: 3,
      longest: 3,
    });
    expect(calculateStreak([true, true, false, true, true])).toEqual({
      current: 2,
      longest: 2,
    });
  });

  it('returns current 0 with positive longest when the most recent day is missed', () => {
    expect(calculateStreak([false, true, true, true])).toEqual({
      current: 0,
      longest: 3,
    });
    expect(calculateStreak([false, true, false, true, true])).toEqual({
      current: 0,
      longest: 2,
    });
  });
});
