const {
  getAllHSNCodesUser,
  getHSNCodeByIdUser,
  createHSNCodeUser,
  updateHSNCodeUser,
  deleteHSNCodeUser,
  importHSNCodesUser,
} = require("../services/hsnService");

const getAllHSNCodes = async (req, res, next) => {
  try {
    const result = await getAllHSNCodesUser(req.query);
    res.status(result.status).json(result);
  } catch (err) {
    res.status(err?.status).json(err);
  }
};

const getHSNCodeById = async (req, res, next) => {
  try {
    const result = await getHSNCodeByIdUser(req.params);
    res.status(result.status).json(result);
  } catch (err) {
    res.status(err?.status).json(err);
  }
};

const createHSNCode = async (req, res, next) => {
  try {
    const result = await createHSNCodeUser(req.body);
    res.status(result.status).json(result);
  } catch (err) {
    res.status(err?.status).json(err);
  }
};

const updateHSNCode = async (req, res, next) => {
  try {
    const result = await updateHSNCodeUser(req.params, req.body);
    res.status(result.status).json(result);
  } catch (err) {
    res.status(err?.status).json(err);
  }
};

const deleteHSNCode = async (req, res, next) => {
  try {
    const result = await deleteHSNCodeUser(req.params);
    res.status(result.status).json(result);
  } catch (err) {
    res.status(err?.status).json(err);
  }
};

const importHSNCodes = async (req, res, next) => {
  try {
    const result = await importHSNCodesUser({
      file: req.file,
    });
    res.status(result.status).json(result);
  } catch (err) {
    res.status(err?.status).json(err);
  }
};

module.exports = {
  getAllHSNCodes,
  getHSNCodeById,
  createHSNCode,
  updateHSNCode,
  deleteHSNCode,
  importHSNCodes,
};
