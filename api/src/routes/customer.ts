import { randomBytes } from "crypto";
import { Router } from "express";

import { dbPool } from "../db/pool";
import { requireCustomerAuth, type CustomerAuthRequest } from "../middleware/customerAuth";
import { createAuthToken } from "../utils/authToken";
import { hashPassword, verifyPassword } from "../utils/password";

type CustomerUserRow = {
  id: string;
  full_name: string;
  email: string;
  phone_number: string;
  password_hash: string;
};

type CustomerOrderRow = {
  id: string;
  payment_reference: string | null;
  created_at: string;
  vendor_id: string;
  business_name: string;
  estimated_delivery_time: string;
  delivery_address: string;
  delivery_address_label: string | null;
  delivery_city: string | null;
  delivery_notes: string | null;
  delivery_option: string | null;
  payment_method: string | null;
  payment_status: string;
  subtotal: string | number;
  service_fee: string | number | null;
  delivery_fee: string | number | null;
  status: string;
};

type CustomerOrderItemRow = {
  order_id: string;
  menu_item_id: string | null;
  name: string | null;
  description: string | null;
  category: string | null;
  quantity: number;
  price_at_purchase: string | number;
};

type MenuPriceRow = {
  id: string;
  vendor_id: string;
  name: string;
  description: string | null;
  category: string | null;
  price: string | number;
  is_available: boolean;
};

type CartItemRow = {
  vendor_id: string;
  business_name: string;
  estimated_delivery_time: string;
  minimum_order_amount: string | number | null;
  menu_item_id: string;
  name: string;
  description: string | null;
  category: string | null;
  price: string | number;
  is_available: boolean;
  quantity: number;
};

type VendorCheckoutRow = {
  id: string;
  business_name: string;
  estimated_delivery_time: string;
  is_active: boolean;
  minimum_order_amount: string | number | null;
};

type CustomerAddressRow = {
  id: string;
  label: string;
  street_address: string;
  city: string;
  delivery_note: string | null;
  is_default: boolean;
};

export const customerRouter = Router();

async function ensureCustomerAddressesTable() {
  await dbPool.query('CREATE EXTENSION IF NOT EXISTS "uuid-ossp"');
  await dbPool.query(`
    CREATE TABLE IF NOT EXISTS customer_addresses (
      id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
      customer_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      label VARCHAR(80) NOT NULL,
      street_address TEXT NOT NULL,
      city VARCHAR(100) NOT NULL,
      delivery_note TEXT,
      is_default BOOLEAN DEFAULT false,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
    )
  `);
  await dbPool.query("CREATE INDEX IF NOT EXISTS idx_customer_addresses_customer ON customer_addresses(customer_id)");
  await dbPool.query("CREATE UNIQUE INDEX IF NOT EXISTS idx_customer_addresses_single_default ON customer_addresses(customer_id) WHERE is_default = true");
}

async function ensureCustomerOrderColumns() {
  await dbPool.query("ALTER TABLE orders ADD COLUMN IF NOT EXISTS delivery_address_label VARCHAR(80) DEFAULT 'Delivery address'");
  await dbPool.query("ALTER TABLE orders ADD COLUMN IF NOT EXISTS delivery_city VARCHAR(100)");
  await dbPool.query("ALTER TABLE orders ADD COLUMN IF NOT EXISTS delivery_option VARCHAR(30) DEFAULT 'standard'");
  await dbPool.query("ALTER TABLE orders ADD COLUMN IF NOT EXISTS payment_method VARCHAR(30) DEFAULT 'card'");
  await dbPool.query("ALTER TABLE orders ADD COLUMN IF NOT EXISTS service_fee NUMERIC(10, 2) DEFAULT 0.00");
}

async function ensureCustomerCartTable() {
  await dbPool.query('CREATE EXTENSION IF NOT EXISTS "uuid-ossp"');
  await dbPool.query(`
    CREATE TABLE IF NOT EXISTS customer_cart_items (
      customer_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      vendor_id UUID NOT NULL REFERENCES vendors(id) ON DELETE CASCADE,
      menu_item_id UUID NOT NULL REFERENCES menu_items(id) ON DELETE CASCADE,
      quantity INTEGER NOT NULL CHECK (quantity > 0),
      created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (customer_id, menu_item_id)
    )
  `);
  await dbPool.query("CREATE INDEX IF NOT EXISTS idx_customer_cart_items_customer ON customer_cart_items(customer_id)");
}

