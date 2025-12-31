const { statusCode } = require("../utils/statusCode");
const { successResponse, rejectResponse } = require("../utils/response");
const { responseMessages } = require("../utils/dataUtils");
const cart = require("../models/cartModel");
const products = require("../models/productsModel");
const productVariants = require("../models/productVariantModel");
const hsnCodes = require("../models/hsnCodesModel");
const {
  determineGSTRule,
  calculateGSTAmount,
} = require("./gstService");

const addToCartUser = async (payload) => {
  try {
    const existingCartItem = await cart.findOne({
      where: {
        userId: payload?.userId,
        productId: payload?.productId,
        variantId: payload?.variantId,
      },
    });

    if (!existingCartItem) {
      const data = {
        userId: payload?.userId,
        productId: payload?.productId,
        variantId: payload?.variantId,
        status: payload?.status,
      };
      const result = await cart.create(data);
      return successResponse(
        statusCode.SUCCESS.CREATED,
        "Item added to cart",
        result
      );
    } else {
      return rejectResponse(
        statusCode.CLIENT_ERROR.CONFLICT,
        "This product is already in your cart."
      );
    }
  } catch (err) {
    throw rejectResponse(
      statusCode.SERVER_ERROR.INTERNAL_SERVER_ERROR,
      err?.message
    );
  }
};

const getCartItemsUser = async (params) => {
  try {
    const cartItems = await cart.findAll({
      where: {
        userId: params?.userId,
      },
      include: [
        {
          model: products,
          include: [
            {
              model: hsnCodes,
              as: "hsnCodeDetails",
              attributes: ["id", "hsnCode", "gstRate", "category", "description"],
            },
          ],
        },
        productVariants,
      ],
    });

    // Calculate GST for each cart item
    const cartItemsWithGST = cartItems.map((item) => {
      const itemData = item.toJSON();
      const product = itemData.product;
      const variant = itemData.product_variant;

      // Use variant price if available, otherwise use product basePrice
      const basePrice = variant?.price || product?.basePrice || 0;
      const quantity = 1; // Default quantity for cart items

      let gstDetails = {
        basePrice,
        quantity,
        unitPrice: basePrice,
        gstRate: 0,
        statutoryGSTRate: 0,
        gstAmount: 0,
        total: basePrice,
        hsnCode: null,
        gstRuleApplied: null,
      };

      try {
        // Determine GST rule
        const gstRule = determineGSTRule(product, basePrice);
        
        // Calculate GST amount
        const gstAmount = calculateGSTAmount(basePrice, gstRule.gstRate);
        const totalWithGST = parseFloat((basePrice + gstAmount).toFixed(2));

        gstDetails = {
          basePrice: parseFloat(basePrice),
          quantity,
          unitPrice: totalWithGST, // Price including GST
          gstRate: gstRule.gstRate,
          statutoryGSTRate: gstRule.statutoryGSTRate,
          gstAmount: parseFloat(gstAmount.toFixed(2)),
          total: totalWithGST, // Total including GST
          hsnCode: product.hsnCodeDetails?.hsnCode || null,
          gstRuleApplied: gstRule.gstRuleApplied,
          gstReason: gstRule.reason, // Optional: for debugging
        };
      } catch (err) {
        console.error(`Error calculating GST for product ${product.id}:`, err.message);
        // If GST calculation fails, return base price without GST
        gstDetails.unitPrice = basePrice;
        gstDetails.total = basePrice;
      }

      // Return cart item with GST details
      return {
        ...itemData,
        pricing: gstDetails, // Add pricing object with all GST calculations
      };
    });

    return successResponse(statusCode.SUCCESS.OK, "Success!", cartItemsWithGST);
  } catch (err) {
    throw rejectResponse(
      statusCode.SERVER_ERROR.INTERNAL_SERVER_ERROR,
      err?.message
    );
  }
};

const removeCartItemUser = async (body) => {
  try {
    const findCartItem = await cart.findOne({
      where: {
        userId: body?.userId,
        productId: body?.productId,
      },
    });

    if (findCartItem) {
      const result = await findCartItem.destroy();
      if (result) {
        return successResponse(
          statusCode.SUCCESS.OK,
          "Cart Item removed successfully!"
        );
      } else {
        return rejectResponse(
          statusCode.CLIENT_ERROR.SERVER_ERROR,
          "Failed to delete cart item!"
        );
      }
    } else {
      return rejectResponse(
        statusCode.CLIENT_ERROR.NOT_FOUND,
        "Cart item not found!"
      );
    }
  } catch (err) {
    throw rejectResponse(
      statusCode.SERVER_ERROR.INTERNAL_SERVER_ERROR,
      err?.message
    );
  }
};

const cartSyncUser = async (body) => {
  try {
    const userId = body.userId;
    const items = body.items;
    for (const item of items) {
      const exists = await cart.findOne({
        where: {
          userId,
          productId: item.productId,
          variantId: item.variantId,
        },
      });

      if (!exists) {
        await cart.create({
          userId,
          productId: item.productId,
          variantId: item.variantId,
        });
      }
    }

    return successResponse(statusCode.SUCCESS.OK, "Cart synced successfully");
  } catch (err) {
    throw rejectResponse(
      statusCode.SERVER_ERROR.INTERNAL_SERVER_ERROR,
      err?.message
    );
  }
};

module.exports = {
  addToCartUser,
  getCartItemsUser,
  removeCartItemUser,
  cartSyncUser,
};
