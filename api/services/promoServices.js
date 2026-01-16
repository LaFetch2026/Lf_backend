const { statusCode } = require("../utils/statusCode");
const { successResponse, rejectResponse } = require("../utils/response");
const promos = require("../models/promoModel");
const orders = require("../models/ordersModel");
const { fn, col, where, Op } = require("sequelize");

/* CREATE PROMO */
const createPromo = async (payload, vendorId) => {
  try {
    const normalizedCode = payload.code
      ? payload.code.trim().toUpperCase()
      : null;

    if (normalizedCode) {
      const existing = await promos.findOne({
        where: where(fn("UPPER", col("code")), normalizedCode),
      });

      if (existing) {
        return rejectResponse(
          statusCode.CLIENT_ERROR.CONFLICT,
          "Promo code already exists"
        );
      }
    }

    if (
      ["percentage_discount", "flat_discount"].includes(payload.promoType) &&
      !payload.discountValue
    ) {
      return rejectResponse(
        statusCode.CLIENT_ERROR.BAD_REQUEST,
        "Discount value is required for this promo type"
      );
    }

    const promo = await promos.create({
      code: normalizedCode,
      name: payload.name,
      description: payload.description,
      internalNotes: payload.internalNotes,
      promoType: payload.promoType,
      discountValue: payload.discountValue,
      maxDiscountCap: payload.maxDiscountCap,
      freeShipping: payload.freeShipping,
      minCartValue: payload.minCartValue,
      firstTimeUsersOnly: payload.firstTimeUsersOnly,
      totalUsageLimit: payload.totalUsageLimit,
      usageLimitPerUser: payload.usageLimitPerUser,
      distributedChannels: payload.distributedChannels,
      inviteOnly: payload.inviteOnly,
      startDate: payload.startDate,
      endDate: payload.endDate,
      status: payload.status,
      priority: payload.priority,
      stackable: payload.stackable,
      vendorId,
    });

    return successResponse(
      statusCode.SUCCESS.CREATED,
      "Promo created successfully",
      promo
    );
  } catch (err) {
    throw rejectResponse(
      statusCode.SERVER_ERROR.INTERNAL_SERVER_ERROR,
      err.message
    );
  }
};

/* GET PROMOS */
const getPromos = async (query, vendorId) => {
  try {
    const whereClause = {};

    if (vendorId) whereClause.vendorId = vendorId;
    if (query.status) whereClause.status = query.status;
    if (query.promoType) whereClause.promoType = query.promoType;
    if (query.startDate && query.endDate) {
      whereClause.startDate = { [Op.lte]: new Date(query.endDate) };
      whereClause.endDate = { [Op.gte]: new Date(query.startDate) };
    }

    const result = await promos.findAll({
      where: whereClause,
      order: [["id", "DESC"]],
    });

    return successResponse(
      statusCode.SUCCESS.OK,
      "Promos fetched successfully",
      result
    );
  } catch (err) {
    throw rejectResponse(
      statusCode.SERVER_ERROR.INTERNAL_SERVER_ERROR,
      err.message
    );
  }
};

/* GET PROMO BY ID */
const getPromoById = async (params, vendorId) => {
  try {
    const whereClause = { id: params.promoId };
    if (vendorId) whereClause.vendorId = vendorId;

    const promo = await promos.findOne({ where: whereClause });

    if (!promo) {
      return rejectResponse(
        statusCode.CLIENT_ERROR.NOT_FOUND,
        "Promo not found"
      );
    }

    return successResponse(statusCode.SUCCESS.OK, "Success", promo);
  } catch (err) {
    throw rejectResponse(
      statusCode.SERVER_ERROR.INTERNAL_SERVER_ERROR,
      err.message
    );
  }
};

/* UPDATE PROMO (fields + status) */
const updatePromo = async (params, payload, vendorId) => {
  try {
    const whereClause = { id: params.promoId };
    if (vendorId) whereClause.vendorId = vendorId;

    const promo = await promos.findOne({ where: whereClause });

    if (!promo) {
      return rejectResponse(
        statusCode.CLIENT_ERROR.NOT_FOUND,
        "Promo not found"
      );
    }

    // Validate status if provided
    if (payload.status) {
      const allowedStatuses = ["draft", "active", "inactive"];
      if (!allowedStatuses.includes(payload.status)) {
        return rejectResponse(
          statusCode.CLIENT_ERROR.BAD_REQUEST,
          "Invalid promo status"
        );
      }
    }

    await promo.update(payload);

    return successResponse(
      statusCode.SUCCESS.OK,
      `Promo updated successfully`,
      promo
    );
  } catch (err) {
    throw rejectResponse(
      statusCode.SERVER_ERROR.INTERNAL_SERVER_ERROR,
      err.message
    );
  }
};

/* DELETE PROMO */
const deletePromo = async (params, vendorId) => {
  try {
    const whereClause = { id: params.promoId };
    if (vendorId) whereClause.vendorId = vendorId;

    const promo = await promos.findOne({ where: whereClause });

    if (!promo) {
      return rejectResponse(
        statusCode.CLIENT_ERROR.NOT_FOUND,
        "Promo not found"
      );
    }

    await promo.destroy();

    return successResponse(statusCode.SUCCESS.OK, "Promo deleted successfully");
  } catch (err) {
    throw rejectResponse(
      statusCode.SERVER_ERROR.INTERNAL_SERVER_ERROR,
      err.message
    );
  }
};

/* VALIDATE PROMO  */
const validatePromo = async (payload = {}) => {
  const { code } = payload;

  try {
    if (!code) {
      return rejectResponse(
        statusCode.CLIENT_ERROR.BAD_REQUEST,
        "Promo code is required"
      );
    }

    const normalizedCode = code.trim().toUpperCase();

    const promo = await promos.findOne({
      where: {
        code: normalizedCode,
        status: "active",
        startDate: { [Op.lte]: new Date() },
        endDate: { [Op.gte]: new Date() },
      },
    });

    if (!promo) {
      return rejectResponse(
        statusCode.CLIENT_ERROR.NOT_FOUND,
        "Promo not valid or expired"
      );
    }

    /* GLOBAL USAGE LIMIT CHECK */
    if (
      promo.totalUsageLimit !== null &&
      promo.usedCount >= promo.totalUsageLimit
    ) {
      return rejectResponse(
        statusCode.CLIENT_ERROR.FORBIDDEN,
        "Promo usage limit exceeded"
      );
    }

    /* FIRST TIME USER CHECK */
    // if (promo.firstTimeUsersOnly) {
    //   const orderCount = await orders.count({
    //     where: { userId: user.id },
    //   });

    //   if (orderCount > 0) {
    //     return rejectResponse(
    //       statusCode.CLIENT_ERROR.FORBIDDEN,
    //       "Promo valid only for first-time users"
    //     );
    //   }
    // }

    return successResponse(statusCode.SUCCESS.OK, "Promo valid", {
      promoId: promo.id,
      code: promo.code,
      promoType: promo.promoType,
      discountValue: promo.discountValue,
      maxDiscountCap: promo.maxDiscountCap,
      minCartValue: promo.minCartValue,
      freeShipping: promo.promoType === "free_shipping",
    });
  } catch (err) {
    throw rejectResponse(
      statusCode.SERVER_ERROR.INTERNAL_SERVER_ERROR,
      err.message
    );
  }
};

module.exports = {
  createPromo,
  getPromos,
  getPromoById,
  updatePromo,
  deletePromo,
  validatePromo,
};
