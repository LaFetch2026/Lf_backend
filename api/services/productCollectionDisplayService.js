const { Op } = require("sequelize");
const { sequelize } = require("../db/dbConfig");
const productCollection = require("../models/productCollectionModel");
const ProductCollectionDisplay = require("../models/productCollectionDisplay");
const { successResponse, rejectResponse } = require("../utils/response");
const { statusCode } = require("../utils/statusCode");

/* 1. Get collections by displayFor */
const getCollectionsByDisplayForUser = async (query) => {
  try {
    const { displayFor } = query;

    if (!displayFor) {
      return rejectResponse(
        statusCode.CLIENT_ERROR.BAD_REQUEST,
        "displayFor is required",
      );
    }

    const collections = await productCollection.findAll({
      where: {
        displayFor: { [Op.contains]: [displayFor] },
      },
      include: [
        {
          model: ProductCollectionDisplay,
          required: false,
          where: { displayFor },
          attributes: ["displayFor", "position"],
        },
      ],
      order: [[ProductCollectionDisplay, "position", "ASC"]],
    });

    return successResponse(statusCode.SUCCESS.OK, "Success!", {
      totalPositions: collections.length,
      collections,
    });
  } catch (err) {
    throw rejectResponse(
      statusCode.SERVER_ERROR.INTERNAL_SERVER_ERROR,
      err.message,
    );
  }
};

/* 2. Assign position */
const assignCollectionPositionUser = async (payload) => {
  const transaction = await sequelize.transaction();

  try {
    const { productCollectionId, displayFor, position } = payload;

    if (!productCollectionId || !displayFor || !position) {
      await transaction.rollback();
      return rejectResponse(
        statusCode.CLIENT_ERROR.BAD_REQUEST,
        "Invalid payload",
      );
    }

    const collection = await productCollection.findOne({
      where: { id: productCollectionId },
    });

    if (!collection) {
      await transaction.rollback();
      return rejectResponse(
        statusCode.CLIENT_ERROR.NOT_FOUND,
        "Collection not found",
      );
    }

    const totalCollections = await productCollection.count({
      where: {
        displayFor: { [Op.contains]: [displayFor] },
      },
    });

    if (position > totalCollections) {
      await transaction.rollback();
      return rejectResponse(
        statusCode.CLIENT_ERROR.BAD_REQUEST,
        "Invalid position",
      );
    }

    const existing = await ProductCollectionDisplay.findOne({
      where: { displayFor, position },
    });

    if (existing) {
      await transaction.rollback();
      return rejectResponse(
        statusCode.CLIENT_ERROR.CONFLICT,
        "Position already assigned",
      );
    }

    const result = await ProductCollectionDisplay.create(
      { productCollectionId, displayFor, position },
      { transaction },
    );

    await transaction.commit();

    return successResponse(
      statusCode.SUCCESS.CREATED,
      "Position assigned",
      result,
    );
  } catch (err) {
    await transaction.rollback();
    throw rejectResponse(
      statusCode.SERVER_ERROR.INTERNAL_SERVER_ERROR,
      err.message,
    );
  }
};

/* 3. Update position */
const updateCollectionPositionUser = async (payload) => {
  const transaction = await sequelize.transaction();

  try {
    const { productCollectionId, displayFor, position } = payload;

    const mapping = await ProductCollectionDisplay.findOne({
      where: { productCollectionId, displayFor },
    });

    if (!mapping) {
      await transaction.rollback();
      return rejectResponse(
        statusCode.CLIENT_ERROR.NOT_FOUND,
        "Position mapping not found",
      );
    }

    const existing = await ProductCollectionDisplay.findOne({
      where: {
        displayFor,
        position,
        productCollectionId: { [Op.ne]: productCollectionId },
      },
    });

    if (existing) {
      await transaction.rollback();
      return rejectResponse(
        statusCode.CLIENT_ERROR.CONFLICT,
        "Position already taken",
      );
    }

    const result = await mapping.update({ position }, { transaction });

    await transaction.commit();

    return successResponse(statusCode.SUCCESS.OK, "Position updated", result);
  } catch (err) {
    await transaction.rollback();
    throw rejectResponse(
      statusCode.SERVER_ERROR.INTERNAL_SERVER_ERROR,
      err.message,
    );
  }
};

const delinkCollectionPositionUser = async (payload) => {
  const transaction = await sequelize.transaction();

  try {
    const { productCollectionId, displayFor } = payload;

    const mapping = await ProductCollectionDisplay.findOne({
      where: { productCollectionId, displayFor },
      transaction,
    });

    if (!mapping) {
      await transaction.rollback();
      return rejectResponse(
        statusCode.CLIENT_ERROR.NOT_FOUND,
        "Position mapping not found",
      );
    }

    await mapping.destroy({ transaction });

    await transaction.commit();

    return successResponse(
      statusCode.SUCCESS.OK,
      "Collection delinked successfully",
      { productCollectionId, displayFor },
    );
  } catch (err) {
    await transaction.rollback();
    throw rejectResponse(
      statusCode.SERVER_ERROR.INTERNAL_SERVER_ERROR,
      err.message,
    );
  }
};

module.exports = {
  getCollectionsByDisplayForUser,
  assignCollectionPositionUser,
  updateCollectionPositionUser,
  delinkCollectionPositionUser,
};
