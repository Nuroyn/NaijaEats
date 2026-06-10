import type { Request, Response, NextFunction } from "express";

import { verifyAuthToken } from "../utils/authToken";

export type RiderAuthRequest = Request & {
  riderAuth?: {
    userId: string;
  };
};

export function requireRiderAuth(req: RiderAuthRequest, res: Response, next: NextFunction) {
  const authorizationHeader = req.header("authorization");
  const token = authorizationHeader?.startsWith("Bearer ") ? authorizationHeader.slice("Bearer ".length) : "";
  const payload = token ? verifyAuthToken(token) : null;

  if (!payload || payload.role !== "driver") {
    res.status(401).json({
      message: "Rider authentication is required.",
    });
    return;
  }

  req.riderAuth = {
    userId: payload.userId,
  };

  next();
}
