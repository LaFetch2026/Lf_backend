const { statusCode } = require("../utils/statusCode");
const { successResponse, rejectResponse } = require("../utils/response");
const hsnCodes = require("../models/hsnCodesModel");
const { Op } = require("sequelize");
const { sequelize } = require("../db/dbConfig");

const getAllHSNCodesUser = async (query) => {
  try {
    const {
      page = 1,
      limit = 50,
      search = "",
      category = "",
      isActive = null,
    } = query;

    const offset = (page - 1) * limit;
    const whereClause = {};

    if (search) {
      whereClause[Op.or] = [
        { hsnCode: { [Op.iLike]: `%${search}%` } },
        { description: { [Op.iLike]: `%${search}%` } },
      ];
    }

    if (category) {
      whereClause.category = category;
    }

    if (isActive !== null && isActive !== "") {
      whereClause.isActive = isActive === "true";
    }

    const { count, rows } = await hsnCodes.findAndCountAll({
      where: whereClause,
      limit: parseInt(limit),
      offset: parseInt(offset),
      order: [["category", "ASC"], ["hsnCode", "ASC"]],
    });

    return successResponse(statusCode.SUCCESS.OK, "HSN codes fetched successfully", {
      hsnCodes: rows,
      pagination: {
        total: count,
        page: parseInt(page),
        limit: parseInt(limit),
        totalPages: Math.ceil(count / limit),
      },
    });
  } catch (err) {
    throw rejectResponse(
      statusCode.SERVER_ERROR.INTERNAL_SERVER_ERROR,
      err?.message
    );
  }
};

const getHSNCodeByIdUser = async (params) => {
  try {
    const hsnCode = await hsnCodes.findByPk(params.id);

    if (!hsnCode) {
      return rejectResponse(
        statusCode.CLIENT_ERROR.NOT_FOUND,
        "HSN code not found"
      );
    }

    return successResponse(
      statusCode.SUCCESS.OK,
      "HSN code fetched successfully",
      hsnCode
    );
  } catch (err) {
    throw rejectResponse(
      statusCode.SERVER_ERROR.INTERNAL_SERVER_ERROR,
      err?.message
    );
  }
};

const createHSNCodeUser = async (body) => {
  try {
    const { hsnCode, gstRate, category, description, isActive = true } = body;

    // Validation
    if (!hsnCode || gstRate === undefined || gstRate === null) {
      return rejectResponse(
        statusCode.CLIENT_ERROR.BAD_REQUEST,
        "HSN code and GST rate are required"
      );
    }

    // Validate GST rate range (0% for exempt, or positive)
    if (gstRate < 0 || gstRate > 100) {
      return rejectResponse(
        statusCode.CLIENT_ERROR.BAD_REQUEST,
        "GST rate must be between 0% (for exempt products) and 100%"
      );
    }

    // Check if HSN code already exists
    const existingHSN = await hsnCodes.findOne({ where: { hsnCode } });
    if (existingHSN) {
      return rejectResponse(
        statusCode.CLIENT_ERROR.BAD_REQUEST,
        "HSN code already exists"
      );
    }

    const newHSNCode = await hsnCodes.create({
      hsnCode,
      gstRate,
      category: category || null,
      description,
      isActive,
    });

    return successResponse(
      statusCode.SUCCESS.CREATED,
      "HSN code created successfully",
      newHSNCode
    );
  } catch (err) {
    throw rejectResponse(
      statusCode.SERVER_ERROR.INTERNAL_SERVER_ERROR,
      err?.message
    );
  }
};

const updateHSNCodeUser = async (params, body) => {
  try {
    const { hsnCode, gstRate, category, description, isActive } = body;

    const hsn = await hsnCodes.findByPk(params.id);

    if (!hsn) {
      return rejectResponse(
        statusCode.CLIENT_ERROR.NOT_FOUND,
        "HSN code not found"
      );
    }

    // Update fields
    if (hsnCode !== undefined) hsn.hsnCode = hsnCode;
    if (gstRate !== undefined) hsn.gstRate = gstRate;
    if (category !== undefined) hsn.category = category;
    if (description !== undefined) hsn.description = description;
    if (isActive !== undefined) hsn.isActive = isActive;

    await hsn.save();

    return successResponse(
      statusCode.SUCCESS.OK,
      "HSN code updated successfully",
      hsn
    );
  } catch (err) {
    throw rejectResponse(
      statusCode.SERVER_ERROR.INTERNAL_SERVER_ERROR,
      err?.message
    );
  }
};

const deleteHSNCodeUser = async (params) => {
  try {
    const hsnCode = await hsnCodes.findByPk(params.id);

    if (!hsnCode) {
      return rejectResponse(
        statusCode.CLIENT_ERROR.NOT_FOUND,
        "HSN code not found"
      );
    }

    await hsnCode.destroy();
  
    return successResponse(
      statusCode.SUCCESS.OK,
      "HSN code deleted successfully"
    );
  } catch (err) {
    throw rejectResponse(
      statusCode.SERVER_ERROR.INTERNAL_SERVER_ERROR,
      err?.message
    );
  }
};

const getHSNCategoriesUser = async () => {
  try {
    const categories = await hsnCodes.findAll({
      attributes: [
        [sequelize.fn("DISTINCT", sequelize.col("category")), "category"],
      ],
      where: { 
        isActive: true,
        category: { [Op.ne]: null } // Exclude null categories
      },
      order: [["category", "ASC"]],
    });

    return successResponse(
      statusCode.SUCCESS.OK,
      "Categories fetched successfully",
      categories.map((c) => c.category).filter(cat => cat !== null)
    );
  } catch (err) {
    throw rejectResponse(
      statusCode.SERVER_ERROR.INTERNAL_SERVER_ERROR,
      err?.message
    );
  }
};

module.exports = {
  getAllHSNCodesUser,
  getHSNCodeByIdUser,
  createHSNCodeUser,
  updateHSNCodeUser,
  deleteHSNCodeUser,
  getHSNCategoriesUser,
};