const express = require("express");
const router = express.Router();
const { isAuthorized } = require("../middleware/authMiddleware");
const {
  getProductCollections,
  addProductCollection,
  updateProductCollection,
  deleteProductCollection,
  getCollectionWithProducts,
} = require("../controllers/productCollectionController");

// product collection
router.get("/product-collections", getProductCollections);
router.post("/product-collection", isAuthorized, addProductCollection);
router.put(
  "/product-collection/:collectionId",
  isAuthorized,
  updateProductCollection,
);

router.delete(
  "/product-collection/:collectionId",
  isAuthorized,
  deleteProductCollection,
);
router.get("/collection-with-products", getCollectionWithProducts);

module.exports = router;
