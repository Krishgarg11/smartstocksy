export function notFound(req, res) {
  res.status(404).json({ success: false, message: `Route not found: ${req.method} ${req.originalUrl}` });
}

export function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);
  if (error.code === 11000) {
    const field = Object.keys(error.keyPattern || error.keyValue || {})[0];
    const message = field === 'SKU' ? 'A product with this SKU already exists' : field === 'name' ? 'A category with this name already exists' : 'A record with these values already exists';
    return res.status(409).json({ success: false, message });
  }
  if (error.name === 'ValidationError') {
    return res.status(400).json({ success: false, message: Object.values(error.errors).map((item) => item.message).join(', ') });
  }
  console.error(error);
  res.status(error.statusCode || 500).json({ success: false, message: 'Internal server error' });
}
