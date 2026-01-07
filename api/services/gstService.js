const hsnCodes = require("../models/hsnCodesModel");
const { rejectResponse } = require("../utils/response");
const { statusCode } = require("../utils/statusCode");

const GST_CONFIG = {

  // GST Rule Types
  RULE_TYPES: {
    EXEMPT: "EXEMPT",
    VALUE_BASED: "VALUE_BASED",
    HSN_BASED: "HSN_BASED",
  },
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
      description:
        "Default HSN for legacy/uncategorized products - should not be used for new products",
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
 * Gets HSN code by ID
 */
const getHSNCodeById = async (hsnCodeId) => {
  return await hsnCodes.findByPk(hsnCodeId);
};

/**
 * CORE GST LOGIC - Determines which GST rule to apply
 * This is the single source of truth for GST calculation
 *
 * @param {Object} product - Product object with hsnCodeId and hsnCodeDetails
 * @param {Number} variantPrice - The variant price (NOT product basePrice)
 * @returns {Object} { gstRate, statutoryGSTRate, gstRuleApplied, reason, hsnCode }
 */
const determineGSTRule = async (product, variantPrice) => {
  // Validate inputs
  if (!variantPrice || variantPrice < 0) {
    throw new Error("Valid variant price is required for GST calculation");
  }

  // Case 1: Product has HSN code - use value-based GST
  if (product.hsnCodeId) {
    const hsnRecord = await hsnCodes.findOne({
      where: { id: product.hsnCodeId },
    });

    if (!hsnRecord) {
      throw new Error(`HSN code with ID ${product.hsnCodeId} not found`);
    }

    // Apply value-based GST rule
    const priceThreshold = parseFloat(hsnRecord.priceThreshold);
    const gstRate = variantPrice > priceThreshold
      ? parseFloat(hsnRecord.gstRateHigher)
      : parseFloat(hsnRecord.gstRateLower);

    return {
      gstRate,
      statutoryGSTRate: gstRate, // Same as applied rate for value-based
      gstRuleApplied: GST_CONFIG.RULE_TYPES.VALUE_BASED,
      reason: `Price-slab based: ${variantPrice > priceThreshold ? 'Higher' : 'Lower'} rate applied (threshold: ₹${priceThreshold})`,
      hsnCode: hsnRecord.hsnCode,
      priceThreshold,
    };
  }

  // Case 2: No HSN code - use default 18% GST (legacy products)
  const defaultHSN = await getDefaultHSNCode();

  return {
    gstRate: 18.0,
    statutoryGSTRate: 18.0,
    gstRuleApplied: GST_CONFIG.RULE_TYPES.HSN_BASED,
    reason: "Default HSN (9999) applied - product has no HSN code assigned",
    hsnCode: defaultHSN.hsnCode,
  };
};

/**
 * CENTRALIZED GST CALCULATION FUNCTION
 * This function should be used everywhere for GST calculation
 *
 * @param {Object} params - { variantPrice, hsnCode OR product }
 * @returns {Object} { gstRate, gstAmount, taxableAmount, totalAmount, statutoryGSTRate, gstRuleApplied, hsnCode }
 */
const calculateGST = async ({ variantPrice, hsnCode, product }) => {
  // Validate inputs
  if (!variantPrice || variantPrice < 0) {
    throw new Error("Valid variant price is required");
  }

  let gstDetails;

  // If HSN code string is provided directly, look it up
  if (hsnCode && !product) {
    const hsnRecord = await hsnCodes.findOne({
      where: { hsnCode },
    });

    if (!hsnRecord) {
      throw new Error(`HSN code ${hsnCode} not found`);
    }

    // Apply value-based GST rule
    const priceThreshold = parseFloat(hsnRecord.priceThreshold);
    const gstRate = variantPrice >= priceThreshold
      ? parseFloat(hsnRecord.gstRateHigher)
      : parseFloat(hsnRecord.gstRateLower);

    gstDetails = {
      gstRate,
      statutoryGSTRate: gstRate,
      gstRuleApplied: GST_CONFIG.RULE_TYPES.VALUE_BASED,
      hsnCode: hsnRecord.hsnCode,
    };
  } else if (product) {
    // If product object is provided, use determineGSTRule
    gstDetails = await determineGSTRule(product, variantPrice);
  } else {
    throw new Error("Either 'hsnCode' or 'product' must be provided");
  }

  // Calculate GST amount
  const taxableAmount = parseFloat(variantPrice);
  const gstAmount = calculateGSTAmount(taxableAmount, gstDetails.gstRate);
  const totalAmount = parseFloat((taxableAmount + gstAmount).toFixed(2));

  return {
    gstRate: gstDetails.gstRate,
    gstAmount: parseFloat(gstAmount.toFixed(2)),
    taxableAmount: parseFloat(taxableAmount.toFixed(2)),
    totalAmount,
    statutoryGSTRate: gstDetails.statutoryGSTRate,
    gstRuleApplied: gstDetails.gstRuleApplied,
    hsnCode: gstDetails.hsnCode,
  };
};

module.exports = {
  GST_CONFIG,
  determineGSTRule,
  calculateGST,
  getGSTRateByHSNId,
  getDefaultHSNCode,
  calculateGSTAmount,
  calculatePriceWithGST,
  getHSNCodeById,
};
