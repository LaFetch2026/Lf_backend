const orderConfirmationTemplate = (
  orderId,
  productName,
  invoiceNo
) => {
  return `
  <div style="
    font-family: 'Segoe UI', Helvetica, Arial, sans-serif;
    background-color: #f9fafb;
    padding: 30px;
    color: #333;
  ">
    <div style="
      max-width: 600px;
      margin: 0 auto;
      background: #ffffff;
      border-radius: 12px;
      box-shadow: 0 2px 10px rgba(0,0,0,0.05);
      overflow: hidden;
    ">
      <div style="padding: 30px;">

        <h2 style="margin-top: 0; color: #0f172a;">
          Your Order is Confirmed
        </h2>

        <p style="font-size: 15px; line-height: 1.6;">
          Thank you for shopping with <strong>laFetch</strong>.
          Your order has been <strong>confirmed</strong>.
        </p>

        <div style="
          background-color: #f1f5f9;
          padding: 16px;
          border-radius: 8px;
          margin: 20px 0;
          font-size: 15px;
        ">
          <p><strong>Order ID:</strong> ${orderId}</p>
          <p><strong>Product:</strong> ${productName}</p>
          <p><strong>Invoice No:</strong> ${invoiceNo}</p>
        </div>

        <p style="font-size: 15px; line-height: 1.6;">
          Your order will be shipped soon.  
          Please find your invoice attached with this email.
        </p>

        <hr style="border: none; border-top: 1px solid #eee; margin: 25px 0;" />

        <p style="font-size: 14px; color: #555; text-align: center;">
          — The laFetch Team
        </p>

      </div>
    </div>
  </div>
  `;
};

module.exports = { orderConfirmationTemplate };
