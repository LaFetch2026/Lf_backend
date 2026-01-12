const hsnCodes = require("../models/hsnCodesModel");

const GST_CONFIG = {
  RULE_TYPES: {
    VALUE_BASED: "VALUE_BASED",
    DEFAULT_HSN: "DEFAULT_HSN",
  },
};

/**
 * Gets GST rate from HSN code ID
 */
const getGSTRateByHSNId = async (hsnCodeId, variantPrice) => {
  if (!hsnCodeId) throw new Error("HSN code ID is required");

  const hsnRecord = await hsnCodes.findByPk(hsnCodeId);
  if (!hsnRecord) {
    throw new Error(`HSN code with ID ${hsnCodeId} not found`);
  }

  const priceThreshold = parseFloat(hsnRecord.priceThreshold);
  const gstRate =
    variantPrice >= priceThreshold
      ? parseFloat(hsnRecord.gstRateHigher)
      : parseFloat(hsnRecord.gstRateLower);

  return {
    hsnCode: hsnRecord.hsnCode,
    gstRate,
  };
};

/**
 * Gets default HSN code (9999) for legacy products
 */
const getDefaultHSNCode = async () => {
  let defaultHSN = await hsnCodes.findOne({
    where: { hsnCode: "9999" },
  });

  if (!defaultHSN) {
    defaultHSN = await hsnCodes.create({
      hsnCode: "9999",
      priceThreshold: 0,
      gstRateHigher: 18,
      gstRateLower: 18,
    });
  }

  return defaultHSN;
};

/**
 * Calculates GST amount from base price
 */
const calculateGSTAmount = (basePrice, gstRate) => {
  return parseFloat(((basePrice * gstRate) / 100).toFixed(2));
};

/**
 * Calculates price with GST breakup
 */
const calculatePriceWithGST = (basePrice, gstRate) => {
  const gstAmount = calculateGSTAmount(basePrice, gstRate);
  return {
    basePrice: parseFloat(basePrice),
    gstRate: parseFloat(gstRate),
    gstAmount,
    totalPrice: parseFloat((basePrice + gstAmount).toFixed(2)),
  };
};

/**
 * Get HSN code by ID
 */
const getHSNCodeById = async (hsnCodeId) => {
  return await hsnCodes.findByPk(hsnCodeId);
};

/**
 * Determine GST rule (single source of truth)
 */
const determineGSTRule = async (product, variantPrice) => {
  if (!variantPrice || variantPrice < 0) {
    throw new Error("Valid variant price is required");
  }

  let hsnRecord;
  let ruleApplied;

  if (product?.hsnCodeId) {
    hsnRecord = await hsnCodes.findByPk(product.hsnCodeId);
    ruleApplied = GST_CONFIG.RULE_TYPES.VALUE_BASED;
  } else {
    hsnRecord = await getDefaultHSNCode();
    ruleApplied = GST_CONFIG.RULE_TYPES.DEFAULT_HSN;
  }

  if (!hsnRecord) throw new Error("HSN record not found");

  const priceThreshold = parseFloat(hsnRecord.priceThreshold);
  const gstRate =
    variantPrice >= priceThreshold
      ? parseFloat(hsnRecord.gstRateHigher)
      : parseFloat(hsnRecord.gstRateLower);

  return {
    gstRate,
    statutoryGSTRate: gstRate,
    gstRuleApplied: ruleApplied,
    hsnCode: hsnRecord.hsnCode,
    priceThreshold,
  };
};

/**
 * Centralized GST calculation (GST-inclusive price)
 */
const calculateGST = async ({ variantPrice, hsnCode, product }) => {
  if (!variantPrice || variantPrice < 0) {
    throw new Error("Valid variant price is required");
  }

  let gstDetails;

  if (hsnCode && !product) {
    const hsnRecord = await hsnCodes.findOne({ where: { hsnCode } });
    if (!hsnRecord) throw new Error(`HSN code ${hsnCode} not found`);

    const priceThreshold = parseFloat(hsnRecord.priceThreshold);
    const gstRate =
      variantPrice >= priceThreshold
        ? parseFloat(hsnRecord.gstRateHigher)
        : parseFloat(hsnRecord.gstRateLower);

    gstDetails = {
      gstRate,
      statutoryGSTRate: gstRate,
      gstRuleApplied: GST_CONFIG.RULE_TYPES.VALUE_BASED,
      hsnCode: hsnRecord.hsnCode,
    };
  } else if (product) {
    gstDetails = await determineGSTRule(product, variantPrice);
  } else {
    throw new Error("Either 'hsnCode' or 'product' must be provided");
  }

  const basePrice = variantPrice / (1 + gstDetails.gstRate / 100);
  const gstAmount = variantPrice - basePrice;

  return {
    gstRate: gstDetails.gstRate,
    gstAmount: parseFloat(gstAmount.toFixed(2)),
    basePrice: parseFloat(basePrice.toFixed(2)),
    totalAmount: parseFloat(variantPrice.toFixed(2)),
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
