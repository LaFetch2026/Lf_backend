const { default: rateLimit } = require("express-rate-limit");
const TIME_LIMIT = require("../utils/timeLimitConfig");

const apiLimiter = (windowMs, max) => {
  return rateLimit({
    windowMs: windowMs || TIME_LIMIT.ONE_MINUTE,
    max: max || 350,
    standardHeaders: true,
    legacyHeaders: false, // Disable X-RateLimit-* headers
    message: {
      success: false,
      message: "Too many requests, please try again later.",
    },
  });
};

module.exports = apiLimiter;
