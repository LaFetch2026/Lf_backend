const { default: rateLimit } = require("express-rate-limit");

const apiLimiter = (windowMs, max) => {
  return rateLimit({
    windowMs: windowMs || 15 * 60 * 1000,
    max: max || 100,
    standardHeaders: true,
    legacyHeaders: false, // Disable X-RateLimit-* headers
    message: {
      success: false,
      message: "Too many requests, please try again later.",
    },
  });
};

module.exports = apiLimiter;
