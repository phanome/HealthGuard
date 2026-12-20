export default function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);

  if (
    err.name === "JsonWebTokenError" ||
    err.name === "TokenExpiredError" ||
    err.name === "NotBeforeError"
  ) {
    return res.status(401).json({ message: "Invalid or expired token" });
  }

  if (err.keyPattern?.email) {
    return res.status(400).json({ message: "Email already registered" });
  }

  const status = err.response?.status ?? err.status;
  const isClientError = status >= 400 && status < 500;

  if (err.name === "MulterError" || err.name === "ValidationError" || isClientError) {
    return res.status(400).json({ error: "Invalid input or file" });
  }

  console.error("Request failed", req.method, req.path, err.name);
  res.status(500).json({ message: "Server error" });
}
