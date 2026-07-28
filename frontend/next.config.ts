import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { NextConfig } from 'next';

// The repo root also has a package-lock.json (for the combined `npm run dev`
// script), so pin the tracing root to this app to avoid an ambiguous-root warning.
const appDir = path.dirname(fileURLToPath(import.meta.url));

const nextConfig: NextConfig = {
  outputFileTracingRoot: appDir,
};

export default nextConfig;
