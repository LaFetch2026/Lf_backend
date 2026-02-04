const { statusCode } = require("../utils/statusCode");
const { successResponse, rejectResponse } = require("../utils/response");
const orders = require("../models/ordersModel");
const payments = require("../models/paymentsModel");
const { sequelize } = require("../db/dbConfig");
const order_items = require("../models/orderItemsModel");
const users = require("../models/userModel");
const products = require("../models/productsModel");
const exchangeOrders = require("../models/exchangeOrdersModel");
const returnOrders = require("../models/returnOrdersModel");
const financialLedger = require("../models/financialLedgerModel");
const settlements = require("../models/settlementsModel");
const user_addresses = require("../models/userAddressesModel");
const {
  authenticateShiprocket,
  placeShiprocket,
  cancelShiprocketOrder,
  returnShiprocketOrder,
  checkShiprocketServiceAvailability,
  fetchIntegratedShiprocketChannels,
  excahngeShiprocketOrder,
  printOrderManifest,
} = require("../utils/shipRocketAPIs");
const inventories = require("../models/inventoriesModel");
const warehouse = require("../models/warehouseModel");
const brands = require("../models/brandsModel");
const vendors = require("../models/vendorsModel");
const productVariants = require("../models/productVariantModel");
const {
  generateOrderID,
  sendSESEmail,
  vendorProductFilter,
} = require("../utils/commonFunc");
const { returnReason } = require("../utils/dataUtils");
const CryptoJS = require("crypto-js");
const Razorpay = require("razorpay");
const { default: axios } = require("axios");
const {
  orderCancelledTemplate,
} = require("../utils/templates/email/orders/orderCancelledTemplate");
const {
  returnRequestedTemplate,
} = require("../utils/templates/email/orders/returnRequestedTemplate");
const {
  exchangeRequestTemplate,
} = require("../utils/templates/email/orders/exchangeRequestTemplate");
const generateInvoiceBuffer = require("../utils/templates/pdf/orderInvoice");
const { uploadToS3 } = require("../utils/s3Uploader");
const { calculateGST } = require("./gstService");
const {
  orderConfirmationTemplate,
} = require("../utils/templates/email/orders/orderConfirmationTemplate");

const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET,
});

const initiatePaymentUser = async (payload) => {
  const transaction = await sequelize.transaction();
  try {
    const {
      userId,
      shippingAddressId,
      items,
      totalMRP,
      couponDiscount = 0,
      total,
      paymentMethod,
    } = payload;

    // Create order
    const newOrder = await orders.create(
      {
        userId,
        shippingAddressId,
        totalMRP,
        couponDiscount,
        total,
        status: "pending",
      },
      { transaction },
    );

    let totalTax = 0;
    let orderTotal = 0;

    // Create order items using prices from frontend (GST already included)
    for (const item of items) {
      // Validate product exists
      const product = await products.findByPk(item.productId);
      if (!product) {
        throw new Error(`Product ${item.productId} not found`);
      }

      // Use values directly from frontend payload (GST already calculated)
      const itemTotal = item.total || item.unitPrice * item.quantity;
      const itemTax = item.tax || item.gstAmount || 0;

      totalTax += itemTax;
      orderTotal += itemTotal;

      await order_items.create(
        {
          orderId: newOrder.id,
          productId: item.productId,
          variantId: item.variantId || null,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          discount: item.discount || 0,
          tax: itemTax,
          total: itemTotal,
          // Store GST details received from frontend
          hsnCode: item.hsnCode || null,
          statutoryGSTRate: item.statutoryGSTRate || null,
          gstRate: item.gstRate || null,
          gstAmount: item.gstAmount || itemTax,
          gstRuleApplied: item.gstRuleApplied || null,
        },
        { transaction },
      );
    }

    // Use the total from payload or calculated orderTotal
    const finalTotal = total || orderTotal - couponDiscount;
    const finalTax = totalTax;

    // Update order with final totals
    await orders.update(
      {
        tax: finalTax,
        total: finalTotal,
      },
      { where: { id: newOrder.id }, transaction },
    );

    // Create Razorpay order
    const rzpOrder = await razorpay.orders.create({
      amount: finalTotal * 100, // in paise
      currency: "INR",
      receipt: `order_rcpt_${newOrder.id}`,
      payment_capture: 1,
    });

    // Create payment record
    const paymentRecord = await payments.create(
      {
        orderId: newOrder.id,
        provider: "razorpay",
        method: paymentMethod,
        amount: finalTotal,
        currency: "INR",
        status: "initiated",
        providerOrderId: rzpOrder.id,
      },
      { transaction },
    );

    await transaction.commit();

    return successResponse(
      statusCode.SUCCESS.CREATED,
      "Payment initiated successfully.",
      {
        orderId: newOrder.id,
        paymentId: paymentRecord.id,
        providerOrderId: rzpOrder.id,
      },
    );
  } catch (err) {
    await transaction.rollback();
    // Fix: properly wrap error in rejectResponse
    throw rejectResponse(
      statusCode.SERVER_ERROR.INTERNAL_SERVER_ERROR,
      err?.message || "Error initiating payment",
    );
  }
};