function buildCustomerAuthResponse(user: CustomerUserRow) {
  return {
    token: createAuthToken({
      userId: user.id,
      role: "customer",
    }),
    user: {
      id: user.id,
      fullName: user.full_name,
      email: user.email,
      phoneNumber: user.phone_number,
    },
  };
}

function formatMoney(value: string | number) {
  return `₦${Number(value).toLocaleString("en-NG")}`;
}

function mapCustomerOrderStatus(status: string) {
  const statuses: Record<string, string> = {
    pending: "placed",
    accepted: "confirmed",
    preparing: "preparing",
    out_for_delivery: "on-the-way",
    delivered: "delivered",
    cancelled: "cancelled",
  };

  return statuses[status] ?? "placed";
}

function mapPaymentMethod(paymentMethod: string | null) {
  return ["card", "transfer", "cash"].includes(paymentMethod ?? "") ? paymentMethod : "card";
}

function mapDeliveryOption(deliveryOption: string | null) {
  return deliveryOption === "priority" ? "priority" : "standard";
}

function formatCustomerOrder(row: CustomerOrderRow, orderItems: CustomerOrderItemRow[]) {
  const items = orderItems.filter((item) => item.order_id === row.id);

  return {
    id: row.id,
    reference: row.payment_reference ?? `NE-${row.id.slice(0, 8).toUpperCase()}`,
    placedAt: row.created_at,
    restaurant: {
      id: row.vendor_id,
      name: row.business_name,
      estimatedDeliveryTime: row.estimated_delivery_time,
    },
    items: items.map((item) => ({
      item: {
        id: item.menu_item_id ?? "",
        name: item.name ?? "Menu item",
        description: item.description ?? "",
        category: item.category ?? "Meal",
        price: formatMoney(item.price_at_purchase),
        isAvailable: true,
      },
      quantity: item.quantity,
    })),
    address: {
      id: "",
      label: row.delivery_address_label ?? "Delivery address",
      streetAddress: row.delivery_address,
      city: row.delivery_city ?? "",
      deliveryNote: row.delivery_notes ?? "",
      isDefault: false,
    },
    deliveryNote: row.delivery_notes ?? "",
    deliveryOption: mapDeliveryOption(row.delivery_option),
    paymentOption: mapPaymentMethod(row.payment_method),
    paymentStatus: formatStatus(row.payment_status),
    subtotal: Number(row.subtotal),
    serviceFee: Number(row.service_fee ?? 0),
    deliveryFee: row.delivery_fee === null ? null : Number(row.delivery_fee),
    status: mapCustomerOrderStatus(row.status),
  };
}

function formatStatus(status: string) {
  return status
    .split("_")
    .map((word) => `${word.charAt(0).toUpperCase()}${word.slice(1)}`)
    .join(" ");
}

function formatCustomerAddress(row: CustomerAddressRow) {
  return {
    id: row.id,
    label: row.label,
    streetAddress: row.street_address,
    city: row.city,
    deliveryNote: row.delivery_note ?? "",
    isDefault: row.is_default,
  };
}

function formatCustomerCart(rows: CartItemRow[]) {
  const firstItem = rows[0];

  if (!firstItem) {
    return {
      restaurant: null,
      items: [],
    };
  }

  return {
    restaurant: {
      id: firstItem.vendor_id,
      name: firstItem.business_name,
      estimatedDeliveryTime: firstItem.estimated_delivery_time,
      minimumOrder: formatMoney(firstItem.minimum_order_amount ?? 0),
    },
    items: rows.map((item) => ({
      item: {
        id: item.menu_item_id,
        name: item.name,
        description: item.description ?? "",
        category: item.category ?? "Meal",
        price: formatMoney(item.price),
        isAvailable: item.is_available,
      },
      quantity: item.quantity,
    })),
  };
}

