const {
  getHeroTextUser,
  addHeroTextUser,
  deleteHeroTextUser,
  updateHeroTextUser,
} = require("../services/heroTextServices");

const getHeroText = async (req, res) => {
  try {
    const query = req.query;
    const result = await getHeroTextUser(query);
    res.status(result.status).json(result);
  } catch (err) {
    res.status(err?.status).json(err);
  }
};

const addHeroText = async (req, res) => {
  try {
    const payload = req.body;
    const result = await addHeroTextUser(payload);
    res.status(result.status).json(result);
  } catch (err) {
    res.status(err?.status).json(err);
  }
};

const deleteHeroText = async (req, res) => {
  try {
    const payload = req.params;
    const result = await deleteHeroTextUser(payload);
    res.status(result.status).json(result);
  } catch (err) {
    res.status(err?.status).json(err);
  }
};

const updateHeroText = async (req, res) => {
  try {
    const payload = req.body;
    const params = req.params;
    const result = await updateHeroTextUser(payload, params);
    res.status(result.status).json(result);
  } catch (err) {
    res.status(err?.status).json(err);
  }
};

module.exports = {
  getHeroText,
  addHeroText,
  deleteHeroText,
  updateHeroText,
};
