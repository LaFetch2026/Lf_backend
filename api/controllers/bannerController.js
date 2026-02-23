const {
  getBannersUser,
  getBannerByIdUser,
  addBannerUser,
  updateBannerUser,
  deleteBannerUser,
  updateBannerStatusUser,
} = require("../services/bannerServices");

const getBanners = async (req, res) => {
  try {
    const query = req.query;
    const result = await getBannersUser(query);
    res.status(result.status).json(result);
  } catch (err) {
    res.status(err?.status).json(err);
  }
};

const getBannerById = async (req, res) => {
  try {
    const params = req.params;
    const result = await getBannerByIdUser(params);
    res.status(result.status).json(result);
  } catch (err) {
    res.status(err?.status).json(err);
  }
};

const addBanner = async (req, res) => {
  try {
    const payload = req.body;
    const reqFiles = req.files;
    const result = await addBannerUser(payload, reqFiles);
    res.status(result.status).json(result);
  } catch (err) {
    res.status(err?.status).json(err);
  }
};

const updateBanner = async (req, res) => {
  try {
    const params = req.params;
    const payload = req.body;
    const reqFiles = req.files;
    const result = await updateBannerUser(params, payload, reqFiles);
    res.status(result.status).json(result);
  } catch (err) {
    res.status(err?.status).json(err);
  }
};

const deleteBanner = async (req, res) => {
  try {
    const params = req.params;
    const result = await deleteBannerUser(params);
    res.status(result.status).json(result);
  } catch (err) {
    res.status(err?.status).json(err);
  }
};

const updateStatus = async (req, res) => {
  try {
    const params = req.params;
    const body = req.body;
    const result = await updateBannerStatusUser(params, body);
    res.status(result.status).json(result);
  } catch (err) {
    res.status(err?.status).json(err);
  }
};

module.exports = {
  getBanners,
  getBannerById,
  addBanner,
  updateBanner,
  deleteBanner,
  updateStatus
};
