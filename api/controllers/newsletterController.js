const {
  getNewslettersUser,
  addNewsletterUser,
  deleteNewsletterUser,
  updateNewsletterUser,
} = require("../services/newsletterServices");

const getNewsletters = async (req, res) => {
  try {
    const query = req.query;
    const result = await getNewslettersUser(query);
    res.status(result.status).json(result);
  } catch (err) {
    res.status(err?.status).json(err);
  }
};

const addNewsletter = async (req, res) => {
  try {
    const payload = req.body;
    const reqFiles = req.files;
    const result = await addNewsletterUser(payload, reqFiles);
    res.status(result.status).json(result);
  } catch (err) {
    res.status(err?.status).json(err);
  }
};

const deleteNewsletter = async (req, res) => {
  try {
    const payload = req.params;
    const result = await deleteNewsletterUser(payload);
    res.status(result.status).json(result);
  } catch (err) {
    res.status(err?.status).json(err);
  }
};

const updateNewsletter = async (req, res) => {
  try {
    const payload = req.body;
    const reqFiles = req.files;
    const params = req.params;
    const result = await updateNewsletterUser(payload, reqFiles, params);
    res.status(result.status).json(result);
  } catch (err) {
    res.status(err?.status).json(err);
  }
};

module.exports = {
  getNewsletters,
  addNewsletter,
  deleteNewsletter,
  updateNewsletter,
};
