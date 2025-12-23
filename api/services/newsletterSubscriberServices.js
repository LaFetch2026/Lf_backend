const { rejectResponse, successResponse } = require("../utils/response");
const { statusCode } = require("../utils/statusCode");
const newsletterSubscribers = require("../models/newsletterSubscribersModel");

const getNewsletterSubscribersUser = async () => {
  try {
    const result = await newsletterSubscribers.findAll({
      order: [["createdAt", "DESC"]],
    });
    return successResponse(statusCode.SUCCESS.OK, "Success!", result);
  } catch (err) {
    throw rejectResponse(
      statusCode.SERVER_ERROR.INTERNAL_SERVER_ERROR,
      err?.message
    );
  }
};

const subscribeNewsletterUser = async (payload) => {
  try {
    const { email } = payload;
    const existingSubscriber = await newsletterSubscribers.findOne({
      where: { email },
    });
    if (existingSubscriber) {
      return rejectResponse(
        statusCode.CLIENT_ERROR.CONFLICT,
        "This email is already subscribed to the newsletter."
      );
    } else {
      const result = await newsletterSubscribers.create({ email });
      if (result) {
        return successResponse(
          statusCode.SUCCESS.CREATED,
          "Newsletter Subscriber Added Successfully!"
        );
      }
    }
  } catch (err) {
    throw rejectResponse(
      statusCode.SERVER_ERROR.INTERNAL_SERVER_ERROR,
      err?.message
    );
  }
};

module.exports = {
  getNewsletterSubscribersUser,
  subscribeNewsletterUser,
};
