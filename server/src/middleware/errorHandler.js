export function errorHandler(error, _req, res, _next) {
  const status = error.status || 500;
  const message = status === 500 ? 'Unexpected server error' : error.message;

  if (status === 500) {
    console.error(error);
  }

  res.status(status).json({
    message,
    details: error.details || undefined
  });
}

export function httpError(status, message, details) {
  const error = new Error(message);
  error.status = status;
  error.details = details;
  return error;
}
