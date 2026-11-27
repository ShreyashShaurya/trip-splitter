import { useEffect, useRef, useState } from 'react';
import type { SyntheticEvent } from 'react';
import { initialFormValues, MAX_DESCRIPTION_LENGTH, validateExpenseForm } from '../lib/validation';
import type { ExpenseFormValues } from '../lib/validation';
import { CATEGORIES } from '../types';
import type { Member, NewExpense } from '../types';
import { errorProps } from './errorProps';
import { FieldError } from './FieldError';
import { SplitFields } from './SplitFields';

export type SetField = <K extends keyof ExpenseFormValues>(
  key: K,
  value: ExpenseFormValues[K],
) => void;

interface ExpenseFormProps {
  members: readonly Member[];
  /** YYYY-MM-DD. Passed in (not read from the clock here) so tests can fix it. */
  today: string;
  onSave: (expense: NewExpense) => void;
  onCancel: () => void;
}

export function ExpenseForm({ members, today, onSave, onCancel }: ExpenseFormProps) {
  const [values, setValues] = useState(() => initialFormValues(members, today));
  const [submitCount, setSubmitCount] = useState(0);
  const formRef = useRef<HTMLFormElement>(null);

  // Validation is a pure function of the values, so errors are derived on
  // every render rather than kept in state. They stay hidden until the first
  // Save; after that they update live as the user fixes each field.
  const validation = validateExpenseForm(values, members, today);
  const errors = submitCount > 0 && !validation.ok ? validation.errors : {};
  const hasErrors = Object.keys(errors).length > 0;

  // After a failed Save, move keyboard focus to the first field with an error.
  useEffect(() => {
    if (submitCount === 0) return;
    formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [submitCount]);

  const setField: SetField = (key, value) => {
    setValues((previous) => ({ ...previous, [key]: value }));
  };

  const handleSubmit = (event: SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitCount((count) => count + 1);
    if (validation.ok) onSave(validation.expense);
  };

  return (
    // noValidate: we show our own errors instead of the browser's pop-ups.
    <form ref={formRef} className="form" onSubmit={handleSubmit} noValidate>
      {hasErrors && (
        <p className="form-alert" role="alert">
          Please fix the errors below.
        </p>
      )}

      <div className="field">
        <label htmlFor="description">Description</label>
        <input
          id="description"
          type="text"
          value={values.description}
          onChange={(event) => {
            setField('description', event.target.value);
          }}
          {...errorProps('description-error', errors.description)}
        />
        <p className="field-hint">
          {values.description.trim().length}/{MAX_DESCRIPTION_LENGTH} characters
        </p>
        <FieldError id="description-error" message={errors.description} />
      </div>

      <div className="field">
        <label htmlFor="amount">Amount (₹)</label>
        <div className="input-affix">
          <span aria-hidden="true">₹</span>
          <input
            id="amount"
            type="text"
            inputMode="decimal"
            placeholder="0.00"
            value={values.amount}
            onChange={(event) => {
              setField('amount', event.target.value);
            }}
            {...errorProps('amount-error', errors.amount)}
          />
        </div>
        <FieldError id="amount-error" message={errors.amount} />
      </div>

      <div className="field-row">
        <div className="field">
          <label htmlFor="paidBy">Paid by</label>
          <select
            id="paidBy"
            value={values.paidBy}
            onChange={(event) => {
              setField('paidBy', event.target.value);
            }}
            {...errorProps('paidBy-error', errors.paidBy)}
          >
            <option value="">Choose a member</option>
            {members.map((member) => (
              <option key={member.id} value={member.id}>
                {member.name}
              </option>
            ))}
          </select>
          <FieldError id="paidBy-error" message={errors.paidBy} />
        </div>

        <div className="field">
          <label htmlFor="date">Date</label>
          <input
            id="date"
            type="date"
            max={today}
            value={values.date}
            onChange={(event) => {
              setField('date', event.target.value);
            }}
            {...errorProps('date-error', errors.date)}
          />
          <FieldError id="date-error" message={errors.date} />
        </div>

        <div className="field">
          <label htmlFor="category">Category</label>
          <select
            id="category"
            value={values.category}
            onChange={(event) => {
              setField('category', event.target.value);
            }}
            {...errorProps('category-error', errors.category)}
          >
            <option value="">Choose a category</option>
            {CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
          <FieldError id="category-error" message={errors.category} />
        </div>
      </div>

      <SplitFields values={values} errors={errors} members={members} setField={setField} />

      <div className="form-actions">
        <button type="submit" className="button button--primary">
          Save
        </button>
        <button type="button" className="button" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </form>
  );
}