async function getCustomerCart(userId: string) {
  await ensureCustomerCartTable();
  const result = await dbPool.query<CartItemRow>(
    `
      SELECT
        customer_cart_items.vendor_id,
        vendors.business_name,
        vendors.estimated_delivery_time,
        vendors.minimum_order_amount,
        customer_cart_items.menu_item_id,
        menu_items.name,
        menu_items.description,
        menu_items.category,
        menu_items.price,
        menu_items.is_available,
        customer_cart_items.quantity
      FROM customer_cart_items
      JOIN vendors ON vendors.id = customer_cart_items.vendor_id
      JOIN menu_items ON menu_items.id = customer_cart_items.menu_item_id
      WHERE customer_cart_items.customer_id = $1
      ORDER BY customer_cart_items.created_at ASC
    `,
    [userId],
  );

  return formatCustomerCart(result.rows);
}

async function getCustomerOrders(userId: string, orderId?: string) {
  await ensureCustomerOrderColumns();

  const parameters = orderId ? [userId, orderId] : [userId];
  const filter = orderId ? "AND orders.id = $2" : "";
  const orderResult = await dbPool.query<CustomerOrderRow>(
    `
      SELECT
        orders.id,
        orders.payment_reference,
        orders.created_at::text,
        vendors.id AS vendor_id,
        vendors.business_name,
        vendors.estimated_delivery_time,
        orders.delivery_address,
        orders.delivery_address_label,
        orders.delivery_city,
        orders.delivery_notes,
        orders.delivery_option,
        orders.payment_method,
        orders.payment_status,
        orders.total_amount - COALESCE(orders.service_fee, 0) AS subtotal,
        orders.service_fee,
        NULL::numeric AS delivery_fee,
        orders.status
      FROM orders
      JOIN vendors ON vendors.id = orders.vendor_id
      WHERE orders.customer_id = $1
      ${filter}
      ORDER BY orders.created_at DESC
    `,
    parameters,
  );

  if (!orderResult.rows.length) {
    return [];
  }

  const orderIds = orderResult.rows.map((order: CustomerOrderRow) => order.id);
  const itemsResult = await dbPool.query<CustomerOrderItemRow>(
    `
      SELECT
        order_items.order_id,
        order_items.menu_item_id,
        menu_items.name,
        menu_items.description,
        menu_items.category,
        order_items.quantity,
        order_items.price_at_purchase
      FROM order_items
      LEFT JOIN menu_items ON menu_items.id = order_items.menu_item_id
      WHERE order_items.order_id = ANY($1::uuid[])
      ORDER BY order_items.created_at ASC
    `,
    [orderIds],
  );

  return orderResult.rows.map((order: CustomerOrderRow) => formatCustomerOrder(order, itemsResult.rows));
}

customerRouter.post("/customer-auth/signup", async (req, res, next) => {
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

    const result = await dbPool.query<CustomerUserRow>(
      `
        INSERT INTO users (full_name, email, phone_number, password_hash, role)
        VALUES ($1, $2, $3, $4, 'customer')
        RETURNING id, full_name, email, phone_number, password_hash
      `,
      [fullName.trim(), email.trim().toLowerCase(), phone.trim(), hashPassword(password)],
    );

    res.status(201).json(buildCustomerAuthResponse(result.rows[0]));
  } catch (error) {
    next(error);
  }
});

