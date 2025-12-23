const express = require("express");
const {
  getNewsletterSubscribers,
  subscribeNewsletter,
} = require("../controllers/newsletterSubscriberController");
const router = express.Router();

router.get("/newsletter-subscribers", getNewsletterSubscribers);
router.post("/subscribe-newsletter", subscribeNewsletter);

module.exports = router;
