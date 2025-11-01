export default function errorHandler(err, req, res, next) {
    console.error(err); 
    const status = err.statusCode || 500;
    const payload = {
      message: err.message || 'Internal Server Error',
    };
    if (process.env.NODE_ENV !== 'production') payload.stack = err.stack;
    res.status(status).json(payload);
  }
  