function notFound(req, res) {
  return res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
}

function redactSensitiveUrl(originalUrl) {
  const [pathname, query] = originalUrl.split('?');
  if (!query) return pathname;

  const safeQuery = query
    .split('&')
    .map((part) => {
      const [rawKey, ...rest] = part.split('=');
      const key = decodeURIComponent(rawKey.replace(/\+/g, ' ')).toLowerCase();
      if (/password|pass|token|authorization|secret|api[_-]?key|jwt/.test(key)) {
        return `${rawKey}=[REDACTED]`;
      }
      return rest.length ? `${rawKey}=${rest.join('=')}` : rawKey;
    })
    .join('&');

  return `${pathname}?${safeQuery}`;
}

function errorHandler(error, req, res, next) {
  if (res.headersSent) {
    return next(error);
  }
console.error("REAL ERROR:", req.method, req.originalUrl, req.headers.origin, err.stack);
  console.error('[API ERROR]', {
    method: req.method,
    url: redactSensitiveUrl(req.originalUrl),
    origin: req.headers.origin || '(no Origin header)',
    stack: error?.stack || String(error),
  });

  if (error.name === 'CastError') {
    return res.status(400).json({ success: false, message: 'Invalid identifier' });
  }

  if (error.name === 'ValidationError') {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: Object.fromEntries(
        Object.entries(error.errors).map(([key, value]) => [key, value.message])
      ),
    });
  }

  if (error.code === 11000) {
    return res.status(409).json({ success: false, message: 'Duplicate value' });
  }

  const status = error.status >= 400 && error.status < 600 ? error.status : 500;
  return res.status(status).json({
    success: false,
    message: status === 500 ? 'Internal server error' : error.message,
  });
}

module.exports = { notFound, errorHandler };
