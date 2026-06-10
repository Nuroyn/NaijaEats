import { createHmac, timingSafeEqual } from "crypto";
import { env } from "../config/env";

const TOKEN_SECRET = env.authTokenSecret;

export type VendorTokenPayload = {
  userId: string;
  vendorId: string;
  role: "vendor";
};

export type CustomerTokenPayload = {
  userId: string;
  role: "customer";
};

export type DriverTokenPayload = {
  userId: string;
  role: "driver";
};

export type TokenPayload = VendorTokenPayload | CustomerTokenPayload | DriverTokenPayload;

function encodeBase64Url(value: string) {
  return Buffer.from(value).toString("base64url");
}

function signPayload(encodedPayload: string) {
  return createHmac("sha256", TOKEN_SECRET).update(encodedPayload).digest("base64url");
}

export function createAuthToken(payload: TokenPayload) {
  const encodedPayload = encodeBase64Url(JSON.stringify(payload));
  const signature = signPayload(encodedPayload);

  return `${encodedPayload}.${signature}`;
}

export function verifyAuthToken(token: string): TokenPayload | null {
  const [encodedPayload, signature] = token.split(".");

  if (!encodedPayload || !signature) {
    return null;
  }

  const expectedSignature = signPayload(encodedPayload);
  const actualSignature = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expectedSignature);

  if (actualSignature.length !== expectedBuffer.length || !timingSafeEqual(actualSignature, expectedBuffer)) {
    return null;
  }

  try {
    const payload = JSON.parse(Buffer.from(encodedPayload, "base64url").toString("utf8")) as TokenPayload;

    if (!payload.userId || !["vendor", "customer", "driver"].includes(payload.role)) {
      return null;
    }

    if (payload.role === "vendor" && !payload.vendorId) {
      return null;
    }

    return payload;
  } catch {
    return null;
  }
}
