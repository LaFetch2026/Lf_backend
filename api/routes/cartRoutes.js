const express = require("express");
const router = express.Router();
const {
  addToCart,
  getCartItems,
  removeCartItem,
  cartSync,
  updateCartQuantity,
} = require("../controllers/cartController");
const { isAuthorized } = require("../middleware/authMiddleware");

router.post("/add-to-cart", isAuthorized, addToCart);
router.get("/cart-items/:userId", isAuthorized, getCartItems);
router.delete("/cart-item", isAuthorized, removeCartItem);
router.post("/cart/sync", isAuthorized, cartSync); // for guest login cart sync
router.put("/cart/update-quantity", isAuthorized, updateCartQuantity); // update cart item quantity

module.exports = router;
