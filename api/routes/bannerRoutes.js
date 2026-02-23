const express = require("express");
const router = express.Router();
const {
  getBanners,
  getBannerById,
  addBanner,
  updateBanner,
  deleteBanner,
  updateStatus,
} = require("../controllers/bannerController");
const { isAuthorized } = require("../middleware/authMiddleware");
const upload = require("../middleware/upload");

router.get("/banners", getBanners);
router.get("/banner/:bannerId", getBannerById);
router.post(
  "/banner",
  isAuthorized,
  upload.fields([
    { name: "image", maxCount: 1 },
    { name: "mobileImage", maxCount: 1 },
  ]),
  addBanner,
);
router.put(
  "/banner/:bannerId",
  isAuthorized,
  upload.fields([
    { name: "image", maxCount: 1 },
    { name: "mobileImage", maxCount: 1 },
  ]),
  updateBanner,
);
router.delete("/banner/:bannerId", isAuthorized, deleteBanner);
router.patch("/banner/:bannerId/status", updateStatus);

module.exports = router;
