const express = require("express");
const router = express.Router();
const { isAuthorized } = require("../middleware/authMiddleware");

const {
  getCollectionsByDisplayFor,
  assignCollectionPosition,
  updateCollectionPosition,
  delinkCollectionPosition,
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

router.delete("/collection-delink", isAuthorized, delinkCollectionPosition);

module.exports = router;