const placeOrderUser = async (payload) => {
  const transaction = await sequelize.transaction();
  try {
    const {
      orderId,
      paymentInfo, // includes providerPaymentId, providerSignature, providerOrderId
    } = payload;

    // Fetch order + related items
    const existingOrder = await orders.findByPk(orderId, {
      include: [{ model: order_items }],
    });
    if (!existingOrder) {
      return rejectResponse(
        statusCode.CLIENT_ERROR.NOT_FOUND,
        "Order not found!",
      );
    }

    // Verify Razorpay signature
    const body = `${paymentInfo.providerOrderId}|${paymentInfo.providerPaymentId}`;
    const expectedSignature = CryptoJS.HmacSHA256(
      body,
      process.env.RAZORPAY_KEY_SECRET,
    ).toString(CryptoJS.enc.Hex);

    if (expectedSignature !== paymentInfo.providerSignature) {
      return rejectResponse(
        statusCode.CLIENT_ERROR.UNAUTHORIZED,
        "Invalid Signature!",
      );
    }

    if (existingOrder.status === "confirmed") {
      return rejectResponse(
        statusCode.CLIENT_ERROR.BAD_REQUEST,
        "Order already confirmed",
      );
    }

    // Update payment status to success
    await payments.update(
      {
        status: "success",
        providerPaymentId: paymentInfo.providerPaymentId,
        providerSignature: paymentInfo.providerSignature,
      },
      {
        where: { orderId },
        transaction,
      },
    );

    // Reduce inventory for all items
    const items = existingOrder.order_items;

    const itemsWithWarehouse = await Promise.all(
      items.map(async (item) => {
        const variant = await productVariants.findByPk(item.variantId, {
          include: [
            {
              model: inventories,
              attributes: ["id", "warehouseId", "availableStock"],
              include: [
                {
                  model: warehouse,
                  attributes: [
                    "id",
                    "name",
                    "address",
                    "city",
                    "state",
                    "postalCode",
                    "country",
                  ],
                },
              ],
            },
            {
              model: products,
              attributes: [
                "id",
                "title",
                "sku",
                "weight",
                "length",
                "breadth",
                "height",
                "hsnCodeId",
              ],
              include: [
                {
                  model: brands,
                  attributes: ["id", "name", "commission"],
                  include: [
                    {
                      model: vendors,
                      attributes: ["id"], // only vendorId
                      through: { attributes: [] },
                    },
                  ],
                },
              ],
            },
          ],
        });

        if (!variant || !variant.inventory || !variant.inventory.warehouse) {
          throw new Error(`No warehouse found for variant ${item.variantId}`);
        }

        if (variant.inventory.availableStock < item.quantity) {
          throw new Error(
            `Insufficient stock for variant ${item.variantId} in warehouse ${variant.inventory.warehouse.name}`,
          );
        }

        // Reduce stock
        const updatedStock =
          variant.inventory.availableStock - item.quantity >= 0
            ? variant.inventory.availableStock - item.quantity
            : 0;

        await inventories.update(
          { availableStock: updatedStock },
          { where: { id: variant.inventory.id }, transaction },
        );

        return {
          ...item.toJSON(),
          warehouseId: variant.inventory.warehouse.id,
          pickup_location: variant.inventory.warehouse.name,
          productInfo: variant.product,
          // Remove hardcoded tax calculation - use stored value from order item
          tax: parseFloat(item.tax || 0),
          warehouse: variant.inventory.warehouse,
        };
      }),
    );

    // Update order status
    await orders.update(
      { status: "confirmed" },
      { where: { id: orderId }, transaction },
    );

    await order_items.update(
      {
        status: "confirmed",
        vendorStatus: "pending",
      },
      { where: { orderId }, transaction },
    );

    // === Create Financial Ledger Entries ===
    for (const item of itemsWithWarehouse) {
      const product = item.productInfo;

      const sellingPrice = item.unitPrice * item.quantity; // GST inclusive
      const gstCalculation = await calculateGST({
        variantPrice: sellingPrice, // GST-inclusive
        product,
      });

      const basePrice = gstCalculation.basePrice;
      const saleGST = gstCalculation.gstAmount;

      // STEP 2: Marketplace Commission (on base price)
      const commissionRate = product.brand?.commission || 0; // e.g., 30%
      const commissionExclGST = (basePrice * commissionRate) / 100;

      // STEP 3: GST on Commission (18% fixed)
      const COMMISSION_GST_RATE = 18;
      const commissionGST = (commissionExclGST * COMMISSION_GST_RATE) / 100;
      const commissionInclGST = commissionExclGST + commissionGST;

      // STEP 4: TCS @1% of base price
      const TCS_RATE = 1; // 1%
      const tcsAmount = (basePrice * TCS_RATE) / 100;

      const netPayableToVendor = sellingPrice - commissionInclGST - tcsAmount;

      await financialLedger.create(
        {
          orderItemId: item.id,
          brandId: product.brand?.id,
          vendorId: product.brand?.vendors[0]?.id,

          // OLD FIELDS (for backward compatibility)
          totalAmountPaid: sellingPrice,
          itemPrice: item.unitPrice,
          taxes: saleGST,
          commissionRate,
          commissionEarned: commissionInclGST,
          deliveryFee: 0,
          convenienceFee: 0,

          // NEW GST-MARKETPLACE FIELDS
          sellingPrice,
          basePrice,
          saleGST,

          commissionExclGST,
          commissionGST,
          commissionInclGST,

          tcsRate: TCS_RATE,
          tcsAmount,

          netPayableToVendor,
          settlementStatus: "pending",

          // GST snapshot from order item (audit)
          gstRate: gstCalculation.gstRate,
          gstAmount: gstCalculation.gstAmount,
          statutoryGSTRate: gstCalculation.statutoryGSTRate,
          hsnCode: gstCalculation.hsnCode,
        },
        { transaction },
      );
    }

    await transaction.commit();

    const findAddress = await user_addresses.findOne({
      where: { id: existingOrder.shippingAddressId },
      include: [{ model: users, attributes: ["id", "email"] }],
    });

    let charges = {
      convenienceFee: 0,
      convenienceGST: 0,
      platformFee: 0,
      platformGST: 0,
      shipping: 0,
      shippingGST: 0,
      gstTotal: 0, // if needed
    };

    for (const item of itemsWithWarehouse) {
      try {
        const ledger = await financialLedger.findOne({
          where: { orderItemId: item.id },
        });

        // invoice
        const { buffer, invoiceNo } = await generateInvoiceBuffer(
          {
            ...existingOrder.toJSON(),
            address: findAddress,
            seller: {
              name: item?.productInfo?.brand?.name,
              gstin: "",
              address: `${item?.warehouse?.address}, ${item?.warehouse?.city}, ${item?.warehouse?.state}, ${item?.warehouse?.postalCode}, ${item?.warehouse?.country}`,
            },
          },
          [item],
          charges,
          paymentInfo,
          ledger,
        );

        const s3Url = await uploadToS3(
          buffer,
          `${invoiceNo}.pdf`,
          "application/pdf",
          "invoices",
        );

        await order_items.update(
          { invoiceUrl: s3Url },
          { where: { id: item.id } },
        );

        // email
        await sendSESEmail({
          to: findAddress.user.email,
          subject: "Order Confirmed | laFetch",
          htmlBody: orderConfirmationTemplate(
            existingOrder.id,
            item.productInfo.title,
            invoiceNo,
          ),
          attachment: {
            buffer, // PDF buffer from generateInvoiceBuffer
            fileName: `Invoice-${invoiceNo}.pdf`,
            contentType: "application/pdf",
          },
        });
      } catch (err) {
        console.error(
          `Error processing invoice/email for order item ${item.id}:`,
          err.message,
        );
      }
    }

    return successResponse(
      statusCode.SUCCESS.OK,
      "Order placed successfully. Waiting for vendor confirmation.",
      itemsWithWarehouse,
    );
  } catch (err) {
    await transaction.rollback();
    throw rejectResponse(
      statusCode.SERVER_ERROR.INTERNAL_SERVER_ERROR,
      err?.message,
    );
  }
};

