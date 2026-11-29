'use client';

import { useState } from 'react';
import { followStart } from '@/lib/dates';

/**
 * A start and end date for a form. Choosing a start fills an empty end with
 * the same day, so the end's picker opens there instead of on today, and a
 * set end keeps its distance when the start moves. Bind `start`/`setStart`
 * and `end`/`setEnd` to two date inputs.
 */
export function useDateRange(initialStart = '', initialEnd = '') {
  const [start, setStartValue] = useState(initialStart);
  const [end, setEnd] = useState(initialEnd);
  const setStart = (next: string) => {
    setEnd((current) => followStart(current, start, next));
    setStartValue(next);
  };
  return { start, end, setStart, setEnd };
}
