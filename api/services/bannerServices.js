const banners = require("../models/bannerModel");
const banner_products = require("../models/bannerProducts");
const brands = require("../models/brandsModel");
const category = require("../models/categoryModel");
const products = require("../models/productsModel");
const { successResponse, rejectResponse } = require("../utils/response");
const { uploadToS3 } = require("../utils/s3Uploader");
const { statusCode } = require("../utils/statusCode");

// banner
const getBannersUser = async (query) => {
  try {
    const categoryId = Number(query.gender);
    const status = query.status;
    const isCartBanner =
      query.isCartBanner !== undefined
        ? query.isCartBanner === "true" || query.isCartBanner === true
        : undefined;
    const whereClause = {};

    if (!isNaN(categoryId)) {
      whereClause.categoryId = categoryId;
    }

    if (isCartBanner !== undefined) {
      whereClause.isCartBanner = isCartBanner;
    }

    if (status) {
      whereClause.isActive = status === "true";
    }
    const result = await banners.findAll({
      where: whereClause,
      include: [
        {
          model: brands,
          attributes: ["id", "name"],
        },
        {
          model: category,
          attributes: ["id", "name"],
        },
      ],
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

const getBannerByIdUser = async (params) => {
  try {
    const result = await banners.findOne({
      where: { id: params?.bannerId },
      include: [
        {
          model: category,
          attributes: ["id", "name"],
        },
        {
          model: brands,
          attributes: ["id", "name"],
        },
        {
          model: products,
          through: { attributes: [] },
        },
      ],
    });

    return successResponse(statusCode.SUCCESS.OK, "Success!", result);
  } catch (err) {
    throw rejectResponse(
      statusCode.SERVER_ERROR.INTERNAL_SERVER_ERROR,
      err?.message,
    );
  }
};

const addBannerUser = async (payload, reqFiles) => {
  try {
    const {
      title,
      categoryId,
      brandId,
      productIds,
      redirectUrl,
      isCartBanner,
    } = payload;
    if (categoryId > 3 || categoryId < 1) {
      return rejectResponse(
        statusCode.CLIENT_ERROR.CONFLICT,
        "Category can be either men, women or accessories",
      );
    } else {
      const data = {
        title,
        categoryId,
        brandId,
        redirectUrl,
        isCartBanner: isCartBanner || false,
      };
      if (reqFiles && Object.keys(reqFiles).length) {
        const image = reqFiles?.image[0];
        if (image) {
          const url = await uploadToS3(
            image.buffer,
            image.originalname,
            image.mimetype,
            "banner-assets",
          );
          data.image = url;
        }

        // Mobile image
        if (reqFiles?.mobileImage?.[0]) {
          const mobileImage = reqFiles.mobileImage[0];
          const mobileImageUrl = await uploadToS3(
            mobileImage.buffer,
            mobileImage.originalname,
            mobileImage.mimetype,
            "banner-assets/mobile",
          );
          data.mobileImage = mobileImageUrl;
        }
      }
      const result = await banners.create(data);
      if (productIds) {
        const parseIDs = JSON.parse(productIds);
        if (parseIDs && parseIDs.length > 0) {
          const bannerProductData = parseIDs.map((pid, index) => ({
            bannerId: result.id,
            productId: pid,
            sortOrder: index + 1,
          }));

          await banner_products.bulkCreate(bannerProductData);
        }
      }
      return successResponse(statusCode.SUCCESS.CREATED, "Success!", result);
    }
  } catch (err) {
    throw rejectResponse(
      statusCode.SERVER_ERROR.INTERNAL_SERVER_ERROR,
      err?.message,
    );
  }
};

const updateBannerUser = async (params, payload, reqFiles) => {
  try {
    const isBannerExist = await banners.findOne({
      where: { id: params.bannerId },
    });

    if (!isBannerExist) {
      return rejectResponse(
        statusCode.CLIENT_ERROR.NOT_FOUND,
        responseMessages.BANNER_NOT_EXIST,
      );
    }
    const {
      title,
      categoryId,
      brandId,
      productIds,
      redirectUrl,
      isCartBanner,
    } = payload;
    if (categoryId > 3 || categoryId < 1) {
      return rejectResponse(
        statusCode.CLIENT_ERROR.CONFLICT,
        "Category can be either men, women or accessories",
      );
    }
    const data = {
      title,
      categoryId,
      brandId,
      redirectUrl,
      isCartBanner: isCartBanner || false,
    };
    if (reqFiles && Object.keys(reqFiles).length) {
      // Web image
      if (reqFiles?.image?.[0]) {
        const image = reqFiles.image[0];
        const imageUrl = await uploadToS3(
          image.buffer,
          image.originalname,
          image.mimetype,
          "banner-assets/web",
        );
        data.image = imageUrl;
      }

      // Mobile image
      if (reqFiles?.mobileImage?.[0]) {
        const mobileImage = reqFiles.mobileImage[0];
        const mobileImageUrl = await uploadToS3(
          mobileImage.buffer,
          mobileImage.originalname,
          mobileImage.mimetype,
          "banner-assets/mobile",
        );
        data.mobileImage = mobileImageUrl;
      }
    }

    const result = await isBannerExist.update(data);

    if (productIds) {
      await banner_products.destroy({
        where: { bannerId: params.bannerId },
      });
      const parseIDs = JSON.parse(productIds);
      if (Array.isArray(parseIDs) && parseIDs.length > 0) {
        const bannerProductData = parseIDs.map((pid, index) => ({
          bannerId: params.bannerId,
          productId: pid,
          sortOrder: index + 1,
        }));

        await banner_products.bulkCreate(bannerProductData);
      }
    }
    return successResponse(statusCode.SUCCESS.OK, "Success!", result);
  } catch (err) {
    throw rejectResponse(
      statusCode.SERVER_ERROR.INTERNAL_SERVER_ERROR,
      err?.message,
    );
  }
};

const deleteBannerUser = async (params) => {
  try {
    const isBannerExist = await banners.findOne({
      where: {
        id: params.bannerId,
      },
    });
    if (isBannerExist) {
      const result = await isBannerExist.destroy();
      if (result) return successResponse(statusCode.SUCCESS.OK, "Success!");
    } else {
      return rejectResponse(
        statusCode.CLIENT_ERROR.NOT_FOUND,
        responseMessages.BANNER_NOT_EXIST,
      );
    }
  } catch (err) {
    throw rejectResponse(
      statusCode.SERVER_ERROR.INTERNAL_SERVER_ERROR,
      err?.message,
    );
  }
};

const updateBannerStatusUser = async (params, body) => {
  try {
    const bannerId = params?.bannerId;
    const isActive = body?.isActive;

    if (isActive === undefined) {
      return rejectResponse(
        statusCode.CLIENT_ERROR.BAD_REQUEST,
        "isActive field is required",
      );
    }

    const isBannerExist = await banners.findOne({
      where: { id: bannerId },
    });
    if (!isBannerExist) {
      return rejectResponse(
        statusCode.CLIENT_ERROR.NOT_FOUND,
        "Banner not found",
      );
    }

    const isUpdated = await isBannerExist.update({
      isActive,
      updatedAt: new Date(),
    });

    if (!isUpdated) {
      return rejectResponse(
        statusCode.SERVER_ERROR.INTERNAL_SERVER_ERROR,
        "Failed to update banner status",
      );
    }
    return successResponse(
      statusCode.SUCCESS.OK,
      "Banner updated successfully!",
    );
  } catch (err) {
    throw rejectResponse(
      statusCode.SERVER_ERROR.INTERNAL_SERVER_ERROR,
      err?.message,
    );
  }
};

module.exports = {
  getBannersUser,
  getBannerByIdUser,
  addBannerUser,
  updateBannerUser,
  deleteBannerUser,
  updateBannerStatusUser,
};
