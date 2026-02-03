const { statusCode } = require("../utils/statusCode");
const { successResponse, rejectResponse } = require("../utils/response");
const hsnCodes = require("../models/hsnCodesModel");
const { Op } = require("sequelize");
const { sequelize } = require("../db/dbConfig");
const { Readable } = require("stream");
const csv = require("csv-parser");

const getAllHSNCodesUser = async (query) => {
  try {
    const { page = 1, limit = 50, search = "" } = query;

    const offset = (page - 1) * limit;
    const whereClause = {};

    if (search) {
      whereClause.hsnCode = { [Op.iLike]: `%${search}%` };
    }

    const { count, rows } = await hsnCodes.findAndCountAll({
      where: whereClause,
      limit: parseInt(limit),
      offset: parseInt(offset),
      order: [["hsnCode", "DESC"]],
    });

    return successResponse(
      statusCode.SUCCESS.OK,
      "HSN codes fetched successfully",
      {
        hsnCodes: rows,
        pagination: {
          total: count,
          page: parseInt(page),
          limit: parseInt(limit),
          totalPages: Math.ceil(count / limit),
        },
      }
    );
  } catch (err) {
    throw rejectResponse(
      statusCode.SERVER_ERROR.INTERNAL_SERVER_ERROR,
      err.message
    );
  }
};

const getHSNCodeByIdUser = async (params) => {
  try {
    const hsn = await hsnCodes.findByPk(params.id);

    if (!hsn) {
      return rejectResponse(
        statusCode.CLIENT_ERROR.NOT_FOUND,
        "HSN code not found"
      );
    }

    return successResponse(
      statusCode.SUCCESS.OK,
      "HSN code fetched successfully",
      hsn
    );
  } catch (err) {
    throw rejectResponse(
      statusCode.SERVER_ERROR.INTERNAL_SERVER_ERROR,
      err.message
    );
  }
};

const createHSNCodeUser = async (body) => {
  try {
    const { hsnCode, priceThreshold, gstRateLower, gstRateHigher } = body;

    // ---- Validations ----
    if (
      !hsnCode ||
      priceThreshold === undefined ||
      gstRateLower === undefined ||
      gstRateHigher === undefined
    ) {
      return rejectResponse(
        statusCode.CLIENT_ERROR.BAD_REQUEST,
        "hsnCode, priceThreshold, gstRateLower and gstRateHigher are required"
      );
    }

    if (
      gstRateLower < 0 ||
      gstRateLower > 100 ||
      gstRateHigher < 0 ||
      gstRateHigher > 100
    ) {
      return rejectResponse(
        statusCode.CLIENT_ERROR.BAD_REQUEST,
        "GST rates must be between 0 and 100"
      );
    }

    const existingHSN = await hsnCodes.findOne({ where: { hsnCode } });
    if (existingHSN) {
      return rejectResponse(
        statusCode.CLIENT_ERROR.BAD_REQUEST,
        "HSN code already exists"
      );
    }

    const newHSN = await hsnCodes.create({
      hsnCode,
      priceThreshold,
      gstRateLower,
      gstRateHigher,
    });

    return successResponse(
      statusCode.SUCCESS.CREATED,
      "HSN code created successfully",
      newHSN
    );
  } catch (err) {
    throw rejectResponse(
      statusCode.SERVER_ERROR.INTERNAL_SERVER_ERROR,
      err.message
    );
  }
};

const updateHSNCodeUser = async (params, body) => {
  try {
    const hsn = await hsnCodes.findByPk(params.id);

    if (!hsn) {
      return rejectResponse(
        statusCode.CLIENT_ERROR.NOT_FOUND,
        "HSN code not found"
      );
    }

    const { hsnCode, priceThreshold, gstRateLower, gstRateHigher } = body;

    if (hsnCode !== undefined) hsn.hsnCode = hsnCode;
    if (priceThreshold !== undefined) hsn.priceThreshold = priceThreshold;
    if (gstRateLower !== undefined) hsn.gstRateLower = gstRateLower;
    if (gstRateHigher !== undefined) hsn.gstRateHigher = gstRateHigher;

    await hsn.save();

    return successResponse(
      statusCode.SUCCESS.OK,
      "HSN code updated successfully",
      hsn
    );
  } catch (err) {
    throw rejectResponse(
      statusCode.SERVER_ERROR.INTERNAL_SERVER_ERROR,
      err.message
    );
  }
};

const deleteHSNCodeUser = async (params) => {
  try {
    const hsn = await hsnCodes.findByPk(params.id);

    if (!hsn) {
      return rejectResponse(
        statusCode.CLIENT_ERROR.NOT_FOUND,
        "HSN code not found"
      );
    }

    await hsn.destroy();

    return successResponse(
      statusCode.SUCCESS.OK,
      "HSN code deleted successfully"
    );
  } catch (err) {
    throw rejectResponse(
      statusCode.SERVER_ERROR.INTERNAL_SERVER_ERROR,
      err.message
    );
  }
};

const importHSNCodesUser = async (params) => {
  const transaction = await sequelize.transaction();
  try {
    const { file } = params;

    if (!file || !file.buffer) {
      throw rejectResponse(400, "CSV file is required");
    }

    const records = [];

    const stream = Readable.from(file.buffer.toString());

    await new Promise((resolve, reject) => {
      stream
        .pipe(csv())
        .on("data", (row) => {
          records.push({
            hsnCode: String(row.hsnCode).trim(),
            priceThreshold: Number(row.priceThreshold),
            gstRateHigher: Number(row.gstRateHigher),
            gstRateLower: Number(row.gstRateLower),
          });
        })
        .on("end", resolve)
        .on("error", reject);
    });

    if (!records.length) {
      throw rejectResponse(400, "CSV file is empty");
    }

    await hsnCodes.bulkCreate(records, {
      transaction,
      ignoreDuplicates: true,
      validate: true,
    });

    await transaction.commit();

    return successResponse(
      statusCode.SUCCESS.CREATED,
      "HSN codes imported successfully",
      { insertedCount: records.length }
    );
  } catch (err) {
    await transaction.rollback();
    throw rejectResponse(err.status || 500, err.message);
  }
};

module.exports = {
  getAllHSNCodesUser,
  getHSNCodeByIdUser,
  createHSNCodeUser,
  updateHSNCodeUser,
  deleteHSNCodeUser,
  importHSNCodesUser,
};
