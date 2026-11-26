function notFound(req, res, next) {
  const error = new Error(`Route not found: ${req.method} ${req.originalUrl}`);
  error.status = 404;
  next(error);
}

function errorHandler(error, req, res, next) {
  if (res.headersSent) {
    return next(error);
  }

  if (
    error.status === 400 ||
    (error instanceof SyntaxError && "body" in error)
  ) {
    return res.status(400).json({ error: "Request body must contain valid JSON." });
  }

  const status = Number.isInteger(error.status) ? error.status : 500;
  res.status(status).json({
    error: status === 500 ? "Internal server error." : error.message
  });
}

module.exports = { notFound, errorHandler };
