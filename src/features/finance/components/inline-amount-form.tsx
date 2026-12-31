'use client';

import { useActionState, useEffect, useRef } from 'react';
import { Input } from '@/components/ui/input';
import { SubmitButton } from '@/components/shared/submit-button';
import type { ActionResult } from '@/lib/action-result';
import { cn } from '@/lib/utils';

/**
 * Placeholder for the amount field: the stored figure without trailing zeros,
 * or nothing for a zero so the default "0.00" shows.
 */
export function tidyAmount(value: string | undefined): string | undefined {
  if (value === undefined || value.trim() === '') return undefined;
  const n = Number(value);
  if (!Number.isFinite(n) || n === 0) return undefined;
  return String(n);
}

/**
 * A one-field form that posts an amount for a row: record spending on a budget
 * or update the measured value of a goal. The field is cleared after a
 * successful submit unless `keepValue` is set.
 *
 * The field starts empty. A stored figure is shown as the placeholder rather
 * than pre-filled, because a pre-filled "80.00" cannot be replaced by typing
 * on iPhone Safari, which does not let a number field select its text.
 */
export function InlineAmountForm({
  action,
  id,
  name,
  label,
  submitLabel,
  current,
  placeholder = '0.00',
  min = 0,
  keepValue = false,
  hidden,
  className,
}: {
  action: (prev: ActionResult | null, formData: FormData) => Promise<ActionResult>;
  id: string;
  name: string;
  /** Accessible name of the field, for example "Record spending for Groceries". */
  label: string;
  submitLabel: string;
  /** The figure on record, shown greyed in the empty field. */
  current?: string;
  placeholder?: string;
  min?: number;
  keepValue?: boolean;
  /** Extra fields posted with the amount, such as the month under review. */
  hidden?: Record<string, string>;
  className?: string;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const [state, formAction] = useActionState(action, null);
  useEffect(() => {
    if (state?.ok && !keepValue) formRef.current?.reset();
  }, [state, keepValue]);
  const error = state && !state.ok ? (state.fieldErrors?.[name]?.[0] ?? state.error) : null;
  return (
    <form ref={formRef} action={formAction} className={cn('flex flex-col gap-1', className)}>
      <input type="hidden" name="id" value={id} />
      {hidden &&
        Object.entries(hidden).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      <div className="flex items-center gap-1">
        <Input
          name={name}
          type="number"
          inputMode="decimal"
          min={min}
          step="0.01"
          required
          placeholder={tidyAmount(current) ?? placeholder}
          aria-label={label}
          aria-invalid={error ? true : undefined}
          className="h-7 w-28 text-xs"
        />
        <SubmitButton size="xs" variant="secondary" pendingLabel="Saving…">
          {submitLabel}
        </SubmitButton>
      </div>
      {error && (
        <p role="alert" className="text-destructive text-xs">
          {error}
        </p>
      )}
    </form>
  );
}
