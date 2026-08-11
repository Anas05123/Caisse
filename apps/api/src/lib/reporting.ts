import ExcelJS from "exceljs";
import PDFDocument from "pdfkit";

import { getPaymentById, getPurchaseInvoiceById, getSalesInvoiceById } from "../modules/commerce/commerce.service.js";
import { getDashboardSummary } from "../modules/dashboard/dashboard.service.js";
import { getBusinessDocumentById } from "../modules/documents/documents.service.js";
import { getPaymentReport, getPurchaseReport, getSalesReport } from "../modules/reports/reports.service.js";

const colors = {
  ink: "#172126",
  muted: "#5b6a6b",
  brand: "#204c54",
  accent: "#f1dfb6",
  line: "#d7e1dc",
  panel: "#f8fbf9",
  success: "#166046",
};

function money(value: number) {
  return new Intl.NumberFormat("fr-TN", { style: "currency", currency: "TND" }).format(value);
}

function formatDate(value: string | null) {
  return value ? new Date(value).toLocaleDateString() : "-";
}

function toPdfBuffer(draw: (doc: PDFKit.PDFDocument) => void) {
  return new Promise<Buffer>((resolve) => {
    const chunks: Buffer[] = [];
    const doc = new PDFDocument({ margin: 42, size: "A4" });

    doc.on("data", (chunk) => chunks.push(Buffer.from(chunk)));
    doc.on("end", () => resolve(Buffer.concat(chunks)));

    draw(doc);
    doc.end();
  });
}

function drawBanner(doc: PDFKit.PDFDocument, title: string, subtitle: string) {
  doc.roundedRect(42, 36, doc.page.width - 84, 78, 18).fill(colors.brand);
  doc.fillColor("#ffffff").fontSize(24).text(title, 60, 56);
  doc.fillColor("#dbe9e6").fontSize(10).text(subtitle, 60, 88);
  doc.fillColor(colors.ink);
  doc.y = 132;
}

function drawKeyValueGrid(doc: PDFKit.PDFDocument, items: Array<{ label: string; value: string }>) {
  const startX = 42;
  const startY = doc.y;
  const cardWidth = (doc.page.width - 84 - 24) / 2;
  const cardHeight = 58;

  items.forEach((item, index) => {
    const column = index % 2;
    const row = Math.floor(index / 2);
    const x = startX + column * (cardWidth + 24);
    const y = startY + row * (cardHeight + 12);

    doc.roundedRect(x, y, cardWidth, cardHeight, 14).fillAndStroke(colors.panel, colors.line);
    doc.fillColor(colors.muted).fontSize(9).text(item.label, x + 14, y + 12);
    doc.fillColor(colors.ink).fontSize(12).text(item.value, x + 14, y + 28, { width: cardWidth - 28 });
  });

  doc.y = startY + Math.ceil(items.length / 2) * (cardHeight + 12) + 6;
}

function drawTable(
  doc: PDFKit.PDFDocument,
  title: string,
  headers: string[],
  rows: string[][],
) {
  doc.moveDown(0.2);
  doc.fillColor(colors.ink).fontSize(13).text(title);
  doc.moveDown(0.4);

  const startX = 42;
  const totalWidth = doc.page.width - 84;
  const colWidth = totalWidth / headers.length;
  let y = doc.y;

  doc.roundedRect(startX, y, totalWidth, 26, 10).fill(colors.accent);
  headers.forEach((header, index) => {
    doc.fillColor(colors.ink).fontSize(9).text(header, startX + index * colWidth + 8, y + 8, {
      width: colWidth - 12,
    });
  });

  y += 34;
  rows.forEach((row, rowIndex) => {
    const rowHeight = 24;
    doc.rect(startX, y, totalWidth, rowHeight).fill(rowIndex % 2 === 0 ? "#ffffff" : "#f6faf8");
    row.forEach((cell, index) => {
      doc.fillColor(colors.ink).fontSize(9).text(cell, startX + index * colWidth + 8, y + 7, {
        width: colWidth - 12,
      });
    });
    y += rowHeight;
  });

  doc.y = y + 10;
}

