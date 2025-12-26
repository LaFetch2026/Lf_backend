const hsnCodes = require("../models/hsnCodesModel");
const { rejectResponse } = require("../utils/response");
const { statusCode } = require("../utils/statusCode");

const GST_CONFIG = {
  // Value-based GST threshold (₹2500 rule)
  VALUE_BASED_THRESHOLD: 2500,
  VALUE_BASED_GST_RATE_LOW: 5.0,   // For price ≤ ₹2500
  VALUE_BASED_GST_RATE_HIGH: 18.0, // For price > ₹2500
  
  // GST Rule Types
  RULE_TYPES: {
    EXEMPT: 'EXEMPT',
    VALUE_BASED: 'VALUE_BASED',
    HSN_BASED: 'HSN_BASED'
  }
};

/**
 * Determines GST rate to apply based on Indian GST compliance rules
 * 
 * Decision Order:
 * 1. If product.isValueBasedGSTEligible = true:
 *    - If price ≤ ₹2500 → GST = 5%
 *    - If price > ₹2500 → GST = 18%
 * 2. Else, use HSN-based GST:
 *    - If HSN GST = 0% → EXEMPT (GST = 0)
 *    - Else → GST = HSN rate
 * 
 * @param {Object} product - Product object with hsnCodeDetails and isValueBasedGSTEligible
 * @param {Number} itemPrice - Price of the item
 * @returns {Object} { gstRate, statutoryGSTRate, gstRuleApplied, reason }
 */
const determineGSTRule = (product, itemPrice) => {
  // STEP 1: Check if value-based GST is enabled
  // Value-based GST takes PRIORITY over HSN-based GST
  if (product.isValueBasedGSTEligible === true) {
    if (itemPrice <= GST_CONFIG.VALUE_BASED_THRESHOLD) {
      // Price ≤ ₹2500 → Apply 5% GST
      return {
        gstRate: GST_CONFIG.VALUE_BASED_GST_RATE_LOW,
        statutoryGSTRate: GST_CONFIG.VALUE_BASED_GST_RATE_LOW,
        gstRuleApplied: GST_CONFIG.RULE_TYPES.VALUE_BASED,
        reason: `Value-based GST applied: Price ≤ ₹${GST_CONFIG.VALUE_BASED_THRESHOLD} → ${GST_CONFIG.VALUE_BASED_GST_RATE_LOW}% GST`
      };
    } else {
      // Price > ₹2500 → Apply 18% GST
      return {
        gstRate: GST_CONFIG.VALUE_BASED_GST_RATE_HIGH,
        statutoryGSTRate: GST_CONFIG.VALUE_BASED_GST_RATE_HIGH,
        gstRuleApplied: GST_CONFIG.RULE_TYPES.VALUE_BASED,
        reason: `Value-based GST applied: Price > ₹${GST_CONFIG.VALUE_BASED_THRESHOLD} → ${GST_CONFIG.VALUE_BASED_GST_RATE_HIGH}% GST`
      };
    }
  }
  
  // STEP 2: Use HSN-based GST (value-based is not enabled)
  const hsnDetails = product.hsnCodeDetails;
  
  // Validation: HSN code must exist when value-based GST is not enabled
  if (!hsnDetails) {
    throw new Error('Product must have a valid HSN code assigned when value-based GST is not enabled');
  }
  
  const hsnGSTRate = parseFloat(hsnDetails.gstRate);
  
  // Check if product is GST EXEMPT (HSN GST = 0%)
  if (hsnGSTRate === 0) {
    return {
      gstRate: 0,
      statutoryGSTRate: 0,
      gstRuleApplied: GST_CONFIG.RULE_TYPES.EXEMPT,
      reason: 'Product is GST exempt (HSN GST = 0% / NIL-rated)'
    };
  }
  
  // Apply standard HSN-based GST
  return {
    gstRate: hsnGSTRate,
    statutoryGSTRate: hsnGSTRate,
    gstRuleApplied: GST_CONFIG.RULE_TYPES.HSN_BASED,
    reason: `Standard HSN-based GST applied (${hsnGSTRate}%)`
  };
};

/**
 * Gets GST rate from HSN code ID
 */
const getGSTRateByHSNId = async (hsnCodeId) => {
  if (!hsnCodeId) {
    throw new Error("HSN code ID is required");
  }

  const hsnRecord = await hsnCodes.findOne({
    where: { id: hsnCodeId, isActive: true },
  });

  if (!hsnRecord) {
    throw new Error(`HSN code with ID ${hsnCodeId} not found or inactive`);
  }

  return hsnRecord;
};

/**
 * Gets default HSN code for system use (e.g., legacy data migration)
 * Should NOT be used for new products - all products must have explicit HSN
 */
const getDefaultHSNCode = async () => {
  let defaultHSN = await hsnCodes.findOne({
    where: { hsnCode: "9999", isActive: true },
  });

  // If default doesn't exist, create it
  if (!defaultHSN) {
    defaultHSN = await hsnCodes.create({
      hsnCode: "9999",
      gstRate: 18.0,
      category: "General",
      description: "Default HSN for legacy/uncategorized products - should not be used for new products",
      isActive: true,
    });
  }

  return defaultHSN;
};

/**
 * Calculates GST amount from base price and GST rate
 */
const calculateGSTAmount = (basePrice, gstRate) => {
  return parseFloat(((basePrice * gstRate) / 100).toFixed(2));
};

/**
 * Calculates price with GST breakdown
 */
const calculatePriceWithGST = (basePrice, gstRate) => {
  const gstAmount = calculateGSTAmount(basePrice, gstRate);
  return {
    basePrice: parseFloat(basePrice),
    gstRate: parseFloat(gstRate),
    gstAmount: parseFloat(gstAmount.toFixed(2)),
    totalPrice: parseFloat((parseFloat(basePrice) + gstAmount).toFixed(2)),
  };
};

/**
 * Gets all active HSN codes
 */
const getAllActiveHSNCodes = async () => {
  return await hsnCodes.findAll({
    where: { isActive: true },
    order: [
      ["category", "ASC"],
      ["hsnCode", "ASC"],
    ],
  });
};

/**
 * Validates that HSN code exists and is active
 * Only required when value-based GST is NOT enabled
 */
const validateHSNCode = async (hsnCodeId, isValueBasedGSTEligible = false) => {
  // If value-based GST is enabled, HSN code is optional
  if (isValueBasedGSTEligible === true) {
    if (!hsnCodeId) {
      return null; // HSN code not required for value-based GST products
    }
  }
  
  // For non-value-based products, HSN code is mandatory
  if (!hsnCodeId) {
    throw rejectResponse(
      statusCode.CLIENT_ERROR.BAD_REQUEST,
      "HSN code is required for products without value-based GST"
    );
  }

  const hsnRecord = await hsnCodes.findOne({
    where: { id: hsnCodeId, isActive: true },
  });

  if (!hsnRecord) {
    throw rejectResponse(
      statusCode.CLIENT_ERROR.BAD_REQUEST,
      "Invalid or inactive HSN code"
    );
  }

  return hsnRecord;
};

/**
 * Gets HSN code by ID
 */
const getHSNCodeById = async (hsnCodeId) => {
  return await hsnCodes.findByPk(hsnCodeId);
};

module.exports = {
  GST_CONFIG,
  determineGSTRule,
  getGSTRateByHSNId,
  getDefaultHSNCode,
  calculateGSTAmount,
  calculatePriceWithGST,
  getAllActiveHSNCodes,
  validateHSNCode,
  getHSNCodeById,
};
