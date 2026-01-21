const {
  getCollectionBannersUser,
  addCollectionBannerUser,
  updateCollectionBannerUser,
  deleteCollectionBannerUser,
  collectionBannerStatusUser,
  updateCollectionBannerTileUser
} = require("../services/collectionBannerServices");

const getCollectionBanners = async (req, res) => {
  try {
    const query = req.query;
    const result = await getCollectionBannersUser(query);
    res.status(result.status).json(result);
  } catch (err) {
    res.status(err?.status).json(err);
  }
};

const addCollectionBanner = async (req, res) => {
  try {
    const payload = req.body;
    const reqFiles = req.files;
    const result = await addCollectionBannerUser(payload, reqFiles);
    res.status(result.status).json(result);
  } catch (err) {
    res.status(err?.status).json(err);
  }
};

const updateCollectionBanner = async (req, res) => {
  try {
    const params = req.params;
    const body = req.body;
    const reqFiles = req.files;
    const result = await updateCollectionBannerUser(body, reqFiles, params);
    res.status(result.status).json(result);
  } catch (err) {
    res.status(err?.status).json(err);
  }
};

const deleteCollectionBanner = async (req, res) => {
  try {
    const params = req.params;
    const result = await deleteCollectionBannerUser(params);
    res.status(result.status).json(result);
  } catch (err) {
    res.status(err?.status).json(err);
  }
};

const collectionBannerStatus = async (req, res) => {
  try {
    const payload = req.params;
    const result = await collectionBannerStatusUser(payload);
    res.status(result.status).json(result);
  } catch (err) {
    res.status(err?.status).json(err);
  }
};

const updateCollectionBannerTile = async (req, res) => {
  try {
    const payload = req.body;
    const result = await updateCollectionBannerTileUser(payload);
    res.status(result.status).json(result);
  } catch (err) {
    res.status(err?.status).json(err);
  }
};

module.exports = {
  getCollectionBanners,
  addCollectionBanner,
  updateCollectionBanner,
  deleteCollectionBanner,
  collectionBannerStatus,
  updateCollectionBannerTile,
};