function drawTotalsBox(doc: PDFKit.PDFDocument, items: Array<{ label: string; value: string }>) {
  const width = 220;
  const height = 24 + items.length * 22;
  const x = doc.page.width - 42 - width;
  const y = doc.y;

  doc.roundedRect(x, y, width, height, 14).fillAndStroke(colors.panel, colors.line);
  doc.fillColor(colors.ink).fontSize(12).text("Totals", x + 14, y + 12);

  items.forEach((item, index) => {
    const lineY = y + 36 + index * 20;
    doc.fillColor(colors.muted).fontSize(9).text(item.label, x + 14, lineY);
    doc.fillColor(colors.ink).fontSize(10).text(item.value, x + 110, lineY, { width: 90, align: "right" });
  });

  doc.y = y + height + 16;
}

export const createOverviewPdf = async (): Promise<Buffer> => {
  const summary = await getDashboardSummary();

  return toPdfBuffer((doc) => {
    drawBanner(doc, "Stationery Grossiste Overview", `Generated ${new Date().toLocaleString()}`);

    drawKeyValueGrid(doc, summary.metrics.map((metric) => ({
      label: metric.label,
      value: `${metric.value}  |  ${metric.detail}`,
    })));

    drawTable(
      doc,
      "Low Stock Alerts",
      ["Product", "Warehouse", "Qty", "Reorder"],
      summary.lowStock.map((item) => [
        item.productName,
        item.warehouseName,
        String(item.quantity),
        String(item.reorderPoint),
      ]),
    );

    drawTable(
      doc,
      "Recent Documents",
      ["Date", "Number", "Type", "Party", "Status"],
      summary.recentDocuments.slice(0, 10).map((document) => [
        new Date(document.issueDate).toLocaleDateString(),
        document.documentNumber,
        document.type,
        document.partyName ?? document.warehouseName ?? "-",
        document.status,
      ]),
    );
  });
};

export const createSalesInvoicePdf = async (salesInvoiceId: string): Promise<Buffer> => {
  const invoice = await getSalesInvoiceById(salesInvoiceId);

  return toPdfBuffer((doc) => {
    drawBanner(doc, "Sales Invoice", `${invoice.invoiceNumber}  |  ${invoice.clientName}`);
    drawKeyValueGrid(doc, [
      { label: "Client", value: invoice.clientName },
      { label: "Warehouse", value: invoice.warehouseName },
      { label: "Issue Date", value: formatDate(invoice.issueDate) },
      { label: "Due Date", value: formatDate(invoice.dueDate) },
      { label: "Payment Status", value: invoice.paymentStatus },
      { label: "Delivery Status", value: invoice.deliveryStatus },
    ]);

    drawTable(
      doc,
      "Invoice Lines",
      ["Product", "Qty", "Unit", "Discount", "Tax", "Total"],
      invoice.items.map((item) => [
        `${item.productCode} - ${item.productName}`,
        String(item.quantity),
        money(item.unitPrice),
        money(item.discountAmount),
        `${item.taxRate}%`,
        money(item.lineTotal),
      ]),
    );

    drawTotalsBox(doc, [
      { label: "Subtotal", value: money(invoice.subtotal) },
      { label: "Tax", value: money(invoice.taxAmount) },
      { label: "Paid", value: money(invoice.paidAmount) },
      { label: "Balance Due", value: money(invoice.balanceDue) },
      { label: "Total", value: money(invoice.totalAmount) },
    ]);

    if (invoice.notes) {
      doc.fillColor(colors.ink).fontSize(12).text("Notes");
      doc.moveDown(0.3);
      doc.fillColor(colors.muted).fontSize(10).text(invoice.notes);
    }
  });
};

export const createPurchaseInvoicePdf = async (purchaseInvoiceId: string): Promise<Buffer> => {
  const invoice = await getPurchaseInvoiceById(purchaseInvoiceId);

  return toPdfBuffer((doc) => {
    drawBanner(doc, "Purchase Invoice", `${invoice.invoiceNumber}  |  ${invoice.supplierName}`);
    drawKeyValueGrid(doc, [
      { label: "Supplier", value: invoice.supplierName },
      { label: "Warehouse", value: invoice.warehouseName },
      { label: "Issue Date", value: formatDate(invoice.issueDate) },
      { label: "Due Date", value: formatDate(invoice.dueDate) },
      { label: "Payment Status", value: invoice.paymentStatus },
      { label: "Status", value: invoice.status },
    ]);

    drawTable(
      doc,
      "Invoice Lines",
      ["Product", "Qty", "Unit", "Discount", "Tax", "Total"],
      invoice.items.map((item) => [
        `${item.productCode} - ${item.productName}`,
        String(item.quantity),
        money(item.unitPrice),
        money(item.discountAmount),
        `${item.taxRate}%`,
        money(item.lineTotal),
      ]),
    );

    drawTotalsBox(doc, [
      { label: "Subtotal", value: money(invoice.subtotal) },
      { label: "Tax", value: money(invoice.taxAmount) },
      { label: "Paid", value: money(invoice.paidAmount) },
      { label: "Balance Due", value: money(invoice.balanceDue) },
      { label: "Total", value: money(invoice.totalAmount) },
    ]);

    if (invoice.notes) {
      doc.fillColor(colors.ink).fontSize(12).text("Notes");
      doc.moveDown(0.3);
      doc.fillColor(colors.muted).fontSize(10).text(invoice.notes);
    }
  });
};

