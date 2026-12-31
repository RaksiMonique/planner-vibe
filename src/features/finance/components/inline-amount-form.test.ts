import { describe, expect, it } from 'vitest';
import { tidyAmount } from './inline-amount-form';

describe('tidyAmount', () => {
  it('shows nothing for a missing or zero figure, so the default placeholder shows', () => {
    expect(tidyAmount(undefined)).toBeUndefined();
    expect(tidyAmount('')).toBeUndefined();
    expect(tidyAmount('0')).toBeUndefined();
    expect(tidyAmount('0.00')).toBeUndefined();
  });

  it('drops trailing zeros from a stored figure', () => {
    expect(tidyAmount('80.00')).toBe('80');
    expect(tidyAmount('45.50')).toBe('45.5');
    expect(tidyAmount('1234.56')).toBe('1234.56');
  });

  it('ignores values that are not numbers', () => {
    expect(tidyAmount('abc')).toBeUndefined();
  });
});
