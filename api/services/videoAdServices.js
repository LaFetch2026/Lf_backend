const { rejectResponse, successResponse } = require("../utils/response");
const { statusCode } = require("../utils/statusCode");
const { uploadToS3 } = require("../utils/s3Uploader");
const videoAd = require("../models/videoAdModel");
const { Op } = require("sequelize");

const getVideoAdUser = async (query) => {
  try {
    const whereCondition = {};

    // Apply filter only if status is provided
    if (query.status !== undefined) {
      whereCondition.isActive = query.status === "true";
    }

    const result = await videoAd.findAll({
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

const addVideoAdUser = async (payload, reqFiles) => {
  try {
    const isActive = payload?.isActive === "true";

    if (isActive) {
      const activeVideoExists = await videoAd.findOne({
        where: { isActive: true },
      });

      if (activeVideoExists) {
        return rejectResponse(
          statusCode.CLIENT_ERROR.CONFLICT,
          "An active video ad already exists. Deactivate it before adding a new one.",
        );
      }
    }

    const data = {
      isActive: payload?.isActive || true,
    };
    if (Object.keys(reqFiles).length) {
      const video = reqFiles?.video[0];
      if (video) {
        const url = await uploadToS3(
          video.buffer,
          video.originalname,
          video.mimetype,
          "videoad-assets",
        );
        data.videoURL = url;
      }
    }
    const result = await videoAd.create(data);
    if (result) {
      return successResponse(
        statusCode.SUCCESS.CREATED,
        "Video Ad Added Successfully!",
      );
    }
  } catch (err) {
    throw rejectResponse(
      statusCode.SERVER_ERROR.INTERNAL_SERVER_ERROR,
      err?.message,
    );
  }
};

const deleteVideoAdUser = async (payload) => {
  try {
    const isVideoAdExist = await videoAd.findOne({
      where: {
        id: payload?.videoAdId,
      },
    });
    if (isVideoAdExist) {
      const isDeleted = await isVideoAdExist.destroy();
      if (isDeleted) {
        return successResponse(
          statusCode.SUCCESS.OK,
          "Video Ad deleted successfully!",
        );
      }
    } else {
      return rejectResponse(
        statusCode.CLIENT_ERROR.NOT_FOUND,
        "Video Ad not found!",
      );
    }
  } catch (err) {
    throw rejectResponse(
      statusCode.SERVER_ERROR.INTERNAL_SERVER_ERROR,
      err?.message,
    );
  }
};

const updateVideoAdUser = async (payload, reqFiles, params) => {
  try {
    const isVideoAdExist = await videoAd.findOne({
      where: { id: params?.videoAdId },
    });

    if (!isVideoAdExist) {
      return rejectResponse(
        statusCode.CLIENT_ERROR.NOT_FOUND,
        "Video Ad not found!",
      );
    }

    const isActive = payload?.isActive === "true";

    // Rule check (exclude current record)
    if (isActive) {
      const activeVideoExists = await videoAd.findOne({
        where: {
          isActive: true,
          id: { [Op.ne]: params.videoAdId },
        },
      });

      if (activeVideoExists) {
        return rejectResponse(
          statusCode.CLIENT_ERROR.CONFLICT,
          "Another active video ad already exists. Deactivate it first.",
        );
      }
    }

    const data = {
      isActive,
      updatedAt: new Date(),
    };

    if (reqFiles?.video?.length) {
      const video = reqFiles.video[0];
      const url = await uploadToS3(
        video.buffer,
        video.originalname,
        video.mimetype,
        "videoad-assets",
      );
      data.videoURL = url;
    }

    await isVideoAdExist.update(data);

    return successResponse(
      statusCode.SUCCESS.OK,
      "Video Ad updated successfully!",
    );
  } catch (err) {
    throw rejectResponse(
      statusCode.SERVER_ERROR.INTERNAL_SERVER_ERROR,
      err?.message,
    );
  }
};

module.exports = {
  getVideoAdUser,
  addVideoAdUser,
  deleteVideoAdUser,
  updateVideoAdUser,
};
