export class ApiError extends Error {
  constructor(status, code, message, details) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function fail(status, code, message, details) {
  throw new ApiError(status, code, message, details);
}

export function asyncRoute(handler) {
  return (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);
}

export function errorHandler(error, _req, res, _next) {
  if (res.headersSent) return;
  if (error instanceof ApiError) {
    const body = { error: { code: error.code, message: error.message } };
    if (error.details !== undefined) body.error.details = error.details;
    return res.status(error.status).json(body);
  }
  if (error?.name === "ValidationError") {
    const details = Object.fromEntries(Object.entries(error.errors || {}).map(([key, value]) => [key, value.message]));
    return res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "Request validation failed", details } });
  }
  if (error?.code === 11000) {
    return res.status(409).json({ error: { code: "DUPLICATE", message: "A record with that value already exists" } });
  }
  if (error?.name === "CastError") {
    return res.status(400).json({ error: { code: "INVALID_ID", message: "A supplied identifier is invalid" } });
  }
  if (error?.name === "MulterError") {
    const tooLarge = error.code === "LIMIT_FILE_SIZE";
    return res.status(tooLarge ? 413 : 400).json({
      error: { code: tooLarge ? "FILE_TOO_LARGE" : "INVALID_UPLOAD", message: tooLarge ? "PDF exceeds the 10 MB limit" : "Invalid file upload" }
    });
  }
  if (error?.type === "entity.too.large") {
    return res.status(413).json({ error: { code: "BODY_TOO_LARGE", message: "Request body exceeds the 1 MB limit" } });
  }
  if (error?.type === "entity.parse.failed") {
    return res.status(400).json({ error: { code: "INVALID_JSON", message: "Request body must contain valid JSON" } });
  }
  if (error?.status === 401 || error?.status === 403) {
    return res.status(error.status).json({ error: { code: error.code || (error.status === 401 ? "UNAUTHENTICATED" : "FORBIDDEN"), message: error.message } });
  }
  if (Number.isInteger(error?.status) && error.status >= 400 && error.status < 500) {
    return res.status(error.status).json({ error: { code: error.code || "REQUEST_ERROR", message: error.message || "Request could not be completed" } });
  }
  console.error(error);
  return res.status(500).json({ error: { code: "INTERNAL_ERROR", message: "An unexpected error occurred" } });
}
