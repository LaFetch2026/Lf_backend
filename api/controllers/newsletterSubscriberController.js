const {
  getNewsletterSubscribersUser,
  subscribeNewsletterUser,
} = require("../services/newsletterSubscriberServices");

const getNewsletterSubscribers = async (req, res) => {
  try {
    const result = await getNewsletterSubscribersUser();
    res.status(result.status).json(result);
  } catch (err) {
    res.status(err?.status).json(err);
  }
};

const subscribeNewsletter = async (req, res) => {
  try {
    const payload = req.body;
    const result = await subscribeNewsletterUser(payload);
    res.status(result.status).json(result);
  } catch (err) {
    res.status(err?.status).json(err);
  }
};

module.exports = {
  getNewsletterSubscribers,
  subscribeNewsletter,
};