const orderHistoryUser = async (params) => {
  try {
    const isUserExist = await users.findOne({
      where: {
        id: params?.userId,
        isActive: true,
      },
    });
    if (!isUserExist) {
      return rejectResponse(
        statusCode.CLIENT_ERROR.NOT_FOUND,
        "User doesn't exist!",
      );
    }

    const userOrders = await order_items.findAll({
      include: [
        {
          model: orders,
          where: { userId: params?.userId },
        },
        {
          model: products,
        },
      ],
      order: [[{ model: orders }, "createdAt", "DESC"]],
    });

    return successResponse(
      statusCode.SUCCESS.OK,
      "Order history fetched successfully!",
      userOrders,
    );
  } catch (err) {
    throw rejectResponse(
      statusCode.SERVER_ERROR.INTERNAL_SERVER_ERROR,
      err?.message,
    );
  }
};

const requestReturnUser = async (body) => {
  try {
    const { orderItemId, userId, reason, addressId, shipRocketId } = body;

    // 1. Check if order item exists and belongs to user
    const orderItem = await order_items.findOne({
      where: { id: orderItemId },
      include: [
        {
          model: orders,
          where: { userId },
          include: [
            {
              model: users,
              attributes: ["email"],
            },
          ],
        },
        {
          model: products,
          include: [
            {
              model: brands,
              attributes: ["name"],
              include: [
                {
                  model: vendors, // assuming your model is named `vendors`
                  attributes: ["id", "businessEmail"],
                },
              ],
            },
          ],
        },
      ],
    });

    if (!orderItem) {
      return rejectResponse(
        statusCode.CLIENT_ERROR.NOT_FOUND,
        "Order item not found or doesn't belong to user!",
      );
    }

    // 2. Ensure order is delivered
    if (orderItem.status !== "delivered") {
      return rejectResponse(
        statusCode.CLIENT_ERROR.BAD_REQUEST,
        "Only delivered orders can be returned!",
      );
    }

    // 3. Create return order entry
    const newReturn = await returnOrders.create({
      orderId: orderItem.orderId,
      orderItemId: orderItem.id,
      reason: reason || null,
      requestedAt: new Date(),
    });

    const findAddress = await user_addresses.findOne({
      where: {
        id: addressId,
      },
      include: [
        {
          model: users,
          attributes: ["id", "email"],
        },
      ],
    });

    const findWarehouse = await inventories.findOne({
      where: {
        variantId: orderItem?.variantId,
      },
      include: [warehouse],
    });

    const loginRes = await authenticateShiprocket();

    if (loginRes) {
      const shiprocketToken = loginRes.token;

      const shiprocketOrderPayload = {
        order_id: shipRocketId,
        order_date: orderItem.createdAt.toISOString().split("T")[0],
        pickup_customer_name: findAddress?.contactName,
        pickup_address: findAddress?.line1,
        pickup_address_2: findAddress?.line2,
        pickup_city: findAddress?.city,
        pickup_state: findAddress?.state,
        pickup_country: findAddress?.country,
        pickup_pincode: findAddress?.postalCode,
        pickup_email: findAddress?.user?.email,
        pickup_phone: findAddress?.contactPhone,
        shipping_customer_name: orderItem?.product?.brand?.name || "laFetch",
        shipping_last_name: "",
        shipping_address: findWarehouse?.warehouse?.address,
        shipping_city: findWarehouse?.warehouse?.city,
        shipping_country: findWarehouse?.warehouse?.country,
        shipping_pincode: findWarehouse?.warehouse?.postalCode,
        shipping_state: findWarehouse?.warehouse?.state,
        shipping_email:
          orderItem?.product?.brand?.vendors[0]?.businessEmail ||
          "admin@la-fetch.com",
        shipping_phone: Number(findWarehouse?.warehouse?.contactNo) || "",
        order_items: [
          {
            sku: orderItem?.product?.sku || "laFetch",
            name: orderItem?.product?.title,
            units: orderItem?.quantity,
            selling_price: orderItem?.product?.basePrice,
            discount: 0,
            qc_enable: false,
            hsn: "",
            brand: "",
            qc_size: "",
          },
        ],
        payment_method: "PREPAID",
        total_discount: "0",
        sub_total: orderItem?.product?.basePrice,
        length: orderItem?.product?.length || 10,
        breadth: orderItem?.product?.breadth || 10,
        height: orderItem?.product?.height || 5,
        weight: orderItem?.product?.weight || 0.5,
      };

      const shiprocketOrderRes = await returnShiprocketOrder(
        shiprocketOrderPayload,
        shiprocketToken,
      );

      if (shiprocketOrderRes) {
        await returnOrders.update(
          {
            shiprocketOrderId: shiprocketOrderRes?.order_id || null,
            shiprocketShipmentId: shiprocketOrderRes?.shipment_id || null,
            shiprocketChannelId: shiprocketOrderRes?.channel_order_id || null,
            status: shiprocketOrderRes?.status,
          },
          { where: { id: newReturn.id } },
        );
        await orderItem.update({
          status: shiprocketOrderRes?.status,
          reason,
          updatedAt: new Date(),
        });

        if (findWarehouse && orderItem?.variantId) {
          const inventoryRecord = await inventories.findOne({
            where: {
              variantId: orderItem.variantId,
              warehouseId: findWarehouse.warehouse.id,
            },
          });

          if (inventoryRecord) {
            const newStock =
              inventoryRecord.availableStock + orderItem.quantity;
            await inventoryRecord.update({
              availableStock: newStock,
              lastSyncedAt: new Date(),
            });
          }
        }
      }

      await sendSESEmail({
        to: orderItem.order.user.email,
        subject: "Your Return Request Has Been Submitted",
        htmlBody: returnRequestedTemplate(
          orderItem.product.title,
          orderItem.id,
          reason,
        ),
      });

      // 4. Send response
      return successResponse(
        statusCode.SUCCESS.CREATED,
        "Return request submitted successfully!",
        shiprocketOrderRes,
      );
    }
  } catch (err) {
    return rejectResponse(
      statusCode.SERVER_ERROR.INTERNAL_SERVER_ERROR,
      err?.response?.data || err?.message,
    );
  }
};

