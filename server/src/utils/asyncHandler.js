/**
 * Wraps an async Express handler so rejected promises reach the error middleware.
 * Avoids repeating try/catch in every controller.
 */
const asyncHandler = (handler) => (req, res, next) => {
  Promise.resolve(handler(req, res, next)).catch(next);
};

module.exports = asyncHandler;
