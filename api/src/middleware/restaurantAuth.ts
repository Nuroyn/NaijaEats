import type { Request, Response, NextFunction } from "express";

import { verifyAuthToken } from "../utils/authToken";

export type RestaurantAuthRequest = Request & {
  restaurantAuth?: {
    userId: string;
    vendorId: string;
  };
};

export function requireRestaurantAuth(req: RestaurantAuthRequest, res: Response, next: NextFunction) {
  const authorizationHeader = req.header("authorization");
  const token = authorizationHeader?.startsWith("Bearer ") ? authorizationHeader.slice("Bearer ".length) : "";
  const payload = token ? verifyAuthToken(token) : null;

  if (!payload || payload.role !== "vendor") {
    res.status(401).json({
      message: "Restaurant authentication is required.",
    });
    return;
  }

  req.restaurantAuth = {
    userId: payload.userId,
    vendorId: payload.vendorId,
  };

  next();
}
