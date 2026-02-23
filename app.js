require("dotenv").config({ path: "./.env" });
const PORT = process.env.SERVER_PORT || 8080;
const express = require("express");
const app = express();
const bodyParser = require("body-parser");
const cors = require("cors");
const routes = require("./api/routes/index");
const { testConnection } = require("./api/db/dbConfig");
const { allowedOrigins } = require("./api/utils/dataUtils");
const apiLimiter = require("./api/middleware/rateLimit");
const TIME_LIMIT = require("./api/utils/timeLimitConfig");
testConnection();

app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// CORS config
const corsOptions = {
  origin: function (origin, callback) {
    // Allow requests with no origin (like mobile apps, Postman)
    if (!origin) return callback(null, true);

    if (allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error("Not allowed by CORS"));
    }
  },
  credentials: false, // if you need cookies/auth headers
};

app.use(cors(corsOptions));
app.use("/api", apiLimiter(TIME_LIMIT.ONE_MINUTE, 350), routes);
console.log("CI DEPLOY:", new Date().toISOString());

app.listen(PORT, () => {
  console.log(`App listening on port: ${PORT}`);
});

module.exports = app;
