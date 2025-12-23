const express = require("express");
const router = express.Router();
const { isAuthorized } = require("../middleware/authMiddleware");
const upload = require("../middleware/upload");
const {
  getCollectionBanners,
  addCollectionBanner,
  updateCollectionBanner,
  deleteCollectionBanner,
  collectionBannerStatus,
} = require("../controllers/collectionBannerController");

router.get("/collection-banners", getCollectionBanners);

router.post(
  "/collection-banner",
  isAuthorized,
  upload.fields([{ name: "image" }]),
  addCollectionBanner
);
router.put(
  "/collection-banner/:bannerId",
  isAuthorized,
  upload.fields([{ name: "image" }]),
  updateCollectionBanner
);

router.delete(
  "/collection-banner/:bannerId",
  isAuthorized,
  deleteCollectionBanner
);

router.patch(
  "/collection-banner-status/:bannerId",
  isAuthorized,
  collectionBannerStatus
);

module.exports = router;
