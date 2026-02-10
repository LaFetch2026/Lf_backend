const express = require("express");
const router = express.Router();
const { isAuthorized } = require("../middleware/authMiddleware");

const {
  getCollectionsByDisplayFor,
  assignCollectionPosition,
  updateCollectionPosition,
} = require("../controllers/productCollectionDisplayController");

// collection display position
router.get(
  "/product-collection-display",
  isAuthorized,
  getCollectionsByDisplayFor,
);

router.post(
  "/product-collection-display",
  isAuthorized,
  assignCollectionPosition,
);

router.put(
  "/product-collection-display",
  isAuthorized,
  updateCollectionPosition,
);

module.exports = router;
