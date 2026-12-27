import PDFDocument from 'pdfkit';
import { getStoreSettings } from './settingsService.js';

function formatINR(paise) {
  return `Rs. ${(Number(paise || 0) / 100).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export async function generateOrderInvoicePdf(order, res) {
  const settings = await getStoreSettings();
  const doc = new PDFDocument({ margin: 48, size: 'A4' });

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="${order.orderNumber}-invoice.pdf"`
  );

  doc.pipe(res);

  // Header
  doc.fillColor('#0F172A').fontSize(22).font('Helvetica-Bold').text(settings.storeName, 48, 48);
  doc.fillColor('#64748B').fontSize(10).font('Helvetica').text(settings.tagline, 48, 74);
  doc.text(settings.businessAddress, 48, 90, { width: 280 });
  if (settings.isDemoContact) {
    doc.fillColor('#DC2626').fontSize(8).text('DEMO INVOICE — NOT A STATUTORY TAX INVOICE', 48, 122);
  }

  doc.fillColor('#0F172A').fontSize(14).font('Helvetica-Bold').text('ORDER SUMMARY / INVOICE', 340, 48, { align: 'right' });
  doc.fontSize(10).font('Helvetica').fillColor('#334155');
  doc.text(`Order #: ${order.orderNumber}`, 340, 72, { align: 'right' });
  doc.text(`Date: ${new Date(order.createdAt).toLocaleDateString('en-IN')}`, 340, 88, { align: 'right' });
  doc.text(`Payment: ${order.paymentMethod} (${order.paymentStatus})`, 340, 104, { align: 'right' });
  doc.text(`Status: ${order.orderStatus}`, 340, 120, { align: 'right' });

  doc.moveTo(48, 150).lineTo(547, 150).strokeColor('#E2E8F0').stroke();

  // Shipping address
  doc.fillColor('#0F172A').fontSize(11).font('Helvetica-Bold').text('Ship To', 48, 166);
  doc.fillColor('#334155').fontSize(10).font('Helvetica');
  const addr = order.shippingAddress;
  doc.text(addr.fullName, 48, 184);
  doc.text(addr.addressLine1 + (addr.addressLine2 ? `, ${addr.addressLine2}` : ''), 48, 198);
  doc.text(`${addr.city}, ${addr.state} - ${addr.postalCode}`, 48, 212);
  doc.text(`Phone: ${addr.phone}`, 48, 226);

  // Table header
  let y = 262;
  doc.rect(48, y, 499, 24).fill('#0F172A');
  doc.fillColor('#FFFFFF').fontSize(9).font('Helvetica-Bold');
  doc.text('Item', 56, y + 7, { width: 230 });
  doc.text('SKU', 292, y + 7, { width: 70 });
  doc.text('Qty', 368, y + 7, { width: 35, align: 'right' });
  doc.text('Price', 408, y + 7, { width: 65, align: 'right' });
  doc.text('Total', 478, y + 7, { width: 62, align: 'right' });

  y += 30;
  doc.font('Helvetica').fillColor('#111827').fontSize(9);

  for (const item of order.items) {
    const label = item.variantLabel ? `${item.name} (${item.variantLabel})` : item.name;
    doc.text(label, 56, y, { width: 230 });
    doc.text(item.sku, 292, y, { width: 70 });
    doc.text(String(item.quantity), 368, y, { width: 35, align: 'right' });
    doc.text(formatINR(item.unitPricePaise), 408, y, { width: 65, align: 'right' });
    doc.text(formatINR(item.lineTotalPaise), 478, y, { width: 62, align: 'right' });
    y += 24;
    if (y > 700) {
      doc.addPage();
      y = 48;
    }
  }

  doc.moveTo(48, y + 6).lineTo(547, y + 6).strokeColor('#E2E8F0').stroke();
  y += 18;

  const drawRow = (label, value, bold = false) => {
    doc.font(bold ? 'Helvetica-Bold' : 'Helvetica').fontSize(bold ? 11 : 10).fillColor(bold ? '#0F172A' : '#334155');
    doc.text(label, 350, y, { width: 110, align: 'right' });
    doc.text(value, 466, y, { width: 74, align: 'right' });
    y += bold ? 22 : 18;
  };

  drawRow('Subtotal', formatINR(order.subtotalPaise));
  if (order.discountPaise > 0) {
    drawRow(`Discount (${order.couponCode || 'Coupon'})`, `-${formatINR(order.discountPaise)}`);
  }
  drawRow('Shipping', order.shippingChargePaise === 0 ? 'FREE' : formatINR(order.shippingChargePaise));
  drawRow('GST (included)', formatINR(order.taxPaise));
  drawRow('Total Payable', formatINR(order.totalPaise), true);

  doc.fillColor('#64748B').fontSize(8).font('Helvetica').text(
    'Thank you for shopping with Paint & Power. For support, email ' + settings.supportEmail,
    48,
    760,
    { align: 'center', width: 499 }
  );

  doc.end();
}
