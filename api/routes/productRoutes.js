const express = require("express");
const router = express.Router();
const upload = require("../middleware/upload");
const { isAuthorized } = require("../middleware/authMiddleware");
const {
  getProducts,
  getProductById,
  updateProduct,
  syncProducts,
  getSizeCharts,
  addSizeChart,
  updateSizeChart,
  deleteSizeChart,
  getSizeChartById,
  updateProductStatus,
  deleteProduct,
  onboardProduct,
  updateProductVariant,
  deleteProductVariant,
  productSuggestion,
  getBrandProducts,
  viewProductVariants,
  filterProducts,
  fetchSizeChart,
  filterMetadata,
} = require("../controllers/productController");

router.get("/products", getProducts);
router.get("/product/:productId", getProductById);
router.put(
  "/product/:productId",
  isAuthorized,
  upload.fields([{ name: "image" }]),
  updateProduct,
);
router.patch("/product-status", isAuthorized, updateProductStatus);
router.delete("/product", isAuthorized, deleteProduct);
router.post("/product-onboard", isAuthorized, upload.any(), onboardProduct);
router.put(
  "/product-variant/:variantId",
  isAuthorized,
  upload.single("variantImage"),
  updateProductVariant,
);
router.delete(
  "/product-variant/:variantId",
  isAuthorized,
  deleteProductVariant,
);

// sync products
router.post("/sync-products", isAuthorized, syncProducts);

// size charts
router.get("/product-size-charts", getSizeCharts);
router.get("/fetch-size-chart", fetchSizeChart);
router.post(
  "/product-size-chart",
  isAuthorized,
  upload.fields([{ name: "sizeGuideImage" }]),
  addSizeChart,
);
router.put(
  "/product-size-chart/:sizeChartId",
  isAuthorized,
  upload.fields([{ name: "sizeGuideImage" }]),
  updateSizeChart,
);
router.delete(
  "/product-size-chart/:sizeChartId",
  isAuthorized,
  deleteSizeChart,
);
router.get("/product-size-chart/:sizeChartId", getSizeChartById);

router.post("/product-suggestion", productSuggestion);

router.get("/brand-products/:brandId", isAuthorized, getBrandProducts);
router.get("/view-variants/:productId", isAuthorized, viewProductVariants);

// filter-or-sort-products
router.post("/filter-products", filterProducts);
router.get("/filter-metadata", filterMetadata);

module.exports = router;