export const createPaymentReceiptPdf = async (paymentId: string): Promise<Buffer> => {
  const payment = await getPaymentById(paymentId);

  return toPdfBuffer((doc) => {
    drawBanner(doc, "Payment Receipt", `${payment.paymentNumber}  |  ${payment.paymentMethodName}`);
    drawKeyValueGrid(doc, [
      { label: "Direction", value: payment.direction },
      { label: "Method", value: payment.paymentMethodName },
      { label: "Date", value: formatDate(payment.paymentDate) },
      { label: "Amount", value: money(payment.amount) },
      { label: "Client", value: payment.clientName ?? "-" },
      { label: "Supplier", value: payment.supplierName ?? "-" },
      { label: "Sales Invoice", value: payment.salesInvoiceNumber ?? "-" },
      { label: "Purchase Invoice", value: payment.purchaseInvoiceNumber ?? "-" },
    ]);

    doc.roundedRect(42, doc.y, doc.page.width - 84, 74, 16).fillAndStroke(colors.panel, colors.line);
    doc.fillColor(colors.success).fontSize(11).text("Recorded Payment", 58, doc.y - 60);
    doc.fillColor(colors.ink).fontSize(24).text(money(payment.amount), 58, doc.y - 36);
    doc.fillColor(colors.muted).fontSize(10).text(payment.notes ?? "No additional payment notes.", 58, doc.y - 10, {
      width: doc.page.width - 116,
    });
  });
};

export const createBusinessDocumentPdf = async (documentId: string): Promise<Buffer> => {
  const document = await getBusinessDocumentById(documentId);

  return toPdfBuffer((doc) => {
    drawBanner(
      doc,
      document.type.replaceAll("_", " "),
      `${document.documentNumber}  |  ${document.clientName ?? document.supplierName ?? "Business document"}`,
    );

    drawKeyValueGrid(doc, [
      { label: "Document No", value: document.documentNumber },
      { label: "Type", value: document.type.replaceAll("_", " ") },
      { label: "Status", value: document.status },
      { label: "Date", value: formatDate(document.issueDate) },
      { label: "Due Date", value: formatDate(document.dueDate) },
      { label: "Client", value: document.clientName ?? "-" },
      { label: "Supplier", value: document.supplierName ?? "-" },
      { label: "Warehouse", value: document.warehouseName ?? "-" },
    ]);

    drawTable(
      doc,
      "Document Lines",
      ["Product", "Qty", "Unit", "Discount", "Tax", "Total"],
      document.lines.map((item) => [
        `${item.productCode} - ${item.productName}`,
        String(item.quantity),
        money(item.unitPrice),
        money(item.discountAmount),
        `${item.taxRate}%`,
        money(item.lineTotal),
      ]),
    );

    drawTotalsBox(doc, [
      { label: "Subtotal", value: money(document.subtotal) },
      { label: "Tax", value: money(document.taxAmount) },
      { label: "Total", value: money(document.totalAmount) },
    ]);

    if (document.incomingLinks.length > 0 || document.outgoingLinks.length > 0) {
      drawTable(
        doc,
        "Document Links",
        ["Relation", "Document", "Type"],
        [
          ...document.incomingLinks.map((link) => ["Source", link.sourceDocumentNumber, link.sourceType]),
          ...document.outgoingLinks.map((link) => ["Generated", link.targetDocumentNumber, link.targetType]),
        ],
      );
    }

    if (document.notes) {
      doc.fillColor(colors.ink).fontSize(12).text("Notes");
      doc.moveDown(0.3);
      doc.fillColor(colors.muted).fontSize(10).text(document.notes);
    }
  });
};