const returnHistoryUser = async (params) => {
  try {
    const { userId } = params;

    const returnRequests = await returnOrders.findAll({
      include: [
        {
          model: orders,
          required: true,
          where: { userId }, // only this user's orders
          attributes: ["id", "status", "orderedAt", "deliveredAt"],
        },
        {
          model: order_items,
          required: true,
          attributes: ["id", "productId", "variantId", "quantity", "total"],
          include: [
            {
              model: products,
            },
          ],
        },
      ],
      order: [["requestedAt", "DESC"]],
    });

    return successResponse(
      statusCode.SUCCESS.OK,
      "User return requests fetched successfully!",
      returnRequests,
    );
  } catch (err) {
    return rejectResponse(
      statusCode.SERVER_ERROR.INTERNAL_SERVER_ERROR,
      err?.message,
    );
  }
};

const requestExchangeUser = async (body) => {
  try {
    const { orderItemId, userId, newVariantId, reason } = body;

    // if order item exists & belongs to user
    const orderItem = await order_items.findOne({
      where: { id: orderItemId },
      include: [
        {
          model: orders,
          required: true,
          where: { userId },
          include: [
            {
              model: users,
              attributes: ["id", "fullName", "email", "phone"],
            },
            {
              model: user_addresses,
            },
          ],
        },
        {
          model: products,
        },
      ],
    });

    if (!orderItem) {
      return rejectResponse(
        statusCode.CLIENT_ERROR.NOT_FOUND,
        "Order item not found or doesn't belong to this user!",
      );
    }

    if (orderItem.status !== "delivered") {
      return rejectResponse(
        statusCode.CLIENT_ERROR.BAD_REQUEST,
        "Exchange can only be requested for delivered orders!",
      );
    }

    const newExchange = await exchangeOrders.create({
      orderId: orderItem.orderId,
      orderItemId: orderItem.id,
      oldVariantId: orderItem.variantId,
      newVariantId,
      reason: returnReason[reason] || "Size issue",
      status: "requested",
      requestedAt: new Date(),
      // newOrderId will be filled once replacement order is placed
    });
    await orderItem.update({
      status: "requested",
      reason,
      updatedAt: new Date(),
    });

    const findOldProductWarehouse = await productVariants.findByPk(
      orderItem.variantId,
      {
        include: [
          {
            model: inventories,
            attributes: ["id", "warehouseId"],
            include: [
              {
                model: warehouse,
                attributes: ["id", "shiprocketWhId", "name"],
              },
            ],
          },
        ],
      },
    );

    const findNewProductWarehouse = await productVariants.findByPk(
      newVariantId,
      {
        include: [
          {
            model: inventories,
            attributes: ["id", "warehouseId"],
            include: [
              {
                model: warehouse,
                attributes: ["id", "shiprocketWhId", "name"],
              },
            ],
          },
          {
            model: products,
            attributes: [
              "id",
              "title",
              "basePrice",
              "sku",
              "length",
              "breadth",
              "height",
              "weight",
            ],
          },
        ],
      },
    );

    const loginRes = await authenticateShiprocket();
    if (loginRes) {
      const shiprocketToken = loginRes.token;

      const channelID =
        await fetchIntegratedShiprocketChannels(shiprocketToken);

      const shiprocketExchangePayload = {
        order_items: [
          {
            name: findNewProductWarehouse?.product?.title,
            selling_price: findNewProductWarehouse?.product?.basePrice,
            units: "1",
            sku: findNewProductWarehouse?.sku || "laFetch",
            exchange_item_id: orderItem?.order?.id,
            exchange_item_name: orderItem?.product?.title,
            exchange_item_sku: orderItem?.product?.sku || "laFetch",
            qc_enable: true,
            qc_product_name: orderItem?.product?.title,
            qc_product_image: "",
            qc_used_check: "1",
            qc_sealtag_check: "1",
            qc_brand_box: "1",
            qc_check_damaged_product: "yes",
          },
        ],
        buyer_pickup_first_name: orderItem?.order?.user?.fullName,
        buyer_pickup_email: orderItem?.order?.user?.email,
        buyer_pickup_address: orderItem?.order?.user_address?.line1,
        buyer_pickup_address_2: orderItem?.order?.user_address?.line2,
        buyer_pickup_city: orderItem?.order?.user_address?.city,
        buyer_pickup_state: orderItem?.order?.user_address?.state,
        buyer_pickup_country: orderItem?.order?.user_address?.country,
        buyer_pickup_phone: orderItem?.order?.user_address?.contactPhone,
        buyer_pickup_pincode: orderItem?.order?.user_address?.postalCode,
        buyer_shipping_first_name: orderItem?.order?.user?.fullName,
        buyer_shipping_email: orderItem?.order?.user?.email,
        buyer_shipping_address: orderItem?.order?.user_address?.line1,
        buyer_shipping_address_2: orderItem?.order?.user_address?.line2,
        buyer_shipping_city: orderItem?.order?.user_address?.city,
        buyer_shipping_state: orderItem?.order?.user_address?.state,
        buyer_shipping_country: orderItem?.order?.user_address?.country,
        buyer_shipping_phone: orderItem?.order?.user_address?.contactPhone,
        buyer_shipping_pincode: orderItem?.order?.user_address?.postalCode,
        seller_pickup_location_id:
          findOldProductWarehouse?.inventory?.warehouse?.shiprocketWhId,
        seller_shipping_location_id:
          findNewProductWarehouse?.inventory?.warehouse?.shiprocketWhId,
        exchange_order_id: generateOrderID("EXCHANGE"),
        return_order_id: generateOrderID("RETURN"),
        payment_method: "prepaid",
        order_date: orderItem?.order?.createdAt,
        channel_id: channelID,
        existing_order_id: "",
        return_reason: reason,
        sub_total: orderItem?.total,
        shipping_charges: "",
        giftwrap_charges: "",
        total_discount: "",
        transaction_charges: "",
        exchange_length: findNewProductWarehouse?.product?.length || 10,
        exchange_breadth: findNewProductWarehouse?.product?.breadth || 10,
        exchange_height: findNewProductWarehouse?.product?.height || 5,
        exchange_weight: findNewProductWarehouse?.product?.weight || 0.5,
        return_length: orderItem?.product?.length || 10,
        return_breadth: orderItem?.product?.breadth || 10,
        return_height: orderItem?.product?.height || 5,
        return_weight: orderItem?.product?.weight || 0.5,
        qc_check: "true",
      };

      const shiprocketOrderRes = await excahngeShiprocketOrder(
        shiprocketExchangePayload,
        shiprocketToken,
      );
      if (shiprocketOrderRes) {
        await exchangeOrders.update(
          {
            shiprocketOrderId:
              shiprocketOrderRes?.data?.forward_orders?.order_id || null,
            shiprocketShipmentId:
              shiprocketOrderRes?.data?.forward_orders?.shipment_id || null,
            shiprocketAwbCode:
              shiprocketOrderRes?.data?.forward_orders?.awb_code || null,
            shiprocketChannelId: channelID || null,
          },
          { where: { id: newExchange.id } },
        );

        if (findOldProductWarehouse && findNewProductWarehouse) {
          const oldWarehouseId =
            findOldProductWarehouse?.inventory?.warehouse?.id || null;
          const newWarehouseId =
            findNewProductWarehouse?.inventory?.warehouse?.id || null;

          const oldInventory = await inventories.findOne({
            where: {
              variantId: orderItem.variantId,
              warehouseId: oldWarehouseId,
            },
          });

          if (oldInventory) {
            const restockedQty =
              oldInventory.availableStock + orderItem.quantity;
            await oldInventory.update({
              availableStock: restockedQty,
              lastSyncedAt: new Date(),
            });
          }

          // Subtract stock from the new variant (the one being shipped)
          const newInventory = await inventories.findOne({
            where: {
              variantId: newVariantId,
              warehouseId: newWarehouseId,
            },
          });

          if (newInventory) {
            const deductedQty = Math.max(
              0,
              newInventory.availableStock - orderItem.quantity,
            );
            await newInventory.update({
              availableStock: deductedQty,
              lastSyncedAt: new Date(),
            });
          }
        }

        await sendSESEmail({
          to: orderItem.order.user.email,
          subject: "Your Exchange Request is Received",
          htmlBody: exchangeRequestTemplate(
            orderItem.product.title,
            orderItem.id,
            findOldProductWarehouse.title,
            findNewProductWarehouse.title,
          ),
        });

        return successResponse(
          statusCode.SUCCESS.CREATED,
          "Exchange request submitted successfully!",
          shiprocketOrderRes,
        );
      }
    }
  } catch (err) {
    return rejectResponse(
      statusCode.SERVER_ERROR.INTERNAL_SERVER_ERROR,
      err?.response?.data,
    );
  }
};

