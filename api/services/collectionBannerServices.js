const blogCategoriesModel = require("../models/blogCategoryModel");
const blogs = require("../models/blogModel");
const { sequelize } = require("../db/dbConfig");
const { Op } = require("sequelize");
const { rejectResponse, successResponse } = require("../utils/response");
const { statusCode } = require("../utils/statusCode");
const { uploadToS3 } = require("../utils/s3Uploader");
const collectionBanner = require("../models/collectionBannerModel");

const getCollectionBannersUser = async (query) => {
  try {
    const whereCondition = {};

    // Apply filter only if status is provided
    if (query.status !== undefined) {
      whereCondition.isActive = query.status === "true";
    }

    const result = await collectionBanner.findAll({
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

const addCollectionBannerUser = async (payload, reqFiles) => {
  const transaction = await sequelize.transaction();
  try {
    const { collectionId, redirectUrl, isActive, position, displayFor } =
      payload;

    let displayForArray = []; // default

    if (payload.displayFor) {
      try {
        // Try parsing JSON string
        displayForArray = JSON.parse(payload.displayFor);

        // Ensure it's actually an array
        if (!Array.isArray(displayForArray)) {
          displayForArray = [String(payload.displayFor)];
        }
      } catch {
        // If parsing fails, treat it as a single string
        displayForArray = [String(payload.displayFor)];
      }
    }

    // ---- Validations ----
    if (!collectionId) {
      return rejectResponse(
        statusCode.CLIENT_ERROR.BAD_REQUEST,
        "collectionId is required"
      );
    }

    if (position === undefined || position === null) {
      return rejectResponse(
        statusCode.CLIENT_ERROR.BAD_REQUEST,
        "position is required"
      );
    }

    if (!reqFiles?.image) {
      return rejectResponse(
        statusCode.CLIENT_ERROR.BAD_REQUEST,
        "Banner image is required"
      );
    }

    // ---- Max 3 banners per collection ----
    const bannerCount = await collectionBanner.count({
      where: { collectionId },
      transaction,
    });

    if (bannerCount >= 3) {
      return rejectResponse(
        statusCode.CLIENT_ERROR.BAD_REQUEST,
        "Maximum of 3 banners allowed per collection"
      );
    }

    const reqFile = reqFiles.image;

    const imageUrl = await uploadToS3(
      reqFile.buffer,
      reqFile.originalname,
      reqFile.mimetype,
      "collection-banners"
    );

    const uploadedFiles = {};

    for (const [fieldName, files] of Object.entries(reqFiles)) {
      const file = files[0];
      const url = await uploadToS3(
        file.buffer,
        file.originalname,
        file.mimetype,
        "collection-banners"
      );
      uploadedFiles[fieldName] = url;
    }

    // ---- prevent duplicate position ----
    const positionExists = await collectionBanner.findOne({
      where: { collectionId, position },
      transaction,
    });

    if (positionExists) {
      throw new Error(`Banner position ${position} already exists`);
    }

    // ---- Create banner ----
    const banner = await collectionBanner.create(
      {
        collectionId,
        imageUrl: uploadedFiles?.image,
        redirectUrl: redirectUrl || null,
        isActive: isActive ?? true,
        position,
        displayFor: displayForArray,
      },
      { transaction }
    );

    await transaction.commit();

    return successResponse(statusCode.SUCCESS.OK, "Success!", {
      status: statusCode.SUCCESS.CREATED,
      message: "Collection banner added successfully",
      data: banner,
    });
  } catch (err) {
    await transaction.rollback();
    throw rejectResponse(
      statusCode.SERVER_ERROR.INTERNAL_SERVER_ERROR,
      err.message
    );
  }
};

const updateCollectionBannerUser = async (body, reqFiles, params) => {
  const transaction = await sequelize.transaction();
  try {
    const { bannerId } = params;
    const { redirectUrl, isActive, position, displayFor } = body;

    // ---- Validations ----
    if (!bannerId) {
      throw rejectResponse(
        statusCode.CLIENT_ERROR.BAD_REQUEST,
        "bannerId is required"
      );
    }

    // ---- Fetch existing banner ----
    const banner = await collectionBanner.findByPk(bannerId, {
      transaction,
    });

    if (!banner) {
      throw rejectResponse(
        statusCode.CLIENT_ERROR.NOT_FOUND,
        "Collection banner not found"
      );
    }

    let displayForArray = banner.displayFor; // default to existing
    if (displayFor !== undefined) {
      try {
        // If sent as JSON string
        displayForArray = JSON.parse(displayFor);

        // Ensure it's actually an array
        if (!Array.isArray(displayForArray)) {
          displayForArray = [String(displayFor)];
        }
      } catch {
        // If JSON.parse fails, treat as single string
        displayForArray = [String(displayFor)];
      }
    }

    // ---- Position conflict check (if changed) ----
    if (position !== undefined && position !== banner.position) {
      const positionExists = await collectionBanner.findOne({
        where: {
          collectionId: banner.collectionId,
          position,
          id: { [Op.ne]: banner.id },
        },
        transaction,
      });

      if (positionExists) {
        throw rejectResponse(
          statusCode.CLIENT_ERROR.BAD_REQUEST,
          `Banner position ${position} already exists`
        );
      }
    }

    let imageUrl = banner.imageUrl;

    // ---- Optional image update ----
    const uploadedFiles = {};
    if (reqFiles?.image) {
      for (const [fieldName, files] of Object.entries(reqFiles)) {
        const file = files[0];
        const url = await uploadToS3(
          file.buffer,
          file.originalname,
          file.mimetype,
          "collection-banners"
        );
        uploadedFiles[fieldName] = url;
      }
    }

    // ---- Update banner ----
    await banner.update(
      {
        redirectUrl:
          redirectUrl !== undefined ? redirectUrl : banner.redirectUrl,
        isActive: isActive !== undefined ? isActive : banner.isActive,
        position: position !== undefined ? position : banner.position,
        imageUrl: uploadedFiles?.image,
        displayFor: displayForArray,
      },
      { transaction }
    );

    await transaction.commit();

    return {
      status: statusCode.SUCCESS.OK,
      message: "Collection banner updated successfully",
      data: banner,
    };
  } catch (err) {
    await transaction.rollback();
    throw rejectResponse(
      err.statusCode || statusCode.SERVER_ERROR.INTERNAL_SERVER_ERROR,
      err.message
    );
  }
};

const deleteCollectionBannerUser = async (params) => {
  try {
    const { bannerId } = params;

    // ---- Validations ----
    if (!bannerId) {
      return rejectResponse(
        statusCode.CLIENT_ERROR.BAD_REQUEST,
        "bannerId is required"
      );
    }
    // ---- Delete banner ----
    const deletedCount = await collectionBanner.destroy({
      where: { id: bannerId },
    });
    if (deletedCount === 0) {
      return rejectResponse(
        statusCode.CLIENT_ERROR.NOT_FOUND,
        "Collection banner not found"
      );
    }
    return successResponse(
      statusCode.SUCCESS.OK,
      "Collection banner deleted successfully"
    );
  } catch (err) {
    throw rejectResponse(
      statusCode.SERVER_ERROR.INTERNAL_SERVER_ERROR,
      err?.message
    );
  }
};

const collectionBannerStatusUser = async (payload) => {
  try {
    const { bannerId } = payload;

    // ---- Validations ----
    if (!bannerId) {
      return rejectResponse(
        statusCode.CLIENT_ERROR.BAD_REQUEST,
        "bannerId is required"
      );
    }
    // ---- Fetch existing banner ----
    const banner = await collectionBanner.findByPk(bannerId);
    if (!banner) {
      return rejectResponse(
        statusCode.CLIENT_ERROR.NOT_FOUND,
        "Collection banner not found"
      );
    }
    // ---- Toggle status ----
    banner.isActive = !banner.isActive;
    await banner.save();
    return successResponse(
      statusCode.SUCCESS.OK,
      "Collection banner status updated successfully",
      banner
    );
  } catch (err) {
    throw rejectResponse(
      statusCode.SERVER_ERROR.INTERNAL_SERVER_ERROR,
      err?.message
    );
  }
};

module.exports = {
  getCollectionBannersUser,
  addCollectionBannerUser,
  updateCollectionBannerUser,
  deleteCollectionBannerUser,
  collectionBannerStatusUser,
};
