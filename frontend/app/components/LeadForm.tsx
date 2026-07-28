'use client';

import { useActionState, useEffect, useRef } from 'react';
import { createLeadAction } from '@/app/actions';
import { initialFormState } from '@/lib/form-state';
import { LEAD_STATUSES } from '@/lib/types';

export default function LeadForm() {
  const [state, formAction, isPending] = useActionState(createLeadAction, initialFormState);
  const formRef = useRef<HTMLFormElement>(null);

  // Clear the inputs after a lead is stored, but keep whatever the user typed
  // when the submission failed so they can correct it.
  useEffect(() => {
    if (state.status === 'success') formRef.current?.reset();
  }, [state.status, state.submittedAt]);

  const errors = state.fieldErrors ?? {};

  return (
    <form ref={formRef} action={formAction} className="card form" noValidate>
      <h2 className="card-title">Add a lead</h2>

      <div className="field">
        <label htmlFor="name">Name</label>
        <input
          id="name"
          name="name"
          type="text"
          placeholder="full name"
          autoComplete="name"
          aria-invalid={Boolean(errors.name)}
          aria-describedby={errors.name ? 'name-error' : undefined}
        />
        {errors.name && (
          <p id="name-error" className="field-error">
            {errors.name}
          </p>
        )}
      </div>

      <div className="field">
        <label htmlFor="email">Email</label>
        <input
          id="email"
          name="email"
          type="email"
          placeholder="email"
          autoComplete="email"
          aria-invalid={Boolean(errors.email)}
          aria-describedby={errors.email ? 'email-error' : undefined}
        />
        {errors.email && (
          <p id="email-error" className="field-error">
            {errors.email}
          </p>
        )}
      </div>

      <div className="field">
        <label htmlFor="status">Status</label>
        <select id="status" name="status" defaultValue="New">
          {LEAD_STATUSES.map((status) => (
            <option key={status} value={status}>
              {status}
            </option>
          ))}
        </select>
        {errors.status && <p className="field-error">{errors.status}</p>}
      </div>

      <button type="submit" className="button" disabled={isPending}>
        {isPending ? 'Adding…' : 'Add lead'}
      </button>

      {state.status !== 'idle' && state.message && (
        <p
          className={state.status === 'success' ? 'alert alert-success' : 'alert alert-error'}
          role="status"
          aria-live="polite"
        >
          {state.message}
        </p>
      )}
    </form>
  );
}
