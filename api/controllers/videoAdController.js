const {
  getVideoAdUser,
  addVideoAdUser,
  deleteVideoAdUser,
  updateVideoAdUser,
} = require("../services/videoAdServices");

const getVideoAd = async (req, res) => {
  try {
    const query = req.query;
    const result = await getVideoAdUser(query);
    res.status(result.status).json(result);
  } catch (err) {
    res.status(err?.status).json(err);
  }
};

const addVideoAd = async (req, res) => {
  try {
    const payload = req.body;
    const reqFiles = req.files;
    const result = await addVideoAdUser(payload, reqFiles);
    res.status(result.status).json(result);
  } catch (err) {
    res.status(err?.status).json(err);
  }
};

const deleteVideoAd = async (req, res) => {
  try {
    const payload = req.params;
    const result = await deleteVideoAdUser(payload);
    res.status(result.status).json(result);
  } catch (err) {
    res.status(err?.status).json(err);
  }
};

const updateVideoAd = async (req, res) => {
  try {
    const payload = req.body;
    const reqFiles = req.files;
    const params = req.params;
    const result = await updateVideoAdUser(payload, reqFiles, params);
    res.status(result.status).json(result);
  } catch (err) {
    res.status(err?.status).json(err);
  }
};

module.exports = {
  getVideoAd,
  addVideoAd,
  deleteVideoAd,
  updateVideoAd,
};
