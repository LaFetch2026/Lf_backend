const { statusCode } = require("../utils/statusCode");
const { successResponse, rejectResponse } = require("../utils/response");
const { responseMessages } = require("../utils/dataUtils");
const cart = require("../models/cartModel");
const products = require("../models/productsModel");
const productVariants = require("../models/productVariantModel");
const hsnCodes = require("../models/hsnCodesModel");
const { calculateGST } = require("./gstService");
const inventories = require("../models/inventoriesModel");

const addToCartUser = async (payload) => {
  try {
    const requestedQty =
      Number(payload?.quantity) > 0 ? Number(payload.quantity) : 1;

    // Get inventory
    const inventory = await inventories.findOne({
      where: { variantId: payload?.variantId },
      attributes: ["availableStock"],
    });

    if (!inventory) {
      return rejectResponse(
        statusCode.CLIENT_ERROR.BAD_REQUEST,
        "Inventory not found"
      );
    }

    // Check existing cart item
    const existingCartItem = await cart.findOne({
      where: {
        userId: payload?.userId,
        productId: payload?.productId,
        variantId: payload?.variantId,
      },
    });

    // Calculate final quantity
    const finalQty = existingCartItem
      ? existingCartItem.quantity + requestedQty
      : requestedQty;

    // Stock validation
    if (inventory.availableStock < finalQty) {
      return rejectResponse(
        statusCode.CLIENT_ERROR.BAD_REQUEST,
        "Insufficient stock available"
      );
    }

    // If item already exists → increment quantity
    if (existingCartItem) {
      existingCartItem.quantity = finalQty;
      await existingCartItem.save();

      return successResponse(
        statusCode.SUCCESS.OK,
        "Cart quantity updated",
        existingCartItem
      );
    }

    // First time add
    const newCartItem = await cart.create({
      userId: payload?.userId,
      productId: payload?.productId,
      variantId: payload?.variantId,
      quantity: requestedQty,
    });

    return successResponse(
      statusCode.SUCCESS.CREATED,
      "Item added to cart",
      newCartItem
    );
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
              required: false, // Make HSN code optional
            },
          ],
        },
        {
          model: productVariants,
          include: [
            {
              model: inventories,
              attributes: ["availableStock"],
            },
          ],
        },
      ],
    });

    // Calculate GST for each cart item using centralized GST service
    const cartItemsWithGST = await Promise.all(
      cartItems.map(async (item) => {
        const itemData = item.toJSON();
        const product = itemData.product;
        const variant = itemData.product_variant;

        // CRITICAL: Use variant price, NOT product basePrice
        const variantPrice = variant?.price || 0;
        const quantity = itemData.quantity || 1;

        let gstDetails = {
          basePrice: variantPrice,
          quantity,
          unitPrice: variantPrice,
          gstRate: 0,
          statutoryGSTRate: 0,
          gstAmount: 0,
          gstAmountPerUnit: 0,
          total: variantPrice * quantity,
          hsnCode: null,
          gstRuleApplied: null,
        };

        try {
          // Use centralized calculateGST function
          const gstResult = await calculateGST({
            variantPrice,
            product,
          });

          // Calculate totals for quantity
          const totalGSTAmount = parseFloat(
            (gstResult.gstAmount * quantity).toFixed(2)
          );
          const totalWithGST = parseFloat(
            (gstResult.totalAmount * quantity).toFixed(2)
          );

          gstDetails = {
            basePrice: variantPrice, // Variant price (taxable amount)
            quantity,
            unitPrice: gstResult.totalAmount, // Price per unit including GST
            gstRate: gstResult.gstRate,
            statutoryGSTRate: gstResult.statutoryGSTRate,
            gstAmountPerUnit: gstResult.gstAmount, // GST per unit
            gstAmount: totalGSTAmount, // Total GST for quantity
            total: totalWithGST, // Total price including GST for quantity
            hsnCode: gstResult.hsnCode,
            gstRuleApplied: gstResult.gstRuleApplied,
          };
        } catch (err) {
          console.error(
            `Error calculating GST for product ${product.id}:`,
            err.message
          );
          // If GST calculation fails, return variant price without GST
          gstDetails.unitPrice = variantPrice;
          gstDetails.total = variantPrice * quantity;
        }

        // Return cart item with GST details
        return {
          ...itemData,
          pricing: gstDetails, // Add pricing object with all GST calculations
        };
      })
    );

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
      const qty = Number(item.quantity) > 0 ? item.quantity : 1;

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
          quantity: qty,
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

const updateCartQuantityUser = async (payload) => {
  try {
    const { userId, productId, variantId, quantity } = payload;
    const requestedQty = Number(quantity);

    if (requestedQty < 1) {
      return rejectResponse(
        statusCode.CLIENT_ERROR.BAD_REQUEST,
        "Quantity must be at least 1"
      );
    }

    // Find existing cart item
    const existingCartItem = await cart.findOne({
      where: {
        userId,
        productId,
        variantId,
      },
    });

    if (!existingCartItem) {
      return rejectResponse(
        statusCode.CLIENT_ERROR.NOT_FOUND,
        "Cart item not found"
      );
    }

    // Check inventory for requested quantity
    const inventory = await inventories.findOne({
      where: { variantId },
      attributes: ["availableStock"],
    });

    if (!inventory) {
      return rejectResponse(
        statusCode.CLIENT_ERROR.BAD_REQUEST,
        "Inventory not found"
      );
    }

    if (requestedQty > inventory.availableStock) {
      return rejectResponse(
        statusCode.CLIENT_ERROR.BAD_REQUEST,
        "Insufficient stock available"
      );
    }

    // Update quantity
    existingCartItem.quantity = requestedQty;
    await existingCartItem.save();

    return successResponse(
      statusCode.SUCCESS.OK,
      "Cart quantity updated",
      existingCartItem
    );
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
  updateCartQuantityUser,
};