customerRouter.post("/customer-auth/login", async (req, res, next) => {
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
    const result = await dbPool.query<CustomerUserRow>(
      `
        SELECT id, full_name, email, phone_number, password_hash
        FROM users
        WHERE email = $1
          AND role = 'customer'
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

    res.status(200).json(buildCustomerAuthResponse(user));
  } catch (error) {
    next(error);
  }
});

customerRouter.get("/customer-auth/me", requireCustomerAuth, async (req: CustomerAuthRequest, res, next) => {
  try {
    const result = await dbPool.query<CustomerUserRow>(
      `
        SELECT id, full_name, email, phone_number, password_hash
        FROM users
        WHERE id = $1
          AND role = 'customer'
        LIMIT 1
      `,
      [req.customerAuth?.userId],
    );
    const user = result.rows[0];

    if (!user) {
      res.status(401).json({
        message: "Customer account could not be found.",
      });
      return;
    }

    res.status(200).json(buildCustomerAuthResponse(user));
  } catch (error) {
    next(error);
  }
});

customerRouter.get("/customer-cart", requireCustomerAuth, async (req: CustomerAuthRequest, res, next) => {
  try {
    res.status(200).json({
      cart: await getCustomerCart(req.customerAuth?.userId ?? ""),
    });
  } catch (error) {
    next(error);
  }
});

customerRouter.put("/customer-cart", requireCustomerAuth, async (req: CustomerAuthRequest, res, next) => {
  const { restaurantId, items } = req.body as {
    restaurantId?: string | null;
    items?: Array<{ itemId?: string; quantity?: number }>;
  };

  if (!restaurantId || !items?.length) {
    try {
      await ensureCustomerCartTable();
      await dbPool.query("DELETE FROM customer_cart_items WHERE customer_id = $1", [req.customerAuth?.userId]);
      res.status(200).json({
        cart: {
          restaurant: null,
          items: [],
        },
      });
    } catch (error) {
      next(error);
    }
    return;
  }

  if (items.some((item) => !item.itemId || !Number.isInteger(item.quantity) || Number(item.quantity) < 1)) {
    res.status(400).json({
      message: "Cart items must contain valid quantities.",
    });
    return;
  }

  const client = await dbPool.connect();

  try {
    await ensureCustomerCartTable();
    await client.query("BEGIN");
    const vendorResult = await client.query<{ id: string }>("SELECT id FROM vendors WHERE id = $1 LIMIT 1", [restaurantId]);

    if (!vendorResult.rows.length) {
      await client.query("ROLLBACK");
      res.status(404).json({
        message: "Restaurant not found.",
      });
      return;
    }

    const itemIds = items.map((item) => item.itemId as string);
    const itemResult = await client.query<{ id: string }>(
      `
        SELECT id
        FROM menu_items
        WHERE vendor_id = $1
          AND id = ANY($2::uuid[])
      `,
      [restaurantId, itemIds],
    );

    if (itemResult.rows.length !== new Set(itemIds).size) {
      await client.query("ROLLBACK");
      res.status(400).json({
        message: "One or more cart items do not belong to this restaurant.",
      });
      return;
    }

    await client.query("DELETE FROM customer_cart_items WHERE customer_id = $1", [req.customerAuth?.userId]);

    for (const item of items) {
      await client.query(
        `
          INSERT INTO customer_cart_items (customer_id, vendor_id, menu_item_id, quantity)
          VALUES ($1, $2, $3, $4)
        `,
        [req.customerAuth?.userId, restaurantId, item.itemId, item.quantity],
      );
    }

    await client.query("COMMIT");
    res.status(200).json({
      cart: await getCustomerCart(req.customerAuth?.userId ?? ""),
    });
  } catch (error) {
    await client.query("ROLLBACK");
    next(error);
  } finally {
    client.release();
  }
});

customerRouter.delete("/customer-cart", requireCustomerAuth, async (req: CustomerAuthRequest, res, next) => {
  try {
    await ensureCustomerCartTable();
    await dbPool.query("DELETE FROM customer_cart_items WHERE customer_id = $1", [req.customerAuth?.userId]);
    res.status(200).json({
      cart: {
        restaurant: null,
        items: [],
      },
    });
  } catch (error) {
    next(error);
  }
});

customerRouter.get("/customer-addresses", requireCustomerAuth, async (req: CustomerAuthRequest, res, next) => {
  try {
    await ensureCustomerAddressesTable();
    const result = await dbPool.query<CustomerAddressRow>(
      `
        SELECT id, label, street_address, city, delivery_note, is_default
        FROM customer_addresses
        WHERE customer_id = $1
        ORDER BY is_default DESC, created_at ASC
      `,
      [req.customerAuth?.userId],
    );

    res.status(200).json({
      addresses: result.rows.map(formatCustomerAddress),
    });
  } catch (error) {
    next(error);
  }
});

customerRouter.post("/customer-addresses", requireCustomerAuth, async (req: CustomerAuthRequest, res, next) => {
  const { label, streetAddress, city, deliveryNote, isDefault } = req.body as {
    label?: string;
    streetAddress?: string;
    city?: string;
    deliveryNote?: string;
    isDefault?: boolean;
  };

  if (!label?.trim() || !streetAddress?.trim() || !city?.trim()) {
    res.status(400).json({
      message: "Address label, street address, and city are required.",
    });
    return;
  }

  const client = await dbPool.connect();

  try {
    await ensureCustomerAddressesTable();
    await client.query("BEGIN");
    const countResult = await client.query<{ address_count: string }>(
      "SELECT COUNT(*) AS address_count FROM customer_addresses WHERE customer_id = $1",
      [req.customerAuth?.userId],
    );
    const shouldSetDefault = Boolean(isDefault) || Number(countResult.rows[0].address_count) === 0;

    if (shouldSetDefault) {
      await client.query("UPDATE customer_addresses SET is_default = false, updated_at = CURRENT_TIMESTAMP WHERE customer_id = $1", [
        req.customerAuth?.userId,
      ]);
    }

    const result = await client.query<CustomerAddressRow>(
      `
        INSERT INTO customer_addresses (customer_id, label, street_address, city, delivery_note, is_default)
        VALUES ($1, $2, $3, $4, $5, $6)
        RETURNING id, label, street_address, city, delivery_note, is_default
      `,
      [
        req.customerAuth?.userId,
        label.trim(),
        streetAddress.trim(),
        city.trim(),
        deliveryNote?.trim() || null,
        shouldSetDefault,
      ],
    );

    await client.query("COMMIT");
    res.status(201).json({
      address: formatCustomerAddress(result.rows[0]),
    });
  } catch (error) {
    await client.query("ROLLBACK");
    next(error);
  } finally {
    client.release();
  }
});

customerRouter.patch("/customer-addresses/:addressId", requireCustomerAuth, async (req: CustomerAuthRequest, res, next) => {
  const { label, streetAddress, city, deliveryNote, isDefault } = req.body as {
    label?: string;
    streetAddress?: string;
    city?: string;
    deliveryNote?: string;
    isDefault?: boolean;
  };

  if (!label?.trim() || !streetAddress?.trim() || !city?.trim()) {
    res.status(400).json({
      message: "Address label, street address, and city are required.",
    });
    return;
  }

  const client = await dbPool.connect();

  try {
    await ensureCustomerAddressesTable();
    await client.query("BEGIN");
    const existingResult = await client.query<CustomerAddressRow>(
      `
        SELECT id, label, street_address, city, delivery_note, is_default
        FROM customer_addresses
        WHERE id = $1 AND customer_id = $2
        LIMIT 1
      `,
      [req.params.addressId, req.customerAuth?.userId],
    );
    const existingAddress = existingResult.rows[0];

    if (!existingAddress) {
      await client.query("ROLLBACK");
      res.status(404).json({
        message: "Address not found.",
      });
      return;
    }

    const shouldSetDefault = Boolean(isDefault) || existingAddress.is_default;

    if (shouldSetDefault) {
      await client.query("UPDATE customer_addresses SET is_default = false, updated_at = CURRENT_TIMESTAMP WHERE customer_id = $1", [
        req.customerAuth?.userId,
      ]);
    }

    const result = await client.query<CustomerAddressRow>(
      `
        UPDATE customer_addresses
        SET label = $1,
            street_address = $2,
            city = $3,
            delivery_note = $4,
            is_default = $5,
            updated_at = CURRENT_TIMESTAMP
        WHERE id = $6
          AND customer_id = $7
        RETURNING id, label, street_address, city, delivery_note, is_default
      `,
      [
        label.trim(),
        streetAddress.trim(),
        city.trim(),
        deliveryNote?.trim() || null,
        shouldSetDefault,
        req.params.addressId,
        req.customerAuth?.userId,
      ],
    );
    await client.query("COMMIT");
    res.status(200).json({
      address: formatCustomerAddress(result.rows[0]),
    });
  } catch (error) {
    await client.query("ROLLBACK");
    next(error);
  } finally {
    client.release();
  }
});

customerRouter.patch("/customer-addresses/:addressId/default", requireCustomerAuth, async (req: CustomerAuthRequest, res, next) => {
  const client = await dbPool.connect();

  try {
    await ensureCustomerAddressesTable();
    await client.query("BEGIN");
    await client.query("UPDATE customer_addresses SET is_default = false, updated_at = CURRENT_TIMESTAMP WHERE customer_id = $1", [
      req.customerAuth?.userId,
    ]);
    const result = await client.query<CustomerAddressRow>(
      `
        UPDATE customer_addresses
        SET is_default = true, updated_at = CURRENT_TIMESTAMP
        WHERE id = $1
          AND customer_id = $2
        RETURNING id, label, street_address, city, delivery_note, is_default
      `,
      [req.params.addressId, req.customerAuth?.userId],
    );

    if (!result.rows.length) {
      await client.query("ROLLBACK");
      res.status(404).json({
        message: "Address not found.",
      });
      return;
    }

    await client.query("COMMIT");
    res.status(200).json({
      address: formatCustomerAddress(result.rows[0]),
    });
  } catch (error) {
    await client.query("ROLLBACK");
    next(error);
  } finally {
    client.release();
  }
});

customerRouter.delete("/customer-addresses/:addressId", requireCustomerAuth, async (req: CustomerAuthRequest, res, next) => {
  const client = await dbPool.connect();

  try {
    await ensureCustomerAddressesTable();
    await client.query("BEGIN");
    const deletedResult = await client.query<CustomerAddressRow>(
      `
        DELETE FROM customer_addresses
        WHERE id = $1
          AND customer_id = $2
        RETURNING id, label, street_address, city, delivery_note, is_default
      `,
      [req.params.addressId, req.customerAuth?.userId],
    );
    const deletedAddress = deletedResult.rows[0];

    if (!deletedAddress) {
      await client.query("ROLLBACK");
      res.status(404).json({
        message: "Address not found.",
      });
      return;
    }

    if (deletedAddress.is_default) {
      await client.query(
        `
          UPDATE customer_addresses
          SET is_default = true, updated_at = CURRENT_TIMESTAMP
          WHERE id = (
            SELECT id
            FROM customer_addresses
            WHERE customer_id = $1
            ORDER BY created_at ASC
            LIMIT 1
          )
        `,
        [req.customerAuth?.userId],
      );
    }

    await client.query("COMMIT");
    res.status(200).json({
      address: formatCustomerAddress(deletedAddress),
    });
  } catch (error) {
    await client.query("ROLLBACK");
    next(error);
  } finally {
    client.release();
  }
});

customerRouter.post("/customer-orders", requireCustomerAuth, async (req: CustomerAuthRequest, res, next) => {
  const { restaurantId, items, addressId, deliveryNote, deliveryOption, paymentOption } = req.body as {
    restaurantId?: string;
    items?: Array<{ itemId?: string; quantity?: number }>;
    addressId?: string;
    deliveryNote?: string;
    deliveryOption?: string;
    paymentOption?: string;
  };

  if (
    !restaurantId ||
    !items?.length ||
    !addressId ||
    !["standard", "priority"].includes(deliveryOption ?? "") ||
    !["card", "transfer", "cash"].includes(paymentOption ?? "")
  ) {
    res.status(400).json({
      message: "Restaurant, menu items, saved delivery address, delivery option, and payment method are required.",
    });
    return;
  }

  if (items.some((item) => !item.itemId || !Number.isInteger(item.quantity) || Number(item.quantity) < 1)) {
    res.status(400).json({
      message: "Order items must contain valid quantities.",
    });
    return;
  }

  const client = await dbPool.connect();

  try {
    await ensureCustomerOrderColumns();
    await ensureCustomerAddressesTable();
    await client.query("BEGIN");
    const addressResult = await client.query<CustomerAddressRow>(
      `
        SELECT id, label, street_address, city, delivery_note, is_default
        FROM customer_addresses
        WHERE id = $1
          AND customer_id = $2
        LIMIT 1
      `,
      [addressId, req.customerAuth?.userId],
    );
    const address = addressResult.rows[0];

    if (!address) {
      await client.query("ROLLBACK");
      res.status(400).json({
        message: "Choose a valid saved delivery address.",
      });
      return;
    }

    const vendorResult = await client.query<VendorCheckoutRow>(
      `
        SELECT id, business_name, estimated_delivery_time, is_active, minimum_order_amount
        FROM vendors
        WHERE id = $1
        LIMIT 1
      `,
      [restaurantId],
    );
    const vendor = vendorResult.rows[0];

    if (!vendor || !vendor.is_active) {
      await client.query("ROLLBACK");
      res.status(400).json({
        message: "This restaurant is not currently accepting orders.",
      });
      return;
    }

    const itemIds = items.map((item) => item.itemId as string);
    const itemResult = await client.query<MenuPriceRow>(
      `
        SELECT id, vendor_id, name, description, category, price, is_available
        FROM menu_items
        WHERE vendor_id = $1
          AND id = ANY($2::uuid[])
      `,
      [restaurantId, itemIds],
    );

    if (itemResult.rows.length !== new Set(itemIds).size || itemResult.rows.some((item: MenuPriceRow) => !item.is_available)) {
      await client.query("ROLLBACK");
      res.status(400).json({
        message: "One or more selected meals are unavailable.",
      });
      return;
    }

    const subtotal = items.reduce((total, item) => {
      const menuItem = itemResult.rows.find((candidate: MenuPriceRow) => candidate.id === item.itemId);
      return total + Number(menuItem?.price ?? 0) * Number(item.quantity);
    }, 0);
    const minimumOrderAmount = Number(vendor.minimum_order_amount ?? 0);

    if (subtotal < minimumOrderAmount) {
      await client.query("ROLLBACK");
      res.status(400).json({
        message: `This restaurant requires a minimum order of ${formatMoney(minimumOrderAmount)}.`,
      });
      return;
    }

    const serviceFee = Math.round(subtotal * 0.05);
    const totalAmount = subtotal + serviceFee;
    const paymentReference = `NE-${randomBytes(5).toString("hex").toUpperCase()}`;
    const orderResult = await client.query<{ id: string }>(
      `
        INSERT INTO orders (
          customer_id,
          vendor_id,
          total_amount,
          delivery_address,
          delivery_address_label,
          delivery_city,
          delivery_notes,
          delivery_option,
          payment_method,
          service_fee,
          payment_reference
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
        RETURNING id
      `,
      [
        req.customerAuth?.userId,
        restaurantId,
        totalAmount,
        address.street_address,
        address.label,
        address.city,
        deliveryNote?.trim() || address.delivery_note || null,
        deliveryOption,
        paymentOption,
        serviceFee,
        paymentReference,
      ],
    );
    const orderId = orderResult.rows[0].id;

    for (const item of items) {
      const menuItem = itemResult.rows.find((candidate: MenuPriceRow) => candidate.id === item.itemId);

      await client.query(
        `
          INSERT INTO order_items (order_id, menu_item_id, quantity, price_at_purchase)
          VALUES ($1, $2, $3, $4)
        `,
        [orderId, item.itemId, item.quantity, menuItem?.price],
      );
    }

    await client.query("COMMIT");
    const [createdOrder] = await getCustomerOrders(req.customerAuth?.userId ?? "", orderId);
    res.status(201).json({
      order: createdOrder,
    });
  } catch (error) {
    await client.query("ROLLBACK");
    next(error);
  } finally {
    client.release();
  }
});

customerRouter.get("/customer-orders", requireCustomerAuth, async (req: CustomerAuthRequest, res, next) => {
  try {
    const orders = await getCustomerOrders(req.customerAuth?.userId ?? "");
    res.status(200).json({
      orders,
    });
  } catch (error) {
    next(error);
  }
});

customerRouter.get("/customer-orders/:orderId", requireCustomerAuth, async (req: CustomerAuthRequest, res, next) => {
  try {
    const [order] = await getCustomerOrders(req.customerAuth?.userId ?? "", req.params.orderId);

    if (!order) {
      res.status(404).json({
        message: "Order not found.",
      });
      return;
    }

    res.status(200).json({
      order,
    });
  } catch (error) {
    next(error);
  }
});
