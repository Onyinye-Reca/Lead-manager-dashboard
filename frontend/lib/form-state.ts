/**
 * State shared between the "Add lead" form and its server action.
 *
 * This lives outside app/actions.ts on purpose: a "use server" module may only
 * export async functions, so the initial-state value cannot be declared there.
 */
export interface FormState {
  status: 'idle' | 'success' | 'error';
  message?: string;
  fieldErrors?: Record<string, string>;
  /** Changes on every successful submit so the form knows when to reset. */
  submittedAt?: number;
}

export const initialFormState: FormState = { status: 'idle' };