const exchangeHistoryUser = async (params) => {
  try {
    const { userId } = params;

    const history = await exchangeOrders.findAll({
      include: [
        {
          model: order_items,
          include: [
            {
              model: orders,
              where: { userId }, // ensure belongs to user
              attributes: ["id", "status", "orderedAt", "deliveredAt"],
            },
            {
              model: products,
            },
          ],
        },
      ],
      order: [["requestedAt", "DESC"]],
    });

    return successResponse(
      statusCode.SUCCESS.OK,
      "Exchange history fetched successfully!",
      history,
    );
  } catch (err) {
    return rejectResponse(
      statusCode.SERVER_ERROR.INTERNAL_SERVER_ERROR,
      err?.message,
    );
  }
};

const requestCancelUser = async (body) => {
  try {
    const { orderItemId, userId, reason, shipRocketId } = body;

    const orderItem = await order_items.findOne({
      where: { id: orderItemId },
      include: [
        {
          model: orders,
          required: true,
          where: { userId },
          include: [
            {
              model: users,
              attributes: ["email"],
            },
          ],
        },
        {
          model: products,
          attributes: ["title"],
        },
      ],
    });

    if (!orderItem) {
      return rejectResponse(
        statusCode.CLIENT_ERROR.NOT_FOUND,
        "Order item not found or doesn't belong to this user!",
      );
    }

    if (["placed", "confirmed"].includes(orderItem.status)) {
      await orderItem.update({
        status: "cancelled",
        cancelledAt: new Date(),
        reason,
      });

      const inventoryRecord = await inventories.findOne({
        where: {
          variantId: orderItem.variantId,
          warehouseId: orderItem.warehouseId,
        },
      });

      if (inventoryRecord) {
        const newStock = inventoryRecord.availableStock + orderItem.quantity;

        await inventories.update(
          { availableStock: newStock },
          { where: { id: inventoryRecord.id } },
        );
      }

      if (shipRocketId) {
        const loginRes = await authenticateShiprocket();
        if (loginRes) {
          const shiprocketToken = loginRes.token;
          const cancelPayload = {
            ids: [shipRocketId],
          };

          await cancelShiprocketOrder(cancelPayload, shiprocketToken);
        }
      }

      const findPayment = await payments.findOne({
        where: { orderId: orderItem.order.id },
      });

      if (findPayment && findPayment?.providerPaymentId) {
        const paymentDetails = await razorpay.payments.fetch(
          findPayment.providerPaymentId,
        );

        if (paymentDetails.status === "captured") {
          const refund = await razorpay.payments.refund(
            findPayment.providerPaymentId,
            {
              amount: paymentDetails.amount, // full refund
              // speed: "optimum",
            },
          );

          const userEmail = orderItem.order.user.email;

          await sendSESEmail({
            to: userEmail,
            subject: "Your Order Has Been Cancelled",
            htmlBody: orderCancelledTemplate(
              orderItem.product?.title,
              orderItem.id,
              reason,
            ),
          });

          return successResponse(
            statusCode.SUCCESS.OK,
            "Order cancelled successfully!",
            orderItem.order,
          );
        } else {
          return rejectResponse(
            statusCode.CLIENT_ERROR.BAD_REQUEST,
            "Payment not captured yet, refund not possible.",
          );
        }
      } else {
        return rejectResponse(
          statusCode.CLIENT_ERROR.BAD_REQUEST,
          "No valid providerPaymentId found for this order.",
        );
      }
    } else {
      return rejectResponse(
        statusCode.CLIENT_ERROR.BAD_REQUEST,
        "Cancel can only be requested for placed or confirmed orders!",
      );
    }
  } catch (err) {
    return rejectResponse(
      statusCode.SERVER_ERROR.INTERNAL_SERVER_ERROR,
      err?.response?.data?.error?.description ||
        err?.response?.data ||
        err?.message ||
        "Unexpected error during order cancellation.",
    );
  }
};

