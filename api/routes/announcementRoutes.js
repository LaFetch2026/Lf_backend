const express = require("express");
const upload = require("../middleware/upload");
const { isAuthorized } = require("../middleware/authMiddleware");
const {
  createAnnouncement,
  getAllAnnouncements,
  updateAnnouncement,
  deleteAnnouncement,
} = require("../controllers/announcementController");
const router = express.Router();

router.post(
  "/announcement",
  isAuthorized,
  upload.single("icon"),
  createAnnouncement
);
router.get("/announcements", getAllAnnouncements);

router.put(
  "/announcement/:id",
  isAuthorized,
  upload.single("icon"),
  updateAnnouncement
);
router.delete("/announcement/:id", isAuthorized, deleteAnnouncement);

module.exports = router;
