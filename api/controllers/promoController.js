const {
  createPromo,
  getPromos,
  getPromoById,
  updatePromo,
  deletePromo,
  validatePromo,
} = require("../services/promoServices");

/* CREATE PROMO */
const createPromoController = async (req, res) => {
  try {
    const body = req.body;
    const vendorId = req.user?.vendorId;

    const result = await createPromo(body, vendorId);
    res.status(result.status).json(result);
  } catch (err) {
    res.status(err?.status || 500).json(err);
  }
};

/* GET PROMOS (WITH FILTERS) */
const getPromosController = async (req, res) => {
  try {
    const query = req.query;
    const vendorId = req.user?.vendorId;

    const result = await getPromos(query, vendorId);
    res.status(result.status).json(result);
  } catch (err) {
    res.status(err?.status || 500).json(err);
  }
};

/* GET PROMO BY ID */
const getPromoByIdController = async (req, res) => {
  try {
    const params = req.params;
    const vendorId = req.user?.vendorId;

    const result = await getPromoById(params, vendorId);
    res.status(result.status).json(result);
  } catch (err) {
    res.status(err?.status || 500).json(err);
  }
};

/* UPDATE PROMO */
const updatePromoController = async (req, res) => {
  try {
    const params = req.params;
    const body = req.body;
    const vendorId = req.user?.vendorId;

    const result = await updatePromo(params, body, vendorId);
    res.status(result.status).json(result);
  } catch (err) {
    res.status(err?.status || 500).json(err);
  }
};

/* DELETE PROMO */
const deletePromoController = async (req, res) => {
  try {
    const params = req.params;
    const vendorId = req.user?.vendorId;

    const result = await deletePromo(params, vendorId);
    res.status(result.status).json(result);
  } catch (err) {
    res.status(err?.status || 500).json(err);
  }
};

/* VALIDATE PROMO */
const validatePromoController = async (req, res) => {
  try {
    const body = req.body;

    const result = await validatePromo(body);

    return res.status(result.status).json(result);
  } catch (err) {
    return res.status(err?.status || 500).json(err);
  }
};

module.exports = {
  createPromoController,
  getPromosController,
  getPromoByIdController,
  updatePromoController,
  deletePromoController,
  validatePromoController
};
