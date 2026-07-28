import type { Lead, LeadStatus } from '@/lib/types';

/** Maps each status to a CSS modifier class defined in globals.css. */
const STATUS_CLASS: Record<LeadStatus, string> = {
  New: 'badge-new',
  Engaged: 'badge-engaged',
  'Proposal Sent': 'badge-proposal',
  'Closed-Won': 'badge-won',
  'Closed-Lost': 'badge-lost',
};

// Fixed locale and timezone keep server-rendered dates deterministic.
const dateFormatter = new Intl.DateTimeFormat('en-GB', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'UTC',
});

export default function LeadTable({ leads }: { leads: Lead[] }) {
  if (leads.length === 0) {
    return (
      <div className="card empty-state">
        <p className="empty-title">No leads yet</p>
        <p className="empty-hint">Add your first lead using the form to see it appear here.</p>
      </div>
    );
  }

  return (
    <div className="card table-card">
      <div className="table-scroll">
        <table>
          <caption className="visually-hidden">All leads, newest first</caption>
          <thead>
            <tr>
              <th scope="col">Name</th>
              <th scope="col">Email</th>
              <th scope="col">Status</th>
              <th scope="col">Created</th>
            </tr>
          </thead>
          <tbody>
            {leads.map((lead) => (
              <tr key={lead.id}>
                <td className="cell-name">{lead.name}</td>
                <td>
                  <a href={`mailto:${lead.email}`} className="email-link">
                    {lead.email}
                  </a>
                </td>
                <td>
                  <span className={`badge ${STATUS_CLASS[lead.status] ?? ''}`}>{lead.status}</span>
                </td>
                <td className="cell-date">
                  <time dateTime={lead.createdAt}>
                    {dateFormatter.format(new Date(lead.createdAt))}
                  </time>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
