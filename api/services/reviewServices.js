const { statusCode } = require("../utils/statusCode");
const { successResponse, rejectResponse } = require("../utils/response");
const reviews = require("../models/reviewsModel");
const users = require("../models/userModel");
const productVariants = require("../models/productVariantModel");

const addReviewUser = async (payload) => {
  try {
    if (!payload?.productId) {
      return rejectResponse(
        statusCode.CLIENT_ERROR.BAD_REQUEST,
        "productId is required"
      );
    }

    const isReviewExist = await reviews.findOne({
      where: {
        userId: payload.userId,
        productId: payload.productId,
      },
    });

    if (isReviewExist) {
      return rejectResponse(
        statusCode.CLIENT_ERROR.CONFLICT,
        "You have already reviewed this product"
      );
    }

    /*Create review */
    const data = {
      userId: payload.userId,
      productId: payload.productId,
      variantId: payload.variantId || null,
      orderItemId: payload.orderItemId || null,
      rating: payload.rating,
      comment: payload.comment,
    };

    const result = await reviews.create(data);

    return successResponse(
      statusCode.SUCCESS.CREATED,
      "Review added successfully",
      result
    );
  } catch (err) {
    throw rejectResponse(
      statusCode.SERVER_ERROR.INTERNAL_SERVER_ERROR,
      err?.message
    );
  }
};

const getReviewsUser = async (query) => {
  try {
    /* productId is mandatory */
    if (!query?.productId) {
      return rejectResponse(
        statusCode.CLIENT_ERROR.BAD_REQUEST,
        "productId is required"
      );
    }

    const reviewsList = await reviews.findAll({
      where: { productId: query.productId },
      include: [
        {
          model: users,
          attributes: ["id","fullName"],
        },
      ],
      order: [["createdAt", "DESC"]],
    });

    return successResponse(
      statusCode.SUCCESS.OK,
      "Reviews fetched successfully",
      reviewsList
    );
  } catch (err) {
    throw rejectResponse(
      statusCode.SERVER_ERROR.INTERNAL_SERVER_ERROR,
      err?.message
    );
  }
};

module.exports = {
  addReviewUser,
  getReviewsUser,
};
