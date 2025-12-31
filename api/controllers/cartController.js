const {
  addToCartUser,
  getCartItemsUser,
  removeCartItemUser,
  cartSyncUser,
  updateCartQuantityUser
} = require("../services/cartServices");

const addToCart = async (req, res) => {
  try {
    const body = req.body;
    const result = await addToCartUser(body);
    res.status(result.status).json(result);
  } catch (err) {
    res.status(err?.status).json(err);
  }
};

const getCartItems = async (req, res) => {
  try {
    const params = req.params;
    const result = await getCartItemsUser(params);
    res.status(result.status).json(result);
  } catch (err) {
    res.status(err?.status).json(err);
  }
};

const removeCartItem = async (req, res) => {
  try {
    const body = req.body;
    const result = await removeCartItemUser(body);
    res.status(result.status).json(result);
  } catch (err) {
    res.status(err?.status).json(err);
  }
};

const cartSync = async (req, res) => {
  try {
    const body = req.body;
    const result = await cartSyncUser(body);
    res.status(result.status).json(result);
  } catch (err) {
    res.status(err?.status).json(err);
  }
};

const updateCartQuantity = async (req, res) => {
  try {
    const body = req.body;
    const result = await updateCartQuantityUser(body);
    res.status(result.status).json(result);
  } catch (err) {
    res.status(err?.status || 500).json(err);
  }
};


module.exports = {
  addToCart,
  getCartItems,
  removeCartItem,
  cartSync,
  updateCartQuantity,
};
