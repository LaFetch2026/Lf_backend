const express = require("express");
const router = express.Router();

const { isAuthorized } = require("../middleware/authMiddleware");
const upload = require("../middleware/upload");

const {
  getVideoAd,
  addVideoAd,
  deleteVideoAd,
  updateVideoAd,
} = require("../controllers/videoAdController");

router.get("/video-ad", getVideoAd);

router.post(
  "/video-ad",
  isAuthorized,
  upload.fields([
    { name: "webVideo", maxCount: 1 },
    { name: "mobileVideo", maxCount: 1 },
  ]),
  addVideoAd
);

router.put(
  "/video-ad/:videoAdId",
  isAuthorized,
  upload.fields([
    { name: "webVideo", maxCount: 1 },
    { name: "mobileVideo", maxCount: 1 },
  ]),
  updateVideoAd
);

router.delete("/video-ad/:videoAdId", isAuthorized, deleteVideoAd);

module.exports = router;
