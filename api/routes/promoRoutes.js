const express = require("express");
const router = express.Router();
const { isAuthorized } = require("../middleware/authMiddleware");

const {
  createPromoController,
  getPromosController,
  getPromoByIdController,
  updatePromoController,
  deletePromoController,
  validatePromoController,
} = require("../controllers/promoController");

/* for admin */

router.post("/promo", isAuthorized, createPromoController);
router.get("/promos", isAuthorized, getPromosController);
router.get("/promo/:promoId", isAuthorized, getPromoByIdController);
router.put("/promo/:promoId", isAuthorized, updatePromoController);
router.delete("/promo/:promoId", isAuthorized, deletePromoController);

//cart promo validation
router.post("/promo/validate", isAuthorized, validatePromoController);

module.exports = router;