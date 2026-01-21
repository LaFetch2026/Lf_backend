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
  updateCollectionBannerTile,
} = require("../controllers/collectionBannerController");

router.get("/collection-banners", getCollectionBanners);

router.post(
  "/collection-banner",
  isAuthorized,
  upload.fields([
    { name: "image", maxCount: 1 },
    { name: "mobileImage", maxCount: 1 },
  ]),
  addCollectionBanner,
);

router.put(
  "/collection-banner/:bannerId",
  isAuthorized,
  upload.fields([
    { name: "image", maxCount: 1 },
    { name: "mobileImage", maxCount: 1 },
  ]),
  updateCollectionBanner,
);

router.delete(
  "/collection-banner/:bannerId",
  isAuthorized,
  deleteCollectionBanner,
);

router.patch(
  "/collection-banner-status/:bannerId",
  isAuthorized,
  collectionBannerStatus,
);

router.patch(
  "/collection-banner/tile",
  isAuthorized,
  updateCollectionBannerTile,
);

module.exports = router;
