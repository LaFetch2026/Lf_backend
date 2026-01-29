const { rejectResponse, successResponse } = require("../utils/response");
const { statusCode } = require("../utils/statusCode");
const heroText = require("../models/heroTextModel");

const getHeroTextUser = async (query) => {
  try {
    const whereCondition = {};

    // Apply filter only if status is provided
    if (query.status !== undefined) {
      whereCondition.isActive = query.status === "true";
    }

    const result = await heroText.findOne({
      where: whereCondition,
      order: [["createdAt", "DESC"]],
    });
    return successResponse(statusCode.SUCCESS.OK, "Success!", result);
  } catch (err) {
    throw rejectResponse(
      statusCode.SERVER_ERROR.INTERNAL_SERVER_ERROR,
      err?.message,
    );
  }
};

const addHeroTextUser = async (payload) => {
  try {
    const existing = await heroText.findOne();

    if (existing) {
      return rejectResponse(
        statusCode.CLIENT_ERROR.CONFLICT,
        "Hero text already exists. Use update instead.",
      );
    }

    const data = {
      text: payload?.text,
      isActive: true,
    };

    await heroText.create(data);

    return successResponse(
      statusCode.SUCCESS.CREATED,
      "Hero Text created successfully!",
    );
  } catch (err) {
    throw rejectResponse(
      statusCode.SERVER_ERROR.INTERNAL_SERVER_ERROR,
      err?.message,
    );
  }
};

const deleteHeroTextUser = async (payload) => {
  try {
    const isHeroTextExist = await heroText.findOne();
    if (isHeroTextExist) {
      const isDeleted = await isHeroTextExist.destroy();
      if (isDeleted) {
        return successResponse(
          statusCode.SUCCESS.OK,
          "Hero Text deleted successfully!",
        );
      }
    } else {
      return rejectResponse(
        statusCode.CLIENT_ERROR.NOT_FOUND,
        "Hero Text not found!",
      );
    }
  } catch (err) {
    throw rejectResponse(
      statusCode.SERVER_ERROR.INTERNAL_SERVER_ERROR,
      err?.message,
    );
  }
};

const updateHeroTextUser = async (payload) => {
  try {
    const existing = await heroText.findOne();

    if (!existing) {
      return rejectResponse(
        statusCode.CLIENT_ERROR.NOT_FOUND,
        "Hero text not found. Create first.",
      );
    }

    await existing.update({
      text: payload?.text,
      isActive: payload?.isActive,
      updatedAt: new Date(),
    });

    return successResponse(
      statusCode.SUCCESS.OK,
      "Hero Text updated successfully!",
    );
  } catch (err) {
    throw rejectResponse(
      statusCode.SERVER_ERROR.INTERNAL_SERVER_ERROR,
      err?.message,
    );
  }
};

module.exports = {
  getHeroTextUser,
  addHeroTextUser,
  deleteHeroTextUser,
  updateHeroTextUser,
};
