const { rejectResponse, successResponse } = require("../utils/response");
const { statusCode } = require("../utils/statusCode");
const { uploadToS3 } = require("../utils/s3Uploader");
const newsletter = require("../models/newsLetterModel");

const getNewslettersUser = async (query) => {
  try {
    const whereCondition = {};

    // Apply filter only if status is provided
    if (query.status !== undefined) {
      whereCondition.isActive = query.status === "true";
    }

    const result = await newsletter.findAll({
      where: whereCondition,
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

const addNewsletterUser = async (payload, reqFiles) => {
  try {
    const data = {
      title: payload?.title,
      content: payload?.content,
    };
    if (Object.keys(reqFiles).length) {
      const image = reqFiles?.image[0];
      if (image) {
        const url = await uploadToS3(
          image.buffer,
          image.originalname,
          image.mimetype,
          "newsletter-assets"
        );
        data.image_url = url;
      }
    }
    const result = await newsletter.create(data);
    if (result) {
      return successResponse(
        statusCode.SUCCESS.CREATED,
        "Newsletter Added Successfully!"
      );
    }
  } catch (err) {
    throw rejectResponse(
      statusCode.SERVER_ERROR.INTERNAL_SERVER_ERROR,
      err?.message
    );
  }
};

const deleteNewsletterUser = async (payload) => {
  try {
    const isNewsletterExist = await newsletter.findOne({
      where: {
        id: payload?.newsletterId,
      },
    });
    if (isNewsletterExist) {
      const isDeleted = await isNewsletterExist.destroy();
      if (isDeleted) {
        return successResponse(
          statusCode.SUCCESS.OK,
          "Newsletter deleted successfully!"
        );
      }
    } else {
      return rejectResponse(
        statusCode.CLIENT_ERROR.NOT_FOUND,
        "Newsletter not found!"
      );
    }
  } catch (err) {
    throw rejectResponse(
      statusCode.SERVER_ERROR.INTERNAL_SERVER_ERROR,
      err?.message
    );
  }
};

const updateNewsletterUser = async (payload, reqFiles, params) => {
  try {
    const isNewsletterExist = await newsletter.findOne({
      where: {
        id: params?.newsletterId,
      },
    });
    if (isNewsletterExist) {
      const data = {
        title: payload?.title,
        content: payload?.content,
        updatedAt: new Date(),
      };
      if (Object.keys(reqFiles).length) {
        const image = reqFiles?.image[0];
        if (image) {
          const url = await uploadToS3(
            image.buffer,
            image.originalname,
            image.mimetype,
            "newsletter-assets"
          );
          data.image_url = url;
        }
      }
      const updateNewsletter = await isNewsletterExist.update(data);
      if (updateNewsletter) {
        return successResponse(
          statusCode.SUCCESS.OK,
          "Newsletter updated successfully!"
        );
      }
    } else {
      return rejectResponse(
        statusCode.CLIENT_ERROR.NOT_FOUND,
        "Newsletter not found!"
      );
    }
  } catch (err) {
    throw rejectResponse(
      statusCode.SERVER_ERROR.INTERNAL_SERVER_ERROR,
      err?.message
    );
  }
};

module.exports = {
  getNewslettersUser,
  addNewsletterUser,
  deleteNewsletterUser,
  updateNewsletterUser,
};
