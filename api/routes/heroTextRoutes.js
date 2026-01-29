const express = require("express");
const router = express.Router();
const {
  getHeroText,
  addHeroText,
  updateHeroText,
  deleteHeroText,
} = require("../controllers/heroTextController");
const { isAuthorized } = require("../middleware/authMiddleware");

router.get("/hero-text", getHeroText);
router.post("/hero-text", isAuthorized, addHeroText);
router.put("/hero-text", isAuthorized, updateHeroText);
router.delete("/hero-text/:superCatId", isAuthorized, deleteHeroText);
module.exports = router;
