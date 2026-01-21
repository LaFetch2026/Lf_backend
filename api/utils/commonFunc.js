const jwt = require("jsonwebtoken");
const CryptoJS = require("crypto-js");
const fs = require("fs");
const path = require("path");
const { GoogleAuth } = require("google-auth-library");
const { scopes } = require("./dataUtils");
const serviceAccountPath = path.join(
  __dirname,
  "../../public/la-fetch-3b250-firebase-adminsdk-sf4o8-de007eed09.json",
);

const serviceAccount = JSON.parse(fs.readFileSync(serviceAccountPath, "utf-8"));
const {
  SESClient,
  SendEmailCommand,
  SendRawEmailCommand,
} = require("@aws-sdk/client-ses");
const sesClient = new SESClient({ region: process.env.AWS_REGION });
const products = require("../models/productsModel");

// Function to get random number
const getRandomNumber = (start, end) => {
  try {
    const randomNumber = Math.floor(Math.random() * (end - start + 1)) + start;
    return randomNumber;
  } catch (error) {
    throw error;
  }
};

const generateToken = (data, expiresIn) => {
  const options = expiresIn ? { expiresIn } : {};
  const token = jwt.sign(data, process.env.TOKEN_SECRET, options);
  return token;
};

const verifyToken = (token) => {
  try {
    const decoded = jwt.verify(token, process.env.TOKEN_SECRET);
    return decoded;
  } catch (error) {
    throw error;
  }
};

const encryptText = (text) => {
  const ciphertext = CryptoJS.AES.encrypt(
    text,
    process.env.CRYPT_SECRET,
  ).toString();
  return ciphertext;
};

const decryptText = (ciphertext) => {
  const bytes = CryptoJS.AES.decrypt(ciphertext, process.env.CRYPT_SECRET);
  const originalText = bytes.toString(CryptoJS.enc.Utf8);
  return originalText;
};

const generatePassword = (length = 10) => {
  const chars =
    "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789@#";
  let password = "";
  for (let i = 0; i < length; i++) {
    password += chars[Math.floor(Math.random() * chars.length)];
  }
  return password;
};

const getAccessToken = async () => {
  const auth = new GoogleAuth({
    credentials: serviceAccount,
    scopes: [scopes],
  });
  const client = await auth.getClient();
  const accessTokenResponse = await client.getAccessToken();
  return accessTokenResponse.token;
};

const sendPushNotification = async (token, title, body, image, data = {}) => {
  try {
    const accessToken = await getAccessToken();
    const projectId = process.env.FB_PROJECT_ID;

    const url = `https://fcm.googleapis.com/v1/projects/${projectId}/messages:send`;

    const payload = {
      message: {
        token,
        notification: {
          title,
          body,
          image,
        },
        data,
      },
    };

    const response = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });
    const result = await response.json();
    return result;
  } catch (err) {
    return err;
  }
};

const generateOrderID = (type = "RETURN") => {
  const prefix = type === "EXCHANGE" ? "EX" : "R";
  const randomNum = Math.floor(100000 + Math.random() * 900000);
  const uniqueSuffix = Date.now().toString().slice(-4);
  return `${prefix}_LF${uniqueSuffix}${randomNum}`;
};

const sendSESEmail = async ({
  to,
  subject,
  htmlBody,
  textBody = "",
  attachment,
}) => {
  try {
    // without attachment
    if (!attachment) {
      const params = {
        Source: process.env.FROM_EMAIL,
        Destination: {
          ToAddresses: [to],
        },
        Message: {
          Subject: { Data: subject },
          Body: {
            Html: { Data: htmlBody },
            Text: { Data: textBody },
          },
        },
      };

      return await sesClient.send(new SendEmailCommand(params));
    }

    // with attachment
    const boundary = `----=_Part_${Date.now()}`;

    const rawEmail = [
      `From: ${process.env.FROM_EMAIL}`,
      `To: ${to}`,
      `Subject: ${subject}`,
      `MIME-Version: 1.0`,
      `Content-Type: multipart/mixed; boundary="${boundary}"`,
      ``,

      `--${boundary}`,
      `Content-Type: text/html; charset="UTF-8"`,
      `Content-Transfer-Encoding: 7bit`,
      ``,
      htmlBody,
      ``,

      `--${boundary}`,
      `Content-Type: ${attachment.contentType || "application/pdf"}; name="${attachment.fileName}"`,
      `Content-Disposition: attachment; filename="${attachment.fileName}"`,
      `Content-Transfer-Encoding: base64`,
      ``,
      attachment.buffer.toString("base64"),
      ``,

      `--${boundary}--`,
    ].join("\n");

    const params = {
      RawMessage: {
        Data: Buffer.from(rawEmail),
      },
    };

    return await sesClient.send(new SendRawEmailCommand(params));
  } catch (err) {
    console.error("SES Email Error:", err);
    throw err;
  }
};

const generateInvoiceNumber = (orderId) => {
  return `INV-${new Date().getFullYear()}-${orderId}`;
};

const vendorProductFilter = (vendorId) => ({
  model: products,
  required: true,
  attributes: [],
  where: { vendorId },
});

module.exports = {
  getRandomNumber,
  generateToken,
  verifyToken,
  decryptText,
  generatePassword,
  encryptText,
  sendPushNotification,
  generateOrderID,
  sendSESEmail,
  generateInvoiceNumber,
  vendorProductFilter,
};