const orderHistoryAdminUser = async (query, vendorId) => {
  try {
    let result;
    const productInclude = vendorId
      ? vendorProductFilter(vendorId)
      : { model: products };
    if (query?.order === "returned") {
      // All return orders
      result = await returnOrders.findAll({
        include: [
          {
            model: orders,
            required: true,
            attributes: ["id", "userId", "orderedAt"],
            include: [
              {
                model: users,
                attributes: ["id", "fullName", "email", "phone"],
              },
              {
                model: payments,
              },
            ],
          },
          {
            model: order_items,
            required: true,
            attributes: ["id", "productId", "variantId", "quantity", "total"],
            include: [productInclude], // ALWAYS ARRAY HERE
          },
        ],
        order: [["requestedAt", "DESC"]],
      });
    } else if (query?.order === "exchange") {
      // All exchange orders
      result = await exchangeOrders.findAll({
        include: [
          {
            model: order_items,
            include: [
              {
                model: orders,
                attributes: ["id", "userId", "orderedAt"],
                include: [
                  {
                    model: users,
                    attributes: ["id", "fullName", "email", "phone"],
                  },
                ],
              },
              productInclude, // NOT conditional inline
            ],
          },
        ],
        order: [["requestedAt", "DESC"]],
      });
    } else {
      result = await order_items.findAll({
        where: {
          status: query?.order,
        },
        include: [
          {
            model: orders,
            include: [
              {
                model: users,
                attributes: ["id", "fullName", "email", "phone"],
              },
              {
                model: payments,
              },
            ],
          },
          {
            model: financialLedger,
            attributes: [
              "id",
              "totalAmountPaid",
              "saleGST",
              "gstRate",
              "gstAmount",
              "hsnCode",
            ],
            required: false,
          },
          productInclude,
        ],
        order: [["createdAt", "DESC"]],
      });
    }

    return successResponse(
      statusCode.SUCCESS.OK,
      "Order history fetched successfully!",
      result,
    );
  } catch (err) {
    throw rejectResponse(
      statusCode.SERVER_ERROR.INTERNAL_SERVER_ERROR,
      err?.message,
    );
  }
};

