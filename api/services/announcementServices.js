const announcement = require("../models/announcementsModel");
const { successResponse, rejectResponse } = require("../utils/response");
const { uploadToS3 } = require("../utils/s3Uploader");
const { statusCode } = require("../utils/statusCode");

const createAnnouncementUser = async (payload, file) => {
  try {
    if (!payload.text) {
      return rejectResponse(
        statusCode.CLIENT_ERROR.NOT_FOUND,
        "Text is required",
      );
    }

    let iconUrl = null;
    if (file) {
      iconUrl = await uploadToS3(
        file.buffer,
        file.originalname,
        file.mimetype,
        "announcement-assets",
      );
    }

    await announcement.create({
      text: payload.text,
      iconUrl,
    });
    return successResponse(
      statusCode.SUCCESS.CREATED,
      "Announcement created successfully",
    );
  } catch (error) {
    throw rejectResponse(
      statusCode.SERVER_ERROR.INTERNAL_SERVER_ERROR,
      err?.message,
    );
  }
};

const getAllAnnouncementsUser = async (query) => {
  try {
    const whereCondition = {};

    // Apply filter only if status is provided
    if (query.status !== undefined) {
      whereCondition.isActive = query.status === "true";
    }

    const result = await announcement.findAll({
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

const updateAnnouncementUser = async (id, payload, file) => {
  try {
    const existing = await announcement.findByPk(id);
    if (!existing) {
      return rejectResponse(
        statusCode.CLIENT_ERROR.BAD_REQUEST,
        "Announcement not found",
      );
    }

    let iconUrl = existing.iconUrl;
    if (file) {
      iconUrl = await uploadToS3(
        file.buffer,
        file.originalname,
        file.mimetype,
        "announcement-assets",
      );
    }

    await existing.update({
      text: payload.text ?? existing.text,
      iconUrl,
    });

    return successResponse(
      statusCode.SUCCESS.OK,
      "Announcement updated successfully",
    );
  } catch (error) {
    throw rejectResponse(
      statusCode.SERVER_ERROR.INTERNAL_SERVER_ERROR,
      err?.message,
    );
  }
};

const deleteAnnouncementUser = async (id) => {
  try {
    const existing = await announcement.findByPk(id);
    if (!existing) {
      return rejectResponse(
        statusCode.CLIENT_ERROR.BAD_REQUEST,
        "Announcement not found",
      );
    }

    await existing.destroy();

    return successResponse(
      statusCode.SUCCESS.OK,
      "Announcement deleted successfully",
    );
  } catch (error) {
    throw rejectResponse(
      statusCode.SERVER_ERROR.INTERNAL_SERVER_ERROR,
      err?.message,
    );
  }
};

module.exports = {
  createAnnouncementUser,
  getAllAnnouncementsUser,
  updateAnnouncementUser,
  deleteAnnouncementUser,
};
