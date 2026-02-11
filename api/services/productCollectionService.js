const { Op } = require("sequelize");
const { sequelize } = require("../db/dbConfig");
const brands = require("../models/brandsModel");
const collectionBanner = require("../models/collectionBannerModel");
const inventories = require("../models/inventoriesModel");
const products = require("../models/productsModel");
const productCollectionMap = require("../models/productCollectionMapModel");
const productCollection = require("../models/productCollectionModel");
const productVariants = require("../models/productVariantModel");
const { successResponse, rejectResponse } = require("../utils/response");
const { statusCode } = require("../utils/statusCode");
const ProductCollectionDisplay = require("../models/productCollectionDisplay");

const getProductCollectionsUser = async (query) => {
  try {
    const whereClause = {};

    if (query?.of) {
      whereClause.vendorId = query.of;
    }

    if (query?.displayFor) {
      whereClause.displayFor = {
        [Op.contains]: [query.displayFor],
      };
    }

    const result = await productCollection.findAll({
      where: whereClause,
      include: [
        {
          model: ProductCollectionDisplay,
          as: "displayPositions",
          required: false,
          attributes: ["displayFor", "position"],
          where: query?.displayFor
            ? { displayFor: query.displayFor }
            : undefined,
        },
        {
          model: collectionBanner,
          as: "banners",
          required: false,
          where: query?.onlyActive === "true" ? { isActive: true } : undefined,
        },
      ],
      order: [
        [
          { model: ProductCollectionDisplay, as: "displayPositions" },
          "position",
          "ASC",
        ],
        ["id", "DESC"],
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

const addProductCollectionUser = async (payload, vendorID) => {
  const transaction = await sequelize.transaction();

  try {
    const isCollectionExist = await productCollection.findOne({
      where: { name: payload?.name },
    });

    if (isCollectionExist) {
      await transaction.rollback();
      return rejectResponse(
        statusCode.CLIENT_ERROR.CONFLICT,
        "Product collection already exist with same name",
      );
    }

    const collection = await productCollection.create(
      {
        name: payload?.name,
        desc: payload?.desc,
        vendorId: vendorID,
        displayFor: payload.displayFor,
      },
      { transaction },
    );

    await transaction.commit();

    return successResponse(
      statusCode.SUCCESS.CREATED,
      "Product collection created successfully",
      collection,
    );
  } catch (err) {
    await transaction.rollback();
    throw rejectResponse(
      statusCode.SERVER_ERROR.INTERNAL_SERVER_ERROR,
      err.message,
    );
  }
};

const updateProductCollectionUser = async (params, payload) => {
  try {
    const isCollectionExist = await productCollection.findOne({
      where: {
        id: params?.collectionId,
      },
    });
    if (!isCollectionExist) {
      return rejectResponse(
        statusCode.CLIENT_ERROR.NOT_FOUND,
        "Product collection doesn't exist",
      );
    } else {
      if (payload?.name && payload?.name !== isCollectionExist.name) {
        const isNameTaken = await productCollection.findOne({
          where: {
            name: payload.name,
            id: { [Op.ne]: params?.collectionId },
          },
        });
        if (isNameTaken) {
          return rejectResponse(
            statusCode.CLIENT_ERROR.CONFLICT,
            "Collection name already in use!",
          );
        }
      }

      const data = {
        name: payload?.name,
        desc: payload?.desc,
        displayFor: payload?.displayFor,
        updatedAt: new Date(),
      };

      const result = await isCollectionExist.update(data);
      if (result) {
        return successResponse(statusCode.SUCCESS.OK, "Success!", result);
      }
    }
  } catch (err) {
    throw rejectResponse(
      statusCode.SERVER_ERROR.INTERNAL_SERVER_ERROR,
      err?.message,
    );
  }
};

const deleteProductCollectionUser = async (params) => {
  try {
    const isCollectionExist = await productCollection.findOne({
      where: {
        id: params?.collectionId,
      },
    });
    if (isCollectionExist) {
      const result = await isCollectionExist.destroy();
      if (result)
        return successResponse(
          statusCode.SUCCESS.OK,
          "Collection deleted successfully!",
        );
    } else {
      return rejectResponse(
        statusCode.CLIENT_ERROR.NOT_FOUND,
        "Product collection doesn't exist!",
      );
    }
  } catch (err) {
    throw rejectResponse(
      statusCode.SERVER_ERROR.INTERNAL_SERVER_ERROR,
      err?.message,
    );
  }
};

const getCollectionWithProductsUser = async (query) => {
  try {
    const genderParam = Number(query.gender);
    const displayForParam = query.displayFor;
    const limitProducts = query?.limit === "true";

    const collectionWhere = {};
    if (displayForParam) {
      collectionWhere.displayFor = {
        [Op.contains]: [displayForParam],
      };
    }

    const collections = await productCollection.findAll({
      where: collectionWhere,
      attributes: ["id", "name", "desc", "vendorId", "displayFor"],
      include: [
        {
          model: ProductCollectionDisplay,
          as: "displayPositions",
          required: false,
          attributes: ["displayFor", "position"],
          where: displayForParam ? { displayFor: displayForParam } : undefined,
        },
        {
          model: collectionBanner,
          as: "banners",
          required: false,
          where: { isActive: true },
          attributes: [
            "id",
            "imageUrl",
            "position",
            "redirectUrl",
            "displayFor",
            "mobileImageUrl",
            "tile",
          ],
        },
      ],
      order: [
        [
          { model: ProductCollectionDisplay, as: "displayPositions" },
          "position",
          "ASC",
        ],
      ],
    });

    const result = [];

    for (const collection of collections) {
      const productMaps = await productCollectionMap.findAll({
        where: { collectionId: collection.id },
        include: [
          {
            model: products,
            as: "product",
            required: true,
            where: {
              status: true,
              ...(genderParam && { superCatId: genderParam }),
            },
            attributes: [
              "id",
              "title",
              "shortDescription",
              "description",
              "basePrice",
              "mrp",
              "imageUrls",
              "createdAt",
              "brandId",
            ],
            include: [
              {
                model: brands,
                as: "brand",
                attributes: ["id", "name"],
              },
              {
                model: productVariants,
                as: "variants",
                attributes: ["id", "selectedOptions", "price"],

                include: [
                  {
                    model: inventories,
                    attributes: ["availableStock", "reservedStock"],
                  },
                ],
              },
            ],
          },
        ],
        order: [["createdAt", "DESC"]],
        limit: limitProducts ? 25 : undefined,
      });

      result.push({
        ...collection.toJSON(),
        products: productMaps.map((pm) => pm.product),
      });
    }

    return successResponse(statusCode.SUCCESS.OK, "Success!", result);
  } catch (err) {
    throw rejectResponse(
      statusCode.SERVER_ERROR.INTERNAL_SERVER_ERROR,
      err.message,
    );
  }
};

module.exports = {
  getProductCollectionsUser,
  addProductCollectionUser,
  updateProductCollectionUser,
  deleteProductCollectionUser,
  getCollectionWithProductsUser,
};
