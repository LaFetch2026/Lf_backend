const { rejectResponse, successResponse } = require("../utils/response");
const { statusCode } = require("../utils/statusCode");
const heroText = require("../models/heroTextModel");

const getHeroTextUser = async (query) => {
  try {
    if (!query?.superCatId) {
      return rejectResponse(
        statusCode.CLIENT_ERROR.BAD_REQUEST,
        "superCatId is required",
      );
    }

    const whereCondition = {
      superCatId: query.superCatId,
    };

    if (query.status !== undefined) {
      whereCondition.isActive = query.status === "true";
    }

    const result = await heroText.findOne({
      where: whereCondition,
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
    if (!payload?.superCatId) {
      return rejectResponse(
        statusCode.CLIENT_ERROR.BAD_REQUEST,
        "superCatId is required",
      );
    }

    const existing = await heroText.findOne({
      where: { superCatId: payload.superCatId },
    });

    if (existing) {
      return rejectResponse(
        statusCode.CLIENT_ERROR.CONFLICT,
        "Hero text already exists for this super category. Use update instead.",
      );
    }

    const data = {
      text: payload?.text,
      superCatId: payload?.superCatId,
      isActive: payload?.isActive || true,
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
    const existing = await heroText.findOne({
      where: { superCatId: payload.superCatId },
    });

    if (!existing) {
      return rejectResponse(
        statusCode.CLIENT_ERROR.NOT_FOUND,
        "Hero Text not found!",
      );
    }

    await existing.destroy();

    return successResponse(
      statusCode.SUCCESS.OK,
      "Hero Text deleted successfully!",
    );
  } catch (err) {
    throw rejectResponse(
      statusCode.SERVER_ERROR.INTERNAL_SERVER_ERROR,
      err?.message,
    );
  }
};

const updateHeroTextUser = async (payload) => {
  try {
    if (!payload?.superCatId) {
      return rejectResponse(
        statusCode.CLIENT_ERROR.BAD_REQUEST,
        "superCatId is required",
      );
    }

    const existing = await heroText.findOne({
      where: { superCatId: payload.superCatId },
    });

    if (!existing) {
      return rejectResponse(
        statusCode.CLIENT_ERROR.NOT_FOUND,
        "Hero text not found for this super category.",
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
