function notFound(req, res, next) {
  const error = new Error(`Route not found: ${req.method} ${req.originalUrl}`);
  error.status = 404;
  next(error);
}

function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);

  if (error.code === 11000) {
    const field = Object.keys(error.keyPattern || error.keyValue || {})[0] || "unknown";
    return res.status(409).json({
      error: "Duplicate value",
      field,
      message: `${field} already exists.`
    });
  }

  if (error.name === "ValidationError") {
    const details = Object.fromEntries(
      Object.entries(error.errors).map(([field, item]) => [field, item.message])
    );
    return res.status(400).json({ error: "Validation Error", details });
  }

  if (error.name === "CastError" || (error instanceof SyntaxError && "body" in error)) {
    const details = error.name === "CastError" ? { [error.path]: error.message } : undefined;
    return res.status(400).json({ error: error.message, ...(details ? { details } : {}) });
  }

  if (error.status === 400) {
    return res.status(400).json({
      error: error.message,
      ...(error.details ? { details: error.details } : {})
    });
  }
  if (error.status === 404) return res.status(404).json({ error: error.message });

  console.error("Unhandled API error:", error);
  res.status(500).json({ error: "Internal server error." });
}

module.exports = { notFound, errorHandler };
