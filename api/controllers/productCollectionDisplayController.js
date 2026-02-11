const {
  getCollectionsByDisplayForUser,
  assignCollectionPositionUser,
  updateCollectionPositionUser,
  delinkCollectionPositionUser,
} = require("../services/productCollectionDisplayService");

const getCollectionsByDisplayFor = async (req, res) => {
  try {
    const query = req.query;
    const result = await getCollectionsByDisplayForUser(query);
    res.status(result.status).json(result);
  } catch (err) {
    res.status(err?.status).json(err);
  }
};

const assignCollectionPosition = async (req, res) => {
  try {
    const body = req.body;
    const result = await assignCollectionPositionUser(body);
    res.status(result.status).json(result);
  } catch (err) {
    res.status(err?.status).json(err);
  }
};

const updateCollectionPosition = async (req, res) => {
  try {
    const body = req.body;
    const result = await updateCollectionPositionUser(body);
    res.status(result.status).json(result);
  } catch (err) {
    res.status(err?.status).json(err);
  }
};

const delinkCollectionPosition = async (req, res) => {
  try {
    const body = req.body;
    const result = await delinkCollectionPositionUser(body);
    res.status(result.status).json(result);
  } catch (err) {
    res.status(err?.status).json(err);
  }
};

module.exports = {
  getCollectionsByDisplayFor,
  assignCollectionPosition,
  updateCollectionPosition,
  delinkCollectionPosition,
};
