import LeadForm from '@/app/components/LeadForm';
import LeadTable from '@/app/components/LeadTable';
import { fetchLeads } from '@/lib/api';
import type { Lead } from '@/lib/types';

// The lead list must reflect every submission, so render on each request.
export const dynamic = 'force-dynamic';

// The API client retries for up to 45s to ride out a cold start on a suspended
// free-tier backend. Vercel's default 10s function limit would abort that, so
// give this route (and the server action it hosts) enough room to finish.
export const maxDuration = 60;

export default async function HomePage() {
  let leads: Lead[] = [];
  let loadError: string | null = null;

  try {
    leads = await fetchLeads();
  } catch (error) {
    loadError = error instanceof Error ? error.message : 'Failed to load leads.';
  }

  return (
    <main className="page">
      <header className="page-header">
        <h1>Lead Manager</h1>
        <p className="subtitle">Track prospects from first contact through to a closed deal.</p>
      </header>

      <div className="layout">
        <section aria-labelledby="form-heading">
          <h2 id="form-heading" className="visually-hidden">
            Add a lead
          </h2>
          <LeadForm />
        </section>

        <section aria-labelledby="list-heading" className="list-section">
          <div className="list-header">
            <h2 id="list-heading">Leads</h2>
            {!loadError && (
              <span className="count">
                {leads.length} {leads.length === 1 ? 'lead' : 'leads'}
              </span>
            )}
          </div>

          {loadError ? (
            <div className="card alert alert-error" role="alert">
              {loadError}
            </div>
          ) : (
            <LeadTable leads={leads} />
          )}
        </section>
      </div>
    </main>
  );
}
