const {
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
  orderAcceptUser,
  printManifestUser,
} = require("../services/orderMngServices");

const initiatePayment = async (req, res) => {
  try {
    const body = req.body;
    const result = await initiatePaymentUser(body);
    res.status(result.status).json(result);
  } catch (err) {
    res.status(err?.status).json(err);
  }
};

const placeOrder = async (req, res) => {
  try {
    const body = req.body;
    const result = await placeOrderUser(body);
    res.status(result.status).json(result);
  } catch (err) {
    res.status(err?.status).json(err);
  }
};

const orderHistory = async (req, res) => {
  try {
    const params = req.params;
    const result = await orderHistoryUser(params);
    res.status(result.status).json(result);
  } catch (err) {
    res.status(err?.status).json(err);
  }
};

const requestReturn = async (req, res) => {
  try {
    const body = req.body;
    const result = await requestReturnUser(body);
    res.status(result.status).json(result);
  } catch (err) {
    res.status(err?.status).json(err);
  }
};

const returnHistory = async (req, res) => {
  try {
    const params = req.params;
    const result = await returnHistoryUser(params);
    res.status(result.status).json(result);
  } catch (err) {
    res.status(err?.status).json(err);
  }
};

const requestExchange = async (req, res) => {
  try {
    const body = req.body;
    const result = await requestExchangeUser(body);
    res.status(result.status).json(result);
  } catch (err) {
    res.status(err?.status).json(err);
  }
};

const exchangeHistory = async (req, res) => {
  try {
    const params = req.params;
    const result = await exchangeHistoryUser(params);
    res.status(result.status).json(result);
  } catch (err) {
    res.status(err?.status).json(err);
  }
};

const requestCancel = async (req, res) => {
  try {
    const body = req.body;
    const result = await requestCancelUser(body);
    res.status(result.status).json(result);
  } catch (err) {
    res.status(err?.status).json(err);
  }
};

const orderHistoryAdmin = async (req, res) => {
  try {
    const vendorID = req.user?.vendorID;
    const query = req.query;
    const result = await orderHistoryAdminUser(query, vendorID);
    res.status(result.status).json(result);
  } catch (err) {
    res.status(err?.status).json(err);
  }
};

const viewOrderHistory = async (req, res) => {
  try {
    const params = req.params;
    const result = await viewOrderHistoryUser(params);
    res.status(result.status).json(result);
  } catch (err) {
    res.status(err?.status).json(err);
  }
};

const checkServiceAvailability = async (req, res) => {
  try {
    const body = req.body;
    const result = await checkServiceAvailabilityUser(body);
    res.status(result.status).json(result);
  } catch (err) {
    res.status(err?.status).json(err);
  }
};

const getFinancialLedgers = async (req, res) => {
  try {
    const result = await getFinancialLedgersUser();
    res.status(result.status).json(result);
  } catch (err) {
    res.status(err?.status).json(err);
  }
};

const getSettlements = async (req, res) => {
  try {
    const result = await getSettlementsUser();
    res.status(result.status).json(result);
  } catch (err) {
    res.status(err?.status).json(err);
  }
};

const orderAccept = async (req, res) => {
  try {
    const params = req.params;
    const result = await orderAcceptUser(params, req.query);
    res.status(result.status).json(result);
  } catch (err) {
    res.status(err?.status).json(err);
  }
};

const printManifest = async (req, res) => {
  try {
    const params = req.params;
    const result = await printManifestUser(params);
    res.status(result.status).json(result);
  } catch (err) {
    res.status(err?.status).json(err);
  }
};

const shiprocketWebhookHandler = async (req, res) => {
  try {
    const token = req.headers["x-api-key"];

    // Verify token
    if (token !== process.env.SHIPROCKET_WEBHOOK_TOKEN) {
      return res.status(401).json({ message: "Invalid webhook token" });
    }

    const payload = req.body;

    console.log("Webhook Received:", payload);

    // const shipmentId = payload?.shipment_id;
    // const awb = payload?.awb;
    // const courierName = payload?.courier_name;
    // const shipmentStatus = payload?.current_status;
    // const trackURL = payload?.tracking_url;

    // if (!shipmentId) {
    //   return res.status(200).json({ message: "No shipment id" });
    // }

    // const items = await order_items.findAll({
    //   where: { shiprocketShipmentId: shipmentId },
    // });

    // for (const item of items) {
    //   await item.update({
    //     shiprocketAwbCode: awb,
    //     shiprocketCourierName: courierName,
    //     shiprocketShipmentStatus: shipmentStatus,
    //     status: shipmentStatus,
    //     trackURL,
    //   });
    // }

    // return res.status(200).json({ success: true });
  } catch (err) {
    console.error("Webhook Error:", err);
    return res.status(500).json({ error: "Webhook failed" });
  }
};


module.exports = {
  initiatePayment,
  placeOrder,
  orderHistory,
  requestReturn,
  returnHistory,
  requestExchange,
  exchangeHistory,
  requestCancel,
  orderHistoryAdmin,
  viewOrderHistory,
  getFinancialLedgers,
  getSettlements,
  checkServiceAvailability,
  orderAccept,
  printManifest,
  shiprocketWebhookHandler
};
