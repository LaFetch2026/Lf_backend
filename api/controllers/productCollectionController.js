const {
  getProductCollectionsUser,
  addProductCollectionUser,
  updateProductCollectionUser,
  deleteProductCollectionUser,
  getCollectionWithProductsUser,
} = require("../services/productCollectionService");

const getProductCollections = async (req, res) => {
  try {
    const query = req.query;
    const result = await getProductCollectionsUser(query);
    res.status(result.status).json(result);
  } catch (err) {
    res.status(err?.status).json(err);
  }
};

const addProductCollection = async (req, res) => {
  try {
    const body = req.body;
    const vendorID = req.user?.vendorID;
    const result = await addProductCollectionUser(body, vendorID);
    res.status(result.status).json(result);
  } catch (err) {
    res.status(err?.status).json(err);
  }
};

const updateProductCollection = async (req, res) => {
  try {
    const params = req.params;
    const body = req.body;
    const result = await updateProductCollectionUser(params, body);
    res.status(result.status).json(result);
  } catch (err) {
    res.status(err?.status).json(err);
  }
};

const deleteProductCollection = async (req, res) => {
  try {
    const params = req.params;
    const result = await deleteProductCollectionUser(params);
    res.status(result.status).json(result);
  } catch (err) {
    res.status(err?.status).json(err);
  }
};

const getCollectionWithProducts = async (req, res) => {
  try {
    const query = req.query;
    const result = await getCollectionWithProductsUser(query);
    res.status(result.status).json(result);
  } catch (err) {
    res.status(err?.status).json(err);
  }
};

module.exports = {
  getProductCollections,
  addProductCollection,
  updateProductCollection,
  deleteProductCollection,
  getCollectionWithProducts,
};
