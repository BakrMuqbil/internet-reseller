
import { verifyAsync } from "@noble/ed25519";

const PUBLIC_KEY_HEX =
  "70d0cf4fe12ae5bd4537f6cd6a36f057f53db91948cbfa0868aa453f15956b8a";

const PRODUCT_ID = "internet-reseller";
const LICENSE_TYPE = "permanent";

export interface LicensePayload {
  deviceId: string;
  licenseId: string;
  product: string;
  type: string;
}

export type LicenseVerificationResult =
  | {
      valid: true;
      license: LicensePayload;
    }
  | {
      valid: false;
      reason:
        | "empty"
        | "format"
        | "encoding"
        | "signature"
        | "payload"
        | "product"
        | "type"
        | "device";
    };

function base64UrlToBytes(value: string): Uint8Array {
  if (!/^[A-Za-z0-9_-]+$/.test(value)) {
    throw new Error("Invalid Base64URL");
  }

  const base64 = value
    .replace(/-/g, "+")
    .replace(/_/g, "/");

  const padded = base64.padEnd(
    Math.ceil(base64.length / 4) * 4,
    "="
  );

  const binary = atob(padded);

  return Uint8Array.from(
    binary,
    (character) => character.charCodeAt(0)
  );
}

function hexToBytes(value: string): Uint8Array {
  if (!/^[0-9a-f]{64}$/i.test(value)) {
    throw new Error("Invalid public key");
  }

  return Uint8Array.from(
    value.match(/.{2}/g) ?? [],
    (byte) => parseInt(byte, 16)
  );
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

function isValidPayload(
  value: unknown
): value is LicensePayload {
  if (
    typeof value !== "object" ||
    value === null ||
    Array.isArray(value)
  ) {
    return false;
  }

  const payload = value as Record<string, unknown>;
  const keys = Object.keys(payload).sort();

  return (
    keys.length === 4 &&
    keys[0] === "deviceId" &&
    keys[1] === "licenseId" &&
    keys[2] === "product" &&
    keys[3] === "type" &&
    typeof payload.deviceId === "string" &&
    payload.deviceId.length > 0 &&
    typeof payload.licenseId === "string" &&
    payload.licenseId.length > 0 &&
    typeof payload.product === "string" &&
    typeof payload.type === "string"
  );
}

export async function verifyLicenseToken(
  token: string,
  expectedDeviceId: string
): Promise<LicenseVerificationResult> {
  if (!token.trim()) {
    return { valid: false, reason: "empty" };
  }

  if (!expectedDeviceId.trim()) {
    return { valid: false, reason: "device" };
  }

  const parts = token.trim().split(".");

  if (parts.length !== 2 || !parts[0] || !parts[1]) {
    return { valid: false, reason: "format" };
  }

  let payloadBytes: Uint8Array;
  let signature: Uint8Array;

  try {
    payloadBytes = base64UrlToBytes(parts[0]);
    signature = base64UrlToBytes(parts[1]);

    if (payloadBytes.length === 0 || signature.length !== 64) {
      return { valid: false, reason: "encoding" };
    }
  } catch {
    return { valid: false, reason: "encoding" };
  }

  let signatureIsValid: boolean;

  try {
    signatureIsValid = await verifyAsync(
      signature,
      payloadBytes,
      hexToBytes(PUBLIC_KEY_HEX)
    );
  } catch {
    return { valid: false, reason: "signature" };
  }

  if (!signatureIsValid) {
    return { valid: false, reason: "signature" };
  }

  let payload: unknown;

  try {
    const json = new TextDecoder("utf-8", {
      fatal: true,
    }).decode(payloadBytes);

    payload = JSON.parse(json);
  } catch {
    return { valid: false, reason: "payload" };
  }

  if (!isValidPayload(payload)) {
    return { valid: false, reason: "payload" };
  }

  const canonicalPayload = JSON.stringify({
    deviceId: payload.deviceId,
    licenseId: payload.licenseId,
    product: payload.product,
    type: payload.type,
  });

  const canonicalBytes = new TextEncoder().encode(
    canonicalPayload
  );

  if (bytesToHex(canonicalBytes) !== bytesToHex(payloadBytes)) {
    return { valid: false, reason: "payload" };
  }

  if (payload.product !== PRODUCT_ID) {
    return { valid: false, reason: "product" };
  }

  if (payload.type !== LICENSE_TYPE) {
    return { valid: false, reason: "type" };
  }

  if (payload.deviceId !== expectedDeviceId) {
    return { valid: false, reason: "device" };
  }

  return {
    valid: true,
    license: payload,
  };
}
