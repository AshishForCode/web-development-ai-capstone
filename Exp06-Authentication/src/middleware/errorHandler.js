function notFound(req, res) {
  res.status(404).json({ error: "Route not found." });
}

function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);

  if (error.name === "ValidationError") {
    const fields = Object.fromEntries(
      Object.entries(error.errors).map(([field, detail]) => [field, detail.message])
    );
    return res.status(400).json({ error: "Validation failed.", fields });
  }
  if (error.name === "CastError") {
    return res.status(400).json({ error: "Invalid identifier." });
  }
  if (error.type === "entity.parse.failed") {
    return res.status(400).json({ error: "Request body must contain valid JSON." });
  }

  const status = Number.isInteger(error.status) ? error.status : 500;
  if (status >= 500) console.error("API error:", error);
  res.status(status).json({
    error: status >= 500 ? "An unexpected server error occurred." : error.message,
    ...(error.fields ? { fields: error.fields } : {})
  });
}

module.exports = { notFound, errorHandler };
