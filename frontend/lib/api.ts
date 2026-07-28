import type { CreateLeadInput, Lead } from './types';

/**
 * Base URL of the Express API. Only ever read on the server: the browser talks
 * to this app's server actions, which in turn call the API.
 */
const API_URL = (process.env.API_URL ?? 'http://localhost:4000').replace(/\/$/, '');

/**
 * Free hosting tiers suspend an idle service and take up to ~50s to boot it
 * again. While that happens the platform edge refuses the connection or answers
 * with a gateway error, so a single attempt would report the API as unreachable
 * when it is really just waking up. Retry across a budget that outlasts a boot.
 */
const ATTEMPT_TIMEOUT_MS = 8_000;
const RETRY_BUDGET_MS = 45_000;
const RETRY_BASE_DELAY_MS = 1_000;
const RETRY_MAX_DELAY_MS = 8_000;

/** Gateway errors: the request never reached the app, so repeating it is safe. */
const COLD_START_STATUSES = new Set([502, 503, 504]);

const UNREACHABLE_MESSAGE = `Could not reach the API at ${API_URL}. Is the backend running?`;

/** Shape of an error response from the backend. */
interface ApiError {
  error?: string;
  details?: Record<string, string>;
}

export type CreateLeadResult =
  | { ok: true; lead: Lead }
  | { ok: false; message: string; fieldErrors?: Record<string, string> };

class ApiUnreachableError extends Error {
  constructor() {
    super(UNREACHABLE_MESSAGE);
    this.name = 'ApiUnreachableError';
  }
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

interface RequestOptions {
  /**
   * Repeat an attempt that timed out. Only safe for idempotent requests: a POST
   * that times out may still have been applied on the server.
   */
  retryOnTimeout: boolean;
}

/**
 * Fetches with a per-attempt timeout, retrying with exponential backoff while
 * the failure looks like a service that has not finished starting.
 */
async function requestWithRetry(
  path: string,
  init: RequestInit,
  { retryOnTimeout }: RequestOptions
): Promise<Response> {
  const deadline = Date.now() + RETRY_BUDGET_MS;

  for (let attempt = 1; ; attempt += 1) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), ATTEMPT_TIMEOUT_MS);

    try {
      const response = await fetch(`${API_URL}${path}`, { ...init, signal: controller.signal });
      if (!COLD_START_STATUSES.has(response.status)) return response;
    } catch {
      // A refused or dropped connection means the request was never applied, so
      // it can always be replayed. A timeout is ambiguous — the server may have
      // processed it — so only replay when the caller says that is safe.
      if (controller.signal.aborted && !retryOnTimeout) throw new ApiUnreachableError();
    } finally {
      clearTimeout(timer);
    }

    const delay = Math.min(RETRY_BASE_DELAY_MS * 2 ** (attempt - 1), RETRY_MAX_DELAY_MS);
    if (Date.now() + delay >= deadline) throw new ApiUnreachableError();
    await sleep(delay);
  }
}

export async function fetchLeads(): Promise<Lead[]> {
  // Leads change on every submission, so never serve a cached list.
  const response = await requestWithRetry(
    '/leads',
    { cache: 'no-store' },
    { retryOnTimeout: true }
  );

  if (!response.ok) {
    const body = (await response.json().catch(() => ({}))) as ApiError;
    throw new Error(body.error ?? `Failed to load leads (HTTP ${response.status})`);
  }

  const body = (await response.json()) as { data: Lead[] };
  return body.data;
}

export async function createLead(input: CreateLeadInput): Promise<CreateLeadResult> {
  let response: Response;

  try {
    response = await requestWithRetry(
      '/leads',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
      },
      { retryOnTimeout: false }
    );
  } catch {
    return { ok: false, message: UNREACHABLE_MESSAGE };
  }

  const body = (await response.json().catch(() => ({}))) as ApiError & { data?: Lead };

  if (!response.ok) {
    return {
      ok: false,
      message: body.error ?? `Failed to add lead (HTTP ${response.status})`,
      fieldErrors: body.details,
    };
  }

  return { ok: true, lead: body.data as Lead };
}
