import { Router } from "express";

import { dbPool } from "../db/pool";
import { requireRiderAuth, type RiderAuthRequest } from "../middleware/riderAuth";
import { createAuthToken } from "../utils/authToken";
import { hashPassword, verifyPassword } from "../utils/password";

type RiderUserRow = {
  id: string;
  full_name: string;
  email: string;
  phone_number: string;
  password_hash: string;
};

type RiderDeliveryStatus = "available" | "accepted" | "picked-up" | "delivered";

type RiderDeliveryRow = {
  id: string;
  payment_reference: string | null;
  status: string;
  rider_status: string | null;
  business_name: string;
  restaurant_address: string;
  estimated_delivery_time: string;
  customer_name: string | null;
  customer_phone: string | null;
  delivery_address: string;
  delivery_notes: string | null;
  payment_status: string;
  total_amount: string | number;
  service_fee: string | number | null;
  created_at: string;
};

type RiderDeliveryItemRow = {
  order_id: string;
  name: string | null;
  quantity: number;
};

export const riderRouter = Router();

function buildRiderAuthResponse(user: RiderUserRow) {
  return {
    token: createAuthToken({
      userId: user.id,
      role: "driver",
    }),
    user: {
      id: user.id,
      fullName: user.full_name,
      email: user.email,
      phoneNumber: user.phone_number,
    },
  };
}

async function ensureRiderOrderColumns() {
  await dbPool.query("ALTER TABLE orders ADD COLUMN IF NOT EXISTS delivery_notes TEXT");
  await dbPool.query("ALTER TABLE orders ADD COLUMN IF NOT EXISTS rider_status VARCHAR(80) DEFAULT 'unassigned'");
  await dbPool.query("ALTER TABLE orders ADD COLUMN IF NOT EXISTS service_fee NUMERIC(10, 2) DEFAULT 0.00");
}

function mapDeliveryStatus(orderStatus: string, riderStatus: string | null): RiderDeliveryStatus {
  if (orderStatus === "delivered" || riderStatus === "delivered") {
    return "delivered";
  }

  if (orderStatus === "out_for_delivery" || riderStatus === "picked_up") {
    return "picked-up";
  }

  if (["accepted", "assigned"].includes(riderStatus ?? "")) {
    return "accepted";
  }

  return "available";
}

function formatStatus(status: string) {
  return status
    .split("_")
    .map((word) => `${word.charAt(0).toUpperCase()}${word.slice(1)}`)
    .join(" ");
}

function estimateDistance(orderId: string) {
  const seed = orderId.split("").reduce((total, character) => total + character.charCodeAt(0), 0);
  return Number((1.8 + (seed % 62) / 10).toFixed(1));
}

function estimateFare(distanceKm: number, totalAmount: string | number, serviceFee: string | number | null) {
  const subtotal = Math.max(Number(totalAmount) - Number(serviceFee ?? 0), 0);
  return Math.max(Math.round(distanceKm * 320), Math.round(subtotal * 0.08), 1200);
}

function formatDelivery(row: RiderDeliveryRow, itemRows: RiderDeliveryItemRow[]) {
  const distanceKm = estimateDistance(row.id);

  return {
    id: row.id,
    reference: row.payment_reference ?? `NE-${row.id.slice(0, 8).toUpperCase()}`,
    status: mapDeliveryStatus(row.status, row.rider_status),
    restaurant: {
      name: row.business_name,
      label: "Pickup",
      address: row.restaurant_address,
      note: row.status === "preparing" ? "Restaurant is still preparing this order." : "Confirm the order reference at pickup.",
    },
    customer: {
      name: row.customer_name ?? "Customer",
      phone: row.customer_phone ?? "",
      label: "Drop-off",
      address: row.delivery_address,
      note: row.delivery_notes ?? "Call the customer if you need directions.",
    },
    items: itemRows
      .filter((item) => item.order_id === row.id)
      .map((item) => `${item.quantity} x ${item.name ?? "Menu item"}`),
    pickupEta: row.status === "out_for_delivery" || row.status === "delivered" ? "Done" : row.estimated_delivery_time,
    dropoffEta: row.status === "delivered" ? "Done" : `${Math.max(Math.round(distanceKm * 4), 8)} min`,
    distanceKm,
    fare: estimateFare(distanceKm, row.total_amount, row.service_fee),
    tip: 0,
    paymentStatus: formatStatus(row.payment_status),
  };
}

async function getRiderDeliveries(orderId?: string) {
  await ensureRiderOrderColumns();

  const parameters = orderId ? [orderId] : [];
  const filter = orderId ? "WHERE orders.id = $1" : "";
  const ordersResult = await dbPool.query<RiderDeliveryRow>(
    `
      SELECT
        orders.id,
        orders.payment_reference,
        orders.status,
        orders.rider_status,
        vendors.business_name,
        vendors.address AS restaurant_address,
        vendors.estimated_delivery_time,
        users.full_name AS customer_name,
        users.phone_number AS customer_phone,
        orders.delivery_address,
        orders.delivery_notes,
        orders.payment_status,
        orders.total_amount,
        orders.service_fee,
        orders.created_at::text
      FROM orders
      JOIN vendors ON vendors.id = orders.vendor_id
      LEFT JOIN users ON users.id = orders.customer_id
      ${filter}
      ORDER BY
        CASE orders.status
          WHEN 'out_for_delivery' THEN 1
          WHEN 'preparing' THEN 2
          WHEN 'accepted' THEN 3
          WHEN 'pending' THEN 4
          WHEN 'delivered' THEN 5
          ELSE 6
        END,
        orders.created_at DESC
    `,
    parameters,
  );

  if (!ordersResult.rows.length) {
    return [];
  }

  const orderIds = ordersResult.rows.map((order) => order.id);
  const itemsResult = await dbPool.query<RiderDeliveryItemRow>(
    `
      SELECT
        order_items.order_id,
        menu_items.name,
        order_items.quantity
      FROM order_items
      LEFT JOIN menu_items ON menu_items.id = order_items.menu_item_id
      WHERE order_items.order_id = ANY($1::uuid[])
      ORDER BY order_items.created_at ASC
    `,
    [orderIds],
  );

  return ordersResult.rows.map((order) => formatDelivery(order, itemsResult.rows));
}