const viewOrderHistoryUser = async (params) => {
  try {
    const { orderItemId } = params;

    if (!orderItemId) {
      return rejectResponse(
        statusCode.CLIENT_ERROR.BAD_REQUEST,
        "Order item ID is required",
      );
    }

    const orderItem = await order_items.findOne({
      where: { id: orderItemId },
      include: [
        {
          model: orders,
          required: true,
          include: [
            {
              model: user_addresses,
              as: "user_address", // only if alias used
              required: true,
            },
          ],
        },
        {
          model: products,
          required: true,
        },
      ],
    });

    if (!orderItem) {
      return rejectResponse(
        statusCode.CLIENT_ERROR.NOT_FOUND,
        "Order item not found",
      );
    }

    return successResponse(
      statusCode.SUCCESS.OK,
      "Order details fetched successfully!",
      orderItem,
    );
  } catch (err) {
    throw rejectResponse(
      statusCode.SERVER_ERROR.INTERNAL_SERVER_ERROR,
      err?.message,
    );
  }
};

const checkServiceAvailabilityUser = async (body) => {
  try {
    let payload = `?delivery_postcode=${body?.deliveryPostalCode}&cod=0&order_type=forward`;

    const findWarehouse = await productVariants.findByPk(body.variantId, {
      include: [
        {
          model: inventories,
          attributes: ["id", "warehouseId"],
          include: [
            {
              model: warehouse,
              attributes: ["id", "postalCode"],
            },
          ],
        },
        {
          model: products,
          attributes: ["id", "weight"],
        },
      ],
    });
    if (findWarehouse) {
      const pickupPostcode = findWarehouse.inventory.warehouse?.postalCode;
      const productWeight = findWarehouse.product?.weight || 0.5;
      if (pickupPostcode) {
        payload += `&pickup_postcode=${pickupPostcode}`;
      }
      if (productWeight) {
        payload += `&weight=${productWeight}`;
      }
    }

    const loginRes = await authenticateShiprocket();
    if (loginRes) {
      const shiprocketToken = loginRes.token;

      const result = await checkShiprocketServiceAvailability(
        payload,
        shiprocketToken,
      );

      const isDeliverable = result.data.available_courier_companies.length > 0;

      if (isDeliverable) {
        const fastestCourier = result.data.available_courier_companies.sort(
          (a, b) => a.etd_hours - b.etd_hours,
        )[0];
        return successResponse(
          statusCode.SUCCESS.OK,
          "Order history fetched successfully!",
          {
            courier: fastestCourier.courier_name,
            estimatedDate: fastestCourier.etd,
            estimatedDays: fastestCourier.estimated_delivery_days,
          },
        );
      } else {
        return rejectResponse(
          statusCode.CLIENT_ERROR.UNPROCESSABLE_ENTITY,
          "Product is not deliverable to the specified location.",
        );
      }
    }
  } catch (err) {
    throw rejectResponse(
      statusCode.SERVER_ERROR.INTERNAL_SERVER_ERROR,
      err?.response?.data,
    );
  }
};

const getFinancialLedgersUser = async () => {
  try {
    const result = await financialLedger.findAll({
      include: [
        {
          model: order_items,

          include: [
            {
              model: orders,
            },
          ],
        },
        {
          model: vendors,
          attributes: ["id", "businessEmail"],
          include: [
            { model: users, attributes: ["fullName", "email", "phone"] },
          ],
        },
        {
          model: brands,
          attributes: ["name"],
        },
      ],
      order: [["id", "DESC"]],
    });

    return successResponse(
      statusCode.SUCCESS.OK,
      "Financial ledgers fetched successfully!",
      result,
    );
  } catch (err) {
    throw rejectResponse(
      statusCode.SERVER_ERROR.INTERNAL_SERVER_ERROR,
      err?.message,
    );
  }
};

const getSettlementsUser = async () => {
  try {
    const result = await settlements.findAll();

    return successResponse(
      statusCode.SUCCESS.OK,
      "settlements fetched successfully!",
      result,
    );
  } catch (err) {
    throw rejectResponse(
      statusCode.SERVER_ERROR.INTERNAL_SERVER_ERROR,
      err?.message,
    );
  }
};

