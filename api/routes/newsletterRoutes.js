const express = require("express");
const router = express.Router();
const {
  getNewsletters,
  addNewsletter,
  updateNewsletter,
  deleteNewsletter,
} = require("../controllers/newsletterController");
const { isAuthorized } = require("../middleware/authMiddleware");
const upload = require("../middleware/upload");

router.get("/newsletters", getNewsletters);
router.post(
  "/newsletter",
  isAuthorized,
  upload.fields([{ name: "image" }]),
  addNewsletter
);
router.put(
  "/newsletter/:newsletterId",
  isAuthorized,
  upload.fields([{ name: "image" }]),
  updateNewsletter
);
router.delete("/newsletter/:newsletterId", isAuthorized, deleteNewsletter);

module.exports = router;
