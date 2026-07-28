'use server';

import { revalidatePath } from 'next/cache';
import { createLead } from '@/lib/api';
import type { FormState } from '@/lib/form-state';
import { LEAD_STATUSES, type LeadStatus } from '@/lib/types';

/**
 * Server action behind the "Add lead" form. Runs on the Next.js server, so the
 * browser never calls the Express API directly and no CORS setup is required.
 */
export async function createLeadAction(
  _prevState: FormState,
  formData: FormData
): Promise<FormState> {
  const name = String(formData.get('name') ?? '').trim();
  const email = String(formData.get('email') ?? '').trim();
  const status = String(formData.get('status') ?? 'New');

  // Cheap client-visible validation; the API validates again authoritatively.
  const fieldErrors: Record<string, string> = {};
  if (!name) fieldErrors.name = 'Name is required';
  if (!email) fieldErrors.email = 'Email is required';
  if (!LEAD_STATUSES.includes(status as LeadStatus)) fieldErrors.status = 'Pick a valid status';

  if (Object.keys(fieldErrors).length > 0) {
    return { status: 'error', message: 'Please fix the highlighted fields.', fieldErrors };
  }

  const result = await createLead({ name, email, status: status as LeadStatus });

  if (!result.ok) {
    return { status: 'error', message: result.message, fieldErrors: result.fieldErrors };
  }

  revalidatePath('/');

  return {
    status: 'success',
    message: `${result.lead.name} was added to your leads.`,
    submittedAt: Date.now(),
  };
}
