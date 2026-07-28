export function notFoundHandler(req, res) {
  res.status(404).json({ error: `Route not found: ${req.method} ${req.originalUrl}` });
}

/**
 * Translates the errors this API can actually produce into useful HTTP
 * responses, and hides anything unexpected behind a generic 500.
 */
// eslint-disable-next-line no-unused-vars -- Express identifies error handlers by arity.
export function errorHandler(error, _req, res, _next) {
  // Mongoose schema validation (missing name, bad email, invalid status).
  if (error.name === 'ValidationError') {
    return res.status(400).json({
      error: 'Validation failed',
      details: Object.fromEntries(
        Object.entries(error.errors).map(([field, err]) => [field, err.message])
      ),
    });
  }

  // Unique index violation on email.
  if (error.code === 11000) {
    return res.status(409).json({
      error: 'A lead with this email already exists',
      details: { email: 'Email must be unique' },
    });
  }

  // Malformed JSON body from body-parser.
  if (error.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Request body must be valid JSON' });
  }

  console.error('Unhandled error:', error);
  return res.status(500).json({ error: 'Internal server error' });
}
