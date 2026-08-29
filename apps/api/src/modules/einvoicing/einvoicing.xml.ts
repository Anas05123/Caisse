import { TEIFInvoiceData } from "./einvoicing.types.js";

function escapeXml(unsafe: string): string {
  return unsafe
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function formatMoney(amount: number): string {
  return amount.toFixed(3);
}

export function generateTEIFXml(invoice: TEIFInvoiceData): string {
  const issueDateFormatted = invoice.issueDate.split("T")[0];

  const taxSubtotalsXml = invoice.taxBreakdowns
    .map(
      (tb) => `
    <cac:TaxSubtotal>
      <cbc:TaxableAmount currencyID="${escapeXml(invoice.currencyCode)}">${formatMoney(tb.taxableBaseAmount)}</cbc:TaxableAmount>
      <cbc:TaxAmount currencyID="${escapeXml(invoice.currencyCode)}">${formatMoney(tb.taxAmount)}</cbc:TaxAmount>
      <cac:TaxCategory>
        <cbc:Percent>${tb.taxRate.toFixed(2)}</cbc:Percent>
        <cac:TaxScheme>
          <cbc:ID>VAT</cbc:ID>
        </cac:TaxScheme>
      </cac:TaxCategory>
    </cac:TaxSubtotal>`
    )
    .join("");

  const linesXml = invoice.lines
    .map(
      (line) => `
  <cac:InvoiceLine>
    <cbc:ID>${line.lineNumber}</cbc:ID>
    <cbc:InvoicedQuantity unitCode="C62">${line.quantity.toFixed(3)}</cbc:InvoicedQuantity>
    <cbc:LineExtensionAmount currencyID="${escapeXml(invoice.currencyCode)}">${formatMoney(line.lineSubtotalHT)}</cbc:LineExtensionAmount>
    <cac:Item>
      <cbc:Description>${escapeXml(line.description || line.productCode)}</cbc:Description>
      <cbc:Name>${escapeXml(line.description || line.productCode)}</cbc:Name>
      <cac:SellersItemIdentification>
        <cbc:ID>${escapeXml(line.productCode)}</cbc:ID>
      </cac:SellersItemIdentification>
      <cac:ClassifiedTaxCategory>
        <cbc:Percent>${line.taxRate.toFixed(2)}</cbc:Percent>
        <cac:TaxScheme>
          <cbc:ID>VAT</cbc:ID>
        </cac:TaxScheme>
      </cac:ClassifiedTaxCategory>
    </cac:Item>
    <cac:Price>
      <cbc:PriceAmount currencyID="${escapeXml(invoice.currencyCode)}">${formatMoney(line.unitPriceHT)}</cbc:PriceAmount>
      <cbc:BaseQuantity unitCode="C62">1.000</cbc:BaseQuantity>
    </cac:Price>
  </cac:InvoiceLine>`
    )
    .join("");

  return `<?xml version="1.0" encoding="UTF-8"?>
<Invoice xmlns="urn:oasis:names:specification:ubl:schema:xsd:Invoice-2"
         xmlns:cac="urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2"
         xmlns:cbc="urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2"
         xmlns:teif="urn:tn:gov:ttn:teif:1.0">
  <cbc:UBLVersionID>2.1</cbc:UBLVersionID>
  <cbc:CustomizationID>urn:tn:gov:ttn:teif:specification:1.0</cbc:CustomizationID>
  <cbc:ProfileID>urn:tn:gov:ttn:teif:profile:b2b:1.0</cbc:ProfileID>
  <cbc:ID>${escapeXml(invoice.invoiceNumber)}</cbc:ID>
  <cbc:IssueDate>${issueDateFormatted}</cbc:IssueDate>
  <cbc:InvoiceTypeCode>${invoice.documentType}</cbc:InvoiceTypeCode>
  <cbc:DocumentCurrencyCode>${escapeXml(invoice.currencyCode)}</cbc:DocumentCurrencyCode>

  <!-- Fournisseur (AccountingSupplierParty) -->
  <cac:AccountingSupplierParty>
    <cac:Party>
      <cac:PartyIdentification>
        <cbc:ID schemeID="MF">${escapeXml(invoice.supplier.matriculeFiscal)}</cbc:ID>
      </cac:PartyIdentification>
      <cac:PartyName>
        <cbc:Name>${escapeXml(invoice.supplier.nomEntreprise)}</cbc:Name>
      </cac:PartyName>
      <cac:PostalAddress>
        <cbc:StreetName>${escapeXml(invoice.supplier.adresse)}</cbc:StreetName>
        <cbc:CityName>${escapeXml(invoice.supplier.ville)}</cbc:CityName>
        <cac:Country>
          <cbc:IdentificationCode>TN</cbc:IdentificationCode>
        </cac:Country>
      </cac:PostalAddress>
      <cac:PartyTaxScheme>
        <cbc:CompanyID>${escapeXml(invoice.supplier.codeTva)}</cbc:CompanyID>
        <cac:TaxScheme>
          <cbc:ID>VAT</cbc:ID>
        </cac:TaxScheme>
      </cac:PartyTaxScheme>
    </cac:Party>
  </cac:AccountingSupplierParty>

  <!-- Client (AccountingCustomerParty) -->
  <cac:AccountingCustomerParty>
    <cac:Party>
      <cac:PartyIdentification>
        <cbc:ID schemeID="${invoice.customer.matriculeFiscal ? "MF" : "CIN"}">${escapeXml(
          invoice.customer.matriculeFiscal || invoice.customer.cin || "000000000"
        )}</cbc:ID>
      </cac:PartyIdentification>
      <cac:PartyName>
        <cbc:Name>${escapeXml(invoice.customer.nomClient)}</cbc:Name>
      </cac:PartyName>
      <cac:PostalAddress>
        <cbc:StreetName>${escapeXml(invoice.customer.adresse || "Tunisie")}</cbc:StreetName>
        <cbc:CityName>${escapeXml(invoice.customer.ville || "Tunis")}</cbc:CityName>
        <cac:Country>
          <cbc:IdentificationCode>TN</cbc:IdentificationCode>
        </cac:Country>
      </cac:PostalAddress>
    </cac:Party>
  </cac:AccountingCustomerParty>

  <!-- Totaux Fiscaux (TaxTotal) -->
  <cac:TaxTotal>
    <cbc:TaxAmount currencyID="${escapeXml(invoice.currencyCode)}">${formatMoney(invoice.totalTVA)}</cbc:TaxAmount>${taxSubtotalsXml}
  </cac:TaxTotal>

  <!-- Totaux Monetaires Legaux (LegalMonetaryTotal) -->
  <cac:LegalMonetaryTotal>
    <cbc:LineExtensionAmount currencyID="${escapeXml(invoice.currencyCode)}">${formatMoney(invoice.totalNetHT)}</cbc:LineExtensionAmount>
    <cbc:TaxExclusiveAmount currencyID="${escapeXml(invoice.currencyCode)}">${formatMoney(invoice.totalNetHT)}</cbc:TaxExclusiveAmount>
    <cbc:TaxInclusiveAmount currencyID="${escapeXml(invoice.currencyCode)}">${formatMoney(invoice.totalNetHT + invoice.totalTVA)}</cbc:TaxInclusiveAmount>
    <cbc:AllowanceTotalAmount currencyID="${escapeXml(invoice.currencyCode)}">${formatMoney(invoice.totalDiscountHT)}</cbc:AllowanceTotalAmount>
    <cbc:ChargeTotalAmount currencyID="${escapeXml(invoice.currencyCode)}">${formatMoney(invoice.timbreFiscal + invoice.fodecAmount)}</cbc:ChargeTotalAmount>
    <cbc:PayableAmount currencyID="${escapeXml(invoice.currencyCode)}">${formatMoney(invoice.netToPayTTC)}</cbc:PayableAmount>
  </cac:LegalMonetaryTotal>

  <!-- Lignes d'articles (InvoiceLines) -->
  ${linesXml}
</Invoice>`;
}