export const createOverviewWorkbook = async (): Promise<Buffer> => {
  const summary = await getDashboardSummary();
  const workbook = new ExcelJS.Workbook();

  const metricsSheet = workbook.addWorksheet("Metrics");
  metricsSheet.columns = [
    { header: "Metric", key: "label", width: 24 },
    { header: "Value", key: "value", width: 18 },
    { header: "Detail", key: "detail", width: 42 },
  ];
  summary.metrics.forEach((metric) => metricsSheet.addRow(metric));

  const lowStockSheet = workbook.addWorksheet("Low Stock");
  lowStockSheet.columns = [
    { header: "Product Code", key: "productCode", width: 18 },
    { header: "Product Name", key: "productName", width: 28 },
    { header: "Warehouse", key: "warehouseName", width: 24 },
    { header: "Quantity", key: "quantity", width: 16 },
    { header: "Reserved", key: "reservedQuantity", width: 16 },
    { header: "Reorder Point", key: "reorderPoint", width: 16 },
  ];
  summary.lowStock.forEach((item) => lowStockSheet.addRow(item));

  const documentsSheet = workbook.addWorksheet("Recent Documents");
  documentsSheet.columns = [
    { header: "Date", key: "issueDate", width: 18 },
    { header: "Number", key: "documentNumber", width: 24 },
    { header: "Type", key: "type", width: 22 },
    { header: "Party", key: "partyName", width: 30 },
    { header: "Warehouse", key: "warehouseName", width: 22 },
    { header: "Status", key: "status", width: 16 },
  ];
  summary.recentDocuments.forEach((document) => documentsSheet.addRow(document));

  const documentStatusSheet = workbook.addWorksheet("Document Status");
  documentStatusSheet.columns = [
    { header: "Status", key: "status", width: 18 },
    { header: "Count", key: "count", width: 12 },
  ];
  documentStatusSheet.addRows([
    { status: "DRAFT", count: summary.documentStatusSummary.draft },
    { status: "VALIDATED", count: summary.documentStatusSummary.validated },
    { status: "CANCELLED", count: summary.documentStatusSummary.cancelled },
  ]);

  return Buffer.from(await workbook.xlsx.writeBuffer());
};

export const createSalesReportWorkbook = async (): Promise<Buffer> => {
  const report = await getSalesReport({});
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Sales Report");

  sheet.columns = [
    { header: "Invoice", key: "invoiceNumber", width: 24 },
    { header: "Client", key: "clientName", width: 28 },
    { header: "Issue Date", key: "issueDate", width: 18 },
    { header: "Total", key: "totalAmount", width: 16 },
    { header: "Paid", key: "paidAmount", width: 16 },
    { header: "Balance", key: "balanceDue", width: 16 },
    { header: "Status", key: "paymentStatus", width: 16 },
  ];

  report.invoices.forEach((invoice) => sheet.addRow(invoice));
  return Buffer.from(await workbook.xlsx.writeBuffer());
};

export const createPurchaseReportWorkbook = async (): Promise<Buffer> => {
  const report = await getPurchaseReport({});
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Purchase Report");

  sheet.columns = [
    { header: "Invoice", key: "invoiceNumber", width: 24 },
    { header: "Supplier", key: "supplierName", width: 28 },
    { header: "Issue Date", key: "issueDate", width: 18 },
    { header: "Total", key: "totalAmount", width: 16 },
    { header: "Paid", key: "paidAmount", width: 16 },
    { header: "Balance", key: "balanceDue", width: 16 },
    { header: "Status", key: "paymentStatus", width: 16 },
  ];

  report.invoices.forEach((invoice) => sheet.addRow(invoice));
  return Buffer.from(await workbook.xlsx.writeBuffer());
};

export const createPaymentReportWorkbook = async (): Promise<Buffer> => {
  const report = await getPaymentReport({});
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Payment Report");

  sheet.columns = [
    { header: "Payment No", key: "paymentNumber", width: 24 },
    { header: "Direction", key: "direction", width: 16 },
    { header: "Method", key: "paymentMethodName", width: 22 },
    { header: "Party", key: "clientName", width: 28 },
    { header: "Amount", key: "amount", width: 16 },
    { header: "Date", key: "paymentDate", width: 18 },
  ];

  report.payments.forEach((payment) =>
    sheet.addRow({
      ...payment,
      clientName: payment.clientName ?? payment.supplierName ?? "-",
    }),
  );

  return Buffer.from(await workbook.xlsx.writeBuffer());
};
