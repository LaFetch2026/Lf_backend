const express = require("express");
const router = express.Router();
const {
  getAllHSNCodes,
  getHSNCodeById,
  createHSNCode,
  updateHSNCode,
  deleteHSNCode,
  importHSNCodes,
} = require("../controllers/hsnController");
const { isAuthorized } = require("../middleware/authMiddleware");
const upload = require("../middleware/upload");

router.get("/hsn-codes", isAuthorized, getAllHSNCodes);
router.get("/hsn-code/:id", isAuthorized, getHSNCodeById);
router.post("/hsn-codes", isAuthorized, createHSNCode);
router.put("/hsn-codes/:id", isAuthorized, updateHSNCode);
router.delete("/hsn-codes/:id", isAuthorized, deleteHSNCode);
router.post(
  "/import-hsn-codes",
  isAuthorized,
  upload.single("file"),
  importHSNCodes
);

module.exports = router;