async function updateTrackingForOrderItem(item) {
  try {
    const loginRes = await authenticateShiprocket();

    const shipmentId = item.shiprocketShipmentId;

    const response = await axios.get(
      `https://apiv2.shiprocket.in/v1/external/courier/track/shipment/${shipmentId}`,
      {
        headers: {
          Authorization: `Bearer ${loginRes.token}`,
        },
      },
    );

    const trackingData = response.data?.tracking_data;

    if (!trackingData) {
      console.log(`No tracking data for shipment ${shipmentId}`);
      return;
    }

    // Extract data
    const awb = trackingData.shipment_track?.[0]?.awb_code || null;
    const courierName = trackingData.shipment_track?.[0]?.courier_name || null;
    const shipmentStatus = trackingData.shipment_status || null;
    const status = trackingData.shipment_track[0]?.current_status || null;
    const trackURL = trackingData.track_url || null;

    // Update DB
    await item.update({
      shiprocketAwbCode: awb,
      shiprocketCourierName: courierName,
      shiprocketShipmentStatus: shipmentStatus,
      status,
      trackURL,
    });

    console.log(`Updated shipment ${shipmentId}`);
  } catch (err) {
    console.error(
      `Error updating shipment ${item.shiprocketShipmentId}:`,
      err.response?.data || err.message,
    );
  }
}

const orderAcceptUser = async (params, query) => {
  try {
    const { orderItemId } = params;
    const { decision } = query;

    if (decision !== "accept") {
      return rejectResponse(
        statusCode.CLIENT_ERROR.BAD_REQUEST,
        "Only accept action allowed here",
      );
    }

    const item = await order_items.findByPk(orderItemId, {
      include: [
        {
          model: products,
          include: [{ model: brands }],
        },
        {
          model: orders,
          include: [{ model: user_addresses, include: [users] }],
        },
        {
          model: productVariants,
          include: [
            {
              model: inventories,
              include: [warehouse],
            },
          ],
        },
      ],
    });

    if (!item) {
      return rejectResponse(
        statusCode.CLIENT_ERROR.NOT_FOUND,
        "Order item not found",
      );
    }

    if (item.vendorStatus !== "pending") {
      return rejectResponse(
        statusCode.CLIENT_ERROR.BAD_REQUEST,
        "Shipment already created",
      );
    }

    // Build Shiprocket payload
    const shiprocketPayload = {
      order_id: `ORDER-${item.orderId}-${item.variantId}`,
      order_date: new Date().toISOString().slice(0, 19).replace("T", " "),
      pickup_location: item.product_variant.inventory.warehouse.name,
      comment: "LaFetch Order",

      billing_customer_name: item.order.user_address.contactName,
      billing_last_name: "",
      billing_address: item.order.user_address.line1,
      billing_address_2: item.order.user_address.line2,
      billing_city: item.order.user_address.city,
      billing_pincode: item.order.user_address.postalCode,
      billing_state: item.order.user_address.state,
      billing_country: item.order.user_address.country,
      billing_email: item.order.user_address.user.email,
      billing_phone: item.order.user_address.contactPhone,
      shipping_is_billing: true,
      order_items: [
        {
          name: item.product.title,
          sku: item.product.sku || "laFetch",
          units: item.quantity,
          selling_price: item.unitPrice,
          tax: item.tax || 0,
          hsn: item.hsnCode || "",
        },
      ],

      payment_method: item.order.paymentMethod === "cod" ? "COD" : "Prepaid",

      sub_total: item.order.total,
      weight: item.product.weight || 0.5,
      length: item.product.length || 10,
      breadth: item.product.breadth || 10,
      height: item.product.height || 5,
    };

    // Create shipment
    const loginRes = await authenticateShiprocket();
    if (!loginRes) {
      return rejectResponse(
        statusCode.SERVER_ERROR.BAD_GATEWAY,
        "Shiprocket authentication failed",
      );
    }

    const shiprocketRes = await placeShiprocket(
      shiprocketPayload,
      loginRes.token,
    );

    // Save shipment IDs
    await order_items.update(
      {
        vendorStatus: "accepted",
        shiprocketOrderId: shiprocketRes.order_id,
        shiprocketShipmentId: shiprocketRes.shipment_id,
      },
      { where: { id: orderItemId } },
    );

    return successResponse(
      statusCode.SUCCESS.OK,
      "Shipment created successfully",
    );
  } catch (err) {
    return rejectResponse(
      statusCode.SERVER_ERROR.BAD_GATEWAY,
      err?.response?.data || err?.message || err,
    );
  }
};

const printManifestUser = async (params) => {
  try {
    const { shipRocketId } = params;
    if (shipRocketId) {
      const loginRes = await authenticateShiprocket();
      if (loginRes) {
        const shiprocketToken = loginRes.token;
        const payload = {
          order_ids: [shipRocketId],
        };

        const manifestUrl = await printOrderManifest(payload, shiprocketToken);

        if (!manifestUrl) {
          return rejectResponse(
            statusCode.SERVER_ERROR.BAD_GATEWAY,
            "Manifest URL not returned from Shiprocket",
          );
        }
        return successResponse(
          statusCode.SUCCESS.OK,
          "Shipment manifest printed successfully",
          { manifest_url: manifestUrl },
        );
      }
    }
  } catch (err) {
    return rejectResponse(
      statusCode.SERVER_ERROR.BAD_GATEWAY,
      err?.response?.data || err?.message || err,
    );
  }
};

module.exports = {
  placeOrderUser,
  orderHistoryUser,
  requestReturnUser,
  returnHistoryUser,
  requestExchangeUser,
  exchangeHistoryUser,
  requestCancelUser,
  orderHistoryAdminUser,
  viewOrderHistoryUser,
  getFinancialLedgersUser,
  getSettlementsUser,
  checkServiceAvailabilityUser,
  initiatePaymentUser,
  updateTrackingForOrderItem,
  orderAcceptUser,
  printManifestUser,
};
