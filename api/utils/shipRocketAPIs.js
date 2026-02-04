const { default: axios } = require("axios");

// Authenticate with Shiprocket
const SHIPROCKET_BASE_URL = process.env.SHIPROCKET_BASE_URL;
const SHIPROCKET_EMAIL = process.env.SHIPROCKET_EMAIL;
const SHIPROCKET_PAAS = process.env.SHIPROCKET_PASSWORD;

const authenticateShiprocket = async () => {
  const { data: loginRes } = await axios.post(
    `${SHIPROCKET_BASE_URL}/auth/login`,
    {
      email: SHIPROCKET_EMAIL,
      password: SHIPROCKET_PAAS,
    },
  );

  return loginRes;
};

const placeShiprocket = async (shiprocketOrderPayload, shiprocketToken) => {
  const { data: shiprocketOrderRes } = await axios.post(
    `${SHIPROCKET_BASE_URL}/orders/create/adhoc`,
    shiprocketOrderPayload,
    {
      headers: {
        Authorization: `Bearer ${shiprocketToken}`,
        "Content-Type": "application/json",
      },
    },
  );
  return shiprocketOrderRes;
};

const cancelShiprocketOrder = async (cancelPayload, shiprocketToken) => {
  const { data: shiprocketOrderRes } = await axios.post(
    `${SHIPROCKET_BASE_URL}/orders/cancel`,
    cancelPayload,
    {
      headers: {
        Authorization: `Bearer ${shiprocketToken}`,
        "Content-Type": "application/json",
      },
    },
  );
  return shiprocketOrderRes;
};

const returnShiprocketOrder = async (
  shiprocketOrderPayload,
  shiprocketToken,
) => {
  const { data: shiprocketOrderRes } = await axios.post(
    `${SHIPROCKET_BASE_URL}/orders/create/return`,
    shiprocketOrderPayload,
    {
      headers: {
        Authorization: `Bearer ${shiprocketToken}`,
        "Content-Type": "application/json",
      },
    },
  );
  return shiprocketOrderRes;
};

const checkShiprocketServiceAvailability = async (
  shiprocketOrderPayload,
  shiprocketToken,
) => {
  const { data: shiprocketOrderRes } = await axios.get(
    `${SHIPROCKET_BASE_URL}/courier/serviceability/${shiprocketOrderPayload}`,
    {
      headers: {
        Authorization: `Bearer ${shiprocketToken}`,
        "Content-Type": "application/json",
      },
    },
  );

  return shiprocketOrderRes;
};

const fetchIntegratedShiprocketChannels = async (shiprocketToken) => {
  const { data: shiprocketOrderRes } = await axios.get(
    `${SHIPROCKET_BASE_URL}/channels`,
    {
      headers: {
        Authorization: `Bearer ${shiprocketToken}`,
        "Content-Type": "application/json",
      },
    },
  );

  if (shiprocketOrderRes?.data.length) {
    return shiprocketOrderRes?.data[0]?.id;
  }
};

const excahngeShiprocketOrder = async (
  shiprocketOrderPayload,
  shiprocketToken,
) => {
  const { data: shiprocketOrderRes } = await axios.post(
    `${SHIPROCKET_BASE_URL}/orders/create/exchange`,
    shiprocketOrderPayload,
    {
      headers: {
        Authorization: `Bearer ${shiprocketToken}`,
        "Content-Type": "application/json",
      },
    },
  );
  return shiprocketOrderRes;
};

const fetchAllPickupLocations = async (shiprocketToken) => {
  const { data: shiprocketOrderRes } = await axios.get(
    `${SHIPROCKET_BASE_URL}/settings/company/pickup`,
    {
      headers: {
        Authorization: `Bearer ${shiprocketToken}`,
        "Content-Type": "application/json",
      },
    },
  );

  return shiprocketOrderRes;
};

const printOrderManifest = async (shiprocketOrderPayload, shiprocketToken) => {
  try {
    const { data } = await axios.post(
      `${SHIPROCKET_BASE_URL}/manifests/print`,
      shiprocketOrderPayload,
      {
        headers: {
          Authorization: `Bearer ${shiprocketToken}`,
          "Content-Type": "application/json",
        },
      },
    );

    // Only return manifest URL
    if (data?.manifest_url) {
      return data.manifest_url;
    }

    throw new Error("Manifest URL not found in Shiprocket response");
  } catch (err) {
    console.error("Error printing manifest:", err.message);
    throw err;
  }
};

module.exports = {
  authenticateShiprocket,
  placeShiprocket,
  cancelShiprocketOrder,
  returnShiprocketOrder,
  checkShiprocketServiceAvailability,
  fetchIntegratedShiprocketChannels,
  excahngeShiprocketOrder,
  fetchAllPickupLocations,
  printOrderManifest,
};
