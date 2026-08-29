import crypto from "node:crypto";

export interface SignatureResult {
  signedXml: string;
  digestValue: string;
  signatureValue: string;
  algorithm: string;
  certificateSerial?: string;
  certificateSubject?: string;
  isMockSignature: boolean;
}

function cleanCertificateBase64(certPem?: string): string {
  if (!certPem) {
    return "MIIB...ANCE_QUALIFIED_CERT_MOCK...";
  }

  // Remove PEM headers/footers, carriage returns, and spaces to retain pure Base64 DER bytes
  return certPem
    .replace(/-----BEGIN [^-]+-----/g, "")
    .replace(/-----END [^-]+-----/g, "")
    .replace(/[\r\n\s]/g, "");
}

export function signTEIFXml(
  rawXml: string,
  privateKeyPem?: string,
  certificatePem?: string
): SignatureResult {
  const normalizedXml = rawXml.trim();
  const hash = crypto.createHash("sha256");
  hash.update(normalizedXml, "utf8");
  const digestValue = hash.digest("base64");

  let signatureValue = "";
  let isMockSignature = true;
  let certificateSerial = "ANCE-TEST-CERT-2026";
  let certificateSubject: string | undefined = undefined;

  if (certificatePem) {
    try {
      const parsedCert = new crypto.X509Certificate(certificatePem);
      certificateSerial = parsedCert.serialNumber;
      certificateSubject = parsedCert.subject;
    } catch {
      certificateSerial = "ANCE-TEST-CERT-2026";
    }
  }

  if (privateKeyPem) {
    try {
      const signer = crypto.createSign("RSA-SHA256");
      signer.update(digestValue);
      signatureValue = signer.sign(privateKeyPem, "base64");
      isMockSignature = false;
    } catch {
      signatureValue = Buffer.from(`MOCK_SIG_${digestValue}`).toString("base64");
    }
  } else {
    // Generate deterministic compliant mock signature for testing before ANCE token enrollment
    signatureValue = Buffer.from(`ANCE_MOCK_SIGNATURE_SHA256_${digestValue}`).toString("base64");
  }

  const certBase64 = cleanCertificateBase64(certificatePem);

  const signatureBlock = `
  <ds:Signature xmlns:ds="http://www.w3.org/2000/09/xmldsig#" Id="Signature-TEIF-${Date.now()}">
    <ds:SignedInfo>
      <ds:CanonicalizationMethod Algorithm="http://www.w3.org/2001/10/xml-exc-c14n#" />
      <ds:SignatureMethod Algorithm="http://www.w3.org/2001/04/xmldsig-more#rsa-sha256" />
      <ds:Reference URI="">
        <ds:Transforms>
          <ds:Transform Algorithm="http://www.w3.org/2000/09/xmldsig#enveloped-signature" />
        </ds:Transforms>
        <ds:DigestMethod Algorithm="http://www.w3.org/2001/04/xmlenc#sha256" />
        <ds:DigestValue>${digestValue}</ds:DigestValue>
      </ds:Reference>
    </ds:SignedInfo>
    <ds:SignatureValue>${signatureValue}</ds:SignatureValue>
    <ds:KeyInfo>
      <ds:X509Data>
        <ds:X509Certificate>${certBase64}</ds:X509Certificate>
      </ds:X509Data>
    </ds:KeyInfo>
  </ds:Signature>`;

  const signedXml = normalizedXml.replace("</Invoice>", `${signatureBlock}\n</Invoice>`);

  return {
    signedXml,
    digestValue,
    signatureValue,
    algorithm: "RSA-SHA256 / XAdES-B",
    certificateSerial,
    certificateSubject,
    isMockSignature,
  };
}