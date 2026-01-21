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
    const { collectionId, redirectUrl, isActive, position } = payload;

    let displayForArray = [];
    if (payload.displayFor) {
      try {
        displayForArray = JSON.parse(payload.displayFor);
        if (!Array.isArray(displayForArray)) {
          displayForArray = [String(payload.displayFor)];
        }
      } catch {
        displayForArray = [String(payload.displayFor)];
      }
    }

    if (!collectionId) {
      return rejectResponse(
        statusCode.CLIENT_ERROR.BAD_REQUEST,
        "collectionId is required"
      );
    }

    if (!reqFiles?.image?.[0]) {
      return rejectResponse(
        statusCode.CLIENT_ERROR.BAD_REQUEST,
        "Web banner image is required"
      );
    }

    const imageUrl = await uploadToS3(
      reqFiles.image[0].buffer,
      reqFiles.image[0].originalname,
      reqFiles.image[0].mimetype,
      "collection-banners/web"
    );

    let mobileImageUrl = null;
    if (reqFiles?.mobileImage?.[0]) {
      mobileImageUrl = await uploadToS3(
        reqFiles.mobileImage[0].buffer,
        reqFiles.mobileImage[0].originalname,
        reqFiles.mobileImage[0].mimetype,
        "collection-banners/mobile"
      );
    }

    const banner = await collectionBanner.create(
      {
        collectionId,
        imageUrl,
        mobileImageUrl,
        redirectUrl: redirectUrl || null,
        isActive: isActive ?? true,
        position,
        displayFor: displayForArray,
      },
      { transaction }
    );

    await transaction.commit();

    return successResponse(
      statusCode.SUCCESS.CREATED,
      "Collection banner added successfully",
      banner
    );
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

    if (!bannerId) {
      throw rejectResponse(
        statusCode.CLIENT_ERROR.BAD_REQUEST,
        "bannerId is required"
      );
    }

    const banner = await collectionBanner.findByPk(bannerId, {
      transaction,
    });

    if (!banner) {
      throw rejectResponse(
        statusCode.CLIENT_ERROR.NOT_FOUND,
        "Collection banner not found"
      );
    }

    let displayForArray = banner.displayFor;
    if (displayFor !== undefined) {
      try {
        displayForArray = JSON.parse(displayFor);
        if (!Array.isArray(displayForArray)) {
          displayForArray = [String(displayFor)];
        }
      } catch {
        displayForArray = [String(displayFor)];
      }
    }

    const updateData = {
      redirectUrl: redirectUrl !== undefined ? redirectUrl : banner.redirectUrl,
      isActive: isActive !== undefined ? isActive : banner.isActive,
      // position: position !== undefined ? position : banner.position,
      displayFor: displayForArray,
    };

    // =========================
    // IMAGE UPDATES (OPTIONAL)
    // =========================
    if (reqFiles?.image?.[0]) {
      updateData.imageUrl = await uploadToS3(
        reqFiles.image[0].buffer,
        reqFiles.image[0].originalname,
        reqFiles.image[0].mimetype,
        "collection-banners/web"
      );
    }

    if (reqFiles?.mobileImage?.[0]) {
      updateData.mobileImageUrl = await uploadToS3(
        reqFiles.mobileImage[0].buffer,
        reqFiles.mobileImage[0].originalname,
        reqFiles.mobileImage[0].mimetype,
        "collection-banners/mobile"
      );
    }

    await banner.update(updateData, { transaction });

    await transaction.commit();

    return successResponse(
      statusCode.SUCCESS.OK,
      "Collection banner updated successfully",
      banner
    );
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

const updateCollectionBannerTileUser = async (payload) => {
  const transaction = await sequelize.transaction();
  try {
    const { bannerIds, tile } = payload;

    if (!Array.isArray(bannerIds) || bannerIds.length === 0) {
      throw rejectResponse(
        statusCode.CLIENT_ERROR.BAD_REQUEST,
        "bannerIds must be a non-empty array"
      );
    }

    if (tile === undefined) {
      throw rejectResponse(
        statusCode.CLIENT_ERROR.BAD_REQUEST,
        "tile is required"
      );
    }

    await collectionBanner.update(
      { tile },
      { where: { id: bannerIds }, transaction }
    );

    await transaction.commit();

    return successResponse(
      statusCode.SUCCESS.OK,
      "Tile updated successfully"
    );
  } catch (err) {
    await transaction.rollback();
    throw rejectResponse(
      err.statusCode || statusCode.SERVER_ERROR.INTERNAL_SERVER_ERROR,
      err.message
    );
  }
};

module.exports = {
  getCollectionBannersUser,
  addCollectionBannerUser,
  updateCollectionBannerUser,
  deleteCollectionBannerUser,
  collectionBannerStatusUser,
  updateCollectionBannerTileUser,
};
