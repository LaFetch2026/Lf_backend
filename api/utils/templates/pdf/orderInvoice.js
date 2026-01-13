const PDFDocument = require("pdfkit");
const path = require("path");
const { generateInvoiceNumber } = require("../../commonFunc");
async function generateInvoiceBuffer(
  order,
  items,
  charges,
  paymentInfo,
  ledger
) {
  const invoiceNo = generateInvoiceNumber(order.id);

  const doc = new PDFDocument({ margin: 40, size: [700, 842] });
  const stream = doc.pipe(require("stream").PassThrough());
  const fontPath = path.join(
    __dirname,
    "../../../../public/fonts/Noto_Sans/static/NotoSans-Bold.ttf"
  );
  doc.font(fontPath);
  const logoPath = path.join(
    __dirname,
    "../../../../public/assets/launcher_icon.png"
  );
  doc.image(logoPath, 40, 20, { width: 80 }); // adjust size as needed
  doc.moveDown(5); // spacing after logo
  // ======================
  // HEADER
  // ======================
  doc.fontSize(20).text("", { align: "center" }).moveDown(1);
  // ======================
  // SELLER DETAILS
  // ======================
  const seller = order.seller;
  doc.fontSize(12).text("Sold By:");
  doc.text(seller.name);
  doc.text(`Address: ${seller.address}`);
  doc.moveDown(1);
  // ======================
  // INVOICE META DATA
  // ======================
  doc.text(`Invoice No: ${invoiceNo}`);
  doc.text(`Invoice Date: ${new Date().toLocaleDateString()}`);
  doc.text(`Date Of Order: ${new Date(order.createdAt).toLocaleDateString()}`);
  doc.moveDown(1);
  // ======================
  // BILLING ADDRESS
  // ======================
  const a = order.address;
  doc.text("Billing Address:", { underline: true });
  doc.text(`${a.contactName}`);
  doc.text(a.line1);
  if (a.line2) doc.text(a.line2);
  doc.text(`${a.city}, ${a.state} ${a.postalCode}`);
  doc.text(a.country);
  doc.moveDown(1.5);
  // ======================
  // TABLE HEADER
  // ======================
  doc.fontSize(12).text("Item", 40, doc.y, { continued: true });
  doc.text("Qty", 160, doc.y, { continued: true });
  doc.text("Unit Price (₹)", 200, doc.y, { continued: true });
  doc.text("HSN", 300, doc.y, { continued: true });
  doc.text("GST (₹)", 360, doc.y, { continued: true });
  doc.text("Total (₹)", 420, doc.y);
  doc.moveDown(0.5);
  doc.moveTo(40, doc.y).lineTo(665, doc.y).stroke();
  doc.moveDown(0.6);
  // ======================
  // TABLE ROWS (DYNAMIC)
  // ======================
  items.forEach((item) => {
    const title = item.productInfo.title;
    const quantity = Number(item.quantity);
    const unitPrice = Number(item.unitPrice); // GST-inclusive
    const gstAmount = Number(ledger.gstAmount || 0);
    const hsnCode = ledger.hsnCode || "N/A";

    const lineTotal = (ledger.sellingPrice * quantity).toFixed(2);

    const startY = doc.y;
    doc.fontSize(9);

    doc.text(title, 45, startY, { width: 110 });
    const titleHeight = doc.heightOfString(title, { width: 110 });
    const baseY = startY + titleHeight / 2 - 5;

    doc.text(quantity.toString(), 200, baseY);
    doc.text(unitPrice.toFixed(2), 270, baseY);
    doc.text(hsnCode, 420, baseY);
    doc.text(gstAmount.toFixed(2), 520, baseY); // breakup only
    doc.text(lineTotal, 620, baseY);

    doc.moveDown(1);
  });

  // Add total GST breakdown
  const totalGST = items.reduce(
    (sum, item) => sum + Number(item.gstAmount || 0),
    0
  );
  doc.moveDown(1);
  doc.x = 40;
  // ======================
  // CHARGES (DYNAMIC)
  // ======================
  const c = charges;
  if (c.convenienceFee)
    doc.text(`Convenience Charges: ₹ ${c.convenienceFee.toFixed(2)}`);
  if (c.convenienceGST)
    doc.text(`GST@5% on Convenience Charges: ₹ ${c.convenienceGST.toFixed(2)}`);
  if (c.platformFee)
    doc.text(`Platform Charges: ₹ ${c.platformFee.toFixed(2)}`);
  if (c.platformGST)
    doc.text(`GST@5% on Platform Charges: ₹ ${c.platformGST.toFixed(2)}`);
  if (c.shipping) doc.text(`Shipping Charges: ₹ ${c.shipping.toFixed(2)}`);
  if (c.shippingGST)
    doc.text(`GST@18% on Shipping: ₹ ${c.shippingGST.toFixed(2)}`);
  doc.moveDown(1);
  // ======================
  // GRAND TOTAL
  // ======================
  doc.moveDown(1);
  doc.fontSize(14).text(`Grand Total: ₹ ${order.total}`, {
    align: "right",
  });
  // ======================
  // PAYMENT DETAILS
  // ======================
  doc.fontSize(12).text("Payment Details", { underline: true });
  doc.text(`Payment Method: prepaid`);
  doc.text(`Transaction ID: ${paymentInfo.providerPaymentId}`);
  doc.text(`Payment Date: ${new Date().toLocaleDateString()}`);
  doc.moveDown(2);
  // ======================
  // SIGNATURE
  // ======================
  doc.text("Signature: Scanned");
  doc.text("Authorised Signatory");
  doc.end();
  // Convert PDF stream to buffer
  // const buffer = await getStream(stream);
  const chunks = [];
  return await new Promise((resolve, reject) => {
    stream.on("data", (chunk) => chunks.push(chunk));
    stream.on("end", () => {
      resolve({ buffer: Buffer.concat(chunks), invoiceNo });
    });
    stream.on("error", reject);
  });
}
module.exports = generateInvoiceBuffer;