riderRouter.post("/rider-auth/signup", async (req, res, next) => {
  const { fullName, email, phone, password } = req.body as {
    fullName?: string;
    email?: string;
    phone?: string;
    password?: string;
  };

  if (!fullName?.trim() || !email?.trim() || !phone?.trim() || !password || password.length < 8) {
    res.status(400).json({
      message: "Name, email, phone number, and an 8-character password are required.",
    });
    return;
  }

  try {
    const existingUser = await dbPool.query("SELECT id FROM users WHERE email = $1 OR phone_number = $2 LIMIT 1", [
      email.trim().toLowerCase(),
      phone.trim(),
    ]);

    if (existingUser.rows.length) {
      res.status(409).json({
        message: "A user with this email or phone number already exists.",
      });
      return;
    }

    const result = await dbPool.query<RiderUserRow>(
      `
        INSERT INTO users (full_name, email, phone_number, password_hash, role)
        VALUES ($1, $2, $3, $4, 'driver')
        RETURNING id, full_name, email, phone_number, password_hash
      `,
      [fullName.trim(), email.trim().toLowerCase(), phone.trim(), hashPassword(password)],
    );

    res.status(201).json(buildRiderAuthResponse(result.rows[0]));
  } catch (error) {
    next(error);
  }
});

riderRouter.post("/rider-auth/login", async (req, res, next) => {
  const { email, password } = req.body as {
    email?: string;
    password?: string;
  };

  if (!email?.trim() || !password) {
    res.status(400).json({
      message: "Email and password are required.",
    });
    return;
  }

  try {
    const result = await dbPool.query<RiderUserRow>(
      `
        SELECT id, full_name, email, phone_number, password_hash
        FROM users
        WHERE email = $1
          AND role = 'driver'
        LIMIT 1
      `,
      [email.trim().toLowerCase()],
    );
    const user = result.rows[0];

    if (!user || !verifyPassword(password, user.password_hash)) {
      res.status(401).json({
        message: "Email or password is incorrect.",
      });
      return;
    }

    res.status(200).json(buildRiderAuthResponse(user));
  } catch (error) {
    next(error);
  }
});

riderRouter.get("/rider-auth/me", requireRiderAuth, async (req: RiderAuthRequest, res, next) => {
  try {
    const result = await dbPool.query<RiderUserRow>(
      `
        SELECT id, full_name, email, phone_number, password_hash
        FROM users
        WHERE id = $1
          AND role = 'driver'
        LIMIT 1
      `,
      [req.riderAuth?.userId],
    );
    const user = result.rows[0];

    if (!user) {
      res.status(401).json({
        message: "Rider account could not be found.",
      });
      return;
    }

    res.status(200).json(buildRiderAuthResponse(user));
  } catch (error) {
    next(error);
  }
});

riderRouter.get("/rider-deliveries", requireRiderAuth, async (_req, res, next) => {
  try {
    res.status(200).json({
      deliveries: await getRiderDeliveries(),
    });
  } catch (error) {
    next(error);
  }
});

riderRouter.get("/rider-deliveries/:deliveryId", requireRiderAuth, async (req, res, next) => {
  try {
    const deliveries = await getRiderDeliveries(req.params.deliveryId);
    const delivery = deliveries[0];

    if (!delivery) {
      res.status(404).json({
        message: "Delivery not found.",
      });
      return;
    }

    res.status(200).json({
      delivery,
    });
  } catch (error) {
    next(error);
  }
});

riderRouter.patch("/rider-deliveries/:deliveryId/status", requireRiderAuth, async (req, res, next) => {
  const { status } = req.body as {
    status?: RiderDeliveryStatus;
  };

  if (!status || !["available", "accepted", "picked-up", "delivered"].includes(status)) {
    res.status(400).json({
      message: "Valid delivery status is required.",
    });
    return;
  }

  const nextOrderStatus = status === "picked-up" ? "out_for_delivery" : status === "delivered" ? "delivered" : undefined;
  const nextRiderStatus = status === "available" ? "unassigned" : status === "picked-up" ? "picked_up" : status;

  try {
    await ensureRiderOrderColumns();
    const result = await dbPool.query<{ id: string }>(
      `
        UPDATE orders
        SET rider_status = $1,
            status = COALESCE($2::order_status, status),
            updated_at = CURRENT_TIMESTAMP
        WHERE id = $3
        RETURNING id
      `,
      [nextRiderStatus, nextOrderStatus ?? null, req.params.deliveryId],
    );

    if (!result.rows.length) {
      res.status(404).json({
        message: "Delivery not found.",
      });
      return;
    }

    const deliveries = await getRiderDeliveries(req.params.deliveryId);
    res.status(200).json({
      delivery: deliveries[0],
    });
  } catch (error) {
    next(error);
  }
});
