const express = require("express");
const router = express.Router();
const {
  getAllHSNCodes,
  getHSNCategories,
  getHSNCodeById,
  createHSNCode,
  updateHSNCode,
  deleteHSNCode,
} = require("../controllers/hsnController");
const { isAuthorized } = require("../middleware/authMiddleware");

router.get("/hsn-codes",  isAuthorized, getAllHSNCodes);
router.get("/hsn-codes/categories",  isAuthorized, getHSNCategories);
router.get("/hsn-codes/:id", isAuthorized, getHSNCodeById);
router.post("/hsn-codes", isAuthorized, createHSNCode);
router.put("/hsn-codes/:id", isAuthorized, updateHSNCode);
router.delete("/hsn-codes/:id", isAuthorized, deleteHSNCode);

module.exports = router;
