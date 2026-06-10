import type { Request, Response, NextFunction } from "express";

import { verifyAuthToken } from "../utils/authToken";

export type CustomerAuthRequest = Request & {
  customerAuth?: {
    userId: string;
  };
};

export function requireCustomerAuth(req: CustomerAuthRequest, res: Response, next: NextFunction) {
  const authorizationHeader = req.header("authorization");
  const token = authorizationHeader?.startsWith("Bearer ") ? authorizationHeader.slice("Bearer ".length) : "";
  const payload = token ? verifyAuthToken(token) : null;

  if (!payload || payload.role !== "customer") {
    res.status(401).json({
      message: "Customer authentication is required.",
    });
    return;
  }

  req.customerAuth = {
    userId: payload.userId,
  };

  next();
}
