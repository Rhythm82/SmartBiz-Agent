import PDFDocument from "pdfkit";

function money(n) {
  const x = Number(n || 0);
  return `₹${Math.round(x)}`;
}

function safe(s) {
  return String(s || "").trim();
}

export function makeInvoiceNumber(orderId) {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  const tail = String(orderId).slice(-6).toUpperCase();
  return `INV-${y}${m}${day}-${tail}`;
}

export async function generateInvoicePdfBuffer({
  owner,
  customer,
  order,
  invoiceNumber,
  paymentStatus,
  dueDate,
  paymentRef,
}) {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({ size: "A4", margin: 40 });
      const chunks = [];
      doc.on("data", (c) => chunks.push(c));
      doc.on("end", () => resolve(Buffer.concat(chunks)));

      // ---------- HEADER ----------
      doc.fontSize(18).text(safe(owner?.ownerName || "My Store"), { align: "left" });
      doc.fontSize(10).fillColor("#444").text(safe(owner?.address || ""), { align: "left" });
      doc.text(`Phone: ${safe(owner?.phone || "")}`);
      doc.moveDown(0.5);
      doc.fillColor("black");

      doc.fontSize(14).text("TAX INVOICE", { align: "right" });
      doc.fontSize(10).text(`Invoice: ${invoiceNumber}`, { align: "right" });
      doc.text(`Order ID: ${order._id}`, { align: "right" });
      doc.text(`Date: ${new Date().toLocaleString("en-IN")}`, { align: "right" });

      doc.moveDown(1);

      // ---------- BILL TO ----------
      doc.fontSize(11).text("BILL TO", { underline: true });
      doc.fontSize(10).text(`Name: ${safe(customer?.name || "")}`);
      doc.text(`Phone: ${safe(customer?.whatsappNumber || "")}`);
      doc.text(`Address: ${safe(customer?.address || "")}`);

      doc.moveDown(0.8);

      // ---------- PAYMENT STATUS ----------
      doc.fontSize(11).text("PAYMENT", { underline: true });
      doc.fontSize(10).text(`Status: ${paymentStatus.toUpperCase()}`);
      if (paymentStatus === "paylater" && dueDate) {
        doc.text(`Due date: ${new Date(dueDate).toLocaleDateString("en-IN")}`);
      }
      if (paymentRef) {
        doc.text(`Payment Ref: ${paymentRef}`);
      }

      doc.moveDown(1);

      // ---------- TABLE ----------
      const startX = 40;
      let y = doc.y;

      const cols = {
        item: startX,
        qty: startX + 210,
        rate: startX + 290,
        gstp: startX + 360,
        gst: startX + 420,
        amt: startX + 490,
      };

      doc.fontSize(10).text("Item", cols.item, y);
      doc.text("Qty", cols.qty, y);
      doc.text("Rate", cols.rate, y);
      doc.text("GST%", cols.gstp, y);
      doc.text("GST", cols.gst, y);
      doc.text("Amount", cols.amt, y);

      y += 15;
      doc.moveTo(startX, y).lineTo(555, y).stroke();
      y += 8;

      doc.fontSize(10);
      for (const it of order.items || []) {
        const name = safe(it.name);
        const qty = `${it.quantity} ${safe(it.unit)}`;
        const rate = money(it.price);
        const gstPercent = `${Number(it.gstPercent || 0)}%`;
        const gstAmount = money(it.gstAmount);
        const total = money(it.total);

        doc.text(name, cols.item, y, { width: 200 });
        doc.text(qty, cols.qty, y);
        doc.text(rate, cols.rate, y);
        doc.text(gstPercent, cols.gstp, y);
        doc.text(gstAmount, cols.gst, y);
        doc.text(total, cols.amt, y);

        y += 16;

        // new page if needed
        if (y > 740) {
          doc.addPage();
          y = 60;
        }
      }

      y += 5;
      doc.moveTo(startX, y).lineTo(555, y).stroke();
      y += 10;

      // ---------- TOTALS ----------
      doc.fontSize(11);
      doc.text(`Subtotal: ${money(order.subTotal)}`, 360, y, { align: "right" });
      y += 16;
      doc.text(`GST: ${money(order.gstTotal)}`, 360, y, { align: "right" });
      y += 16;
      doc.fontSize(12).text(`Grand Total: ${money(order.grandTotal)}`, 360, y, { align: "right" });

      doc.moveDown(2);

      // ---------- FOOTER ----------
      doc.fontSize(9).fillColor("#555").text(
        "Thank you for shopping with us.\nThis is a computer-generated invoice.",
        { align: "left" }
      );

      doc.end();
    } catch (e) {
      reject(e);
    }
  });
}