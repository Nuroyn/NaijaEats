import { randomBytes } from "crypto";
import { Router } from "express";
import { mkdir, writeFile } from "fs/promises";
import path from "path";

import { dbPool } from "../db/pool";
import { requireRestaurantAuth, type RestaurantAuthRequest } from "../middleware/restaurantAuth";
import { createAuthToken } from "../utils/authToken";
import { hashPassword, verifyPassword } from "../utils/password";

type UserRow = {
  id: string;
  full_name: string;
  email: string;
  phone_number: string;
  password_hash: string;
};

type VendorRow = {
  id: string;
  business_name: string;
  address: string;
  is_active: boolean;
};

type RestaurantSettingsRow = {
  estimated_delivery_time: string;
  is_active: boolean;
  opening_hours: string | null;
  minimum_order_amount: string | number | null;
  restaurant_phone: string | null;
  address: string;
  tax_rate: string | number | null;
  service_fee: string | number | null;
  auto_accept_orders: boolean | null;
};

type MenuItemRow = {
  id: string;
  name: string;
  category: string | null;
  description: string | null;
  price: string | number;
  discount_price: string | number | null;
  prep_time: string | null;
  image_url: string | null;
  is_popular: boolean;
  stock_limit: number | null;
  is_available: boolean;
  sort_order: number | null;
};

type MenuCategoryRow = {
  id: string;
  name: string;
  sort_order: number | null;
};

type EarningsRow = {
  available_balance: string | number | null;
  today_sales: string | number | null;
  today_orders: string | number | null;
  week_sales: string | number | null;
  week_orders: string | number | null;
};

type DashboardOverviewRow = {
  today_sales: string | number | null;
  today_orders: string | number | null;
  active_orders: string | number | null;
  average_prep_minutes: string | number | null;
};

type OrderHistoryRow = {
  id: string;
  customer_name: string | null;
  items: string | null;
  total_amount: string | number;
  status: string;
  payment_status: string;
  created_at: string;
};

type DashboardOrderRow = {
  id: string;
  customer_name: string | null;
  items: string | null;
  total_amount: string | number;
  status: string;
  created_at: string;
};

type OrderDetailRow = {
  id: string;
  customer_name: string | null;
  customer_phone: string | null;
  delivery_address: string;
  delivery_notes: string | null;
  total_amount: string | number;
  status: string;
  payment_status: string;
  payment_reference: string | null;
  rider_status: string | null;
  created_at: string;
  updated_at: string;
};

type OrderDetailItemRow = {
  id: string;
  name: string | null;
  quantity: number;
  unit_price: string | number;
  line_total: string | number;
};

type SettlementAccountRow = {
  bank_name: string;
  account_number: string;
  account_name: string;
  payout_schedule: string | null;
};

type VerificationRow = {
  item_key: string;
  label: string;
  status: string;
  document_url: string | null;
  document_name: string | null;
  document_mime_type: string | null;
  uploaded_at: string | null;
};

type StaffMemberRow = {
  id: string;
  full_name: string;
  email: string | null;
  role: string;
  access_level: string;
  status: string;
  invite_token?: string | null;
  invite_expires_at?: string | null;
};

type StaffInviteRow = StaffMemberRow & {
  vendor_id: string;
  business_name: string;
  address: string;
  is_active: boolean;
};

type PasswordResetRow = {
  user_id: string;
  full_name: string;
  email: string;
};

export const restaurantAuthRouter = Router();
const uploadDirectory = path.resolve(process.cwd(), "uploads", "vendor-documents");
const mealPhotoDirectory = path.resolve(process.cwd(), "uploads", "meal-photos");

async function ensureSettlementAccountsTable() {
  await dbPool.query(`
    CREATE TABLE IF NOT EXISTS vendor_settlement_accounts (
      vendor_id UUID PRIMARY KEY REFERENCES vendors(id) ON DELETE CASCADE,
      bank_name VARCHAR(120) NOT NULL,
      account_number VARCHAR(20) NOT NULL,
      account_name VARCHAR(150) NOT NULL,
      payout_schedule VARCHAR(80) DEFAULT 'Weekly Friday',
      updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
    )
  `);
}

async function ensureVendorVerificationsTable() {
  await dbPool.query('CREATE EXTENSION IF NOT EXISTS "uuid-ossp"');

  await dbPool.query(`
    CREATE TABLE IF NOT EXISTS vendor_verifications (
      id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
      vendor_id UUID REFERENCES vendors(id) ON DELETE CASCADE,
      item_key VARCHAR(80) NOT NULL,
      label VARCHAR(120) NOT NULL,
      status VARCHAR(40) DEFAULT 'pending_review',
      document_url TEXT,
      document_name VARCHAR(255),
      document_mime_type VARCHAR(120),
      uploaded_at TIMESTAMP WITH TIME ZONE,
      updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
      UNIQUE (vendor_id, item_key)
    )
  `);

  await dbPool.query("ALTER TABLE vendor_verifications ADD COLUMN IF NOT EXISTS document_url TEXT");
  await dbPool.query("ALTER TABLE vendor_verifications ADD COLUMN IF NOT EXISTS document_name VARCHAR(255)");
  await dbPool.query("ALTER TABLE vendor_verifications ADD COLUMN IF NOT EXISTS document_mime_type VARCHAR(120)");
  await dbPool.query("ALTER TABLE vendor_verifications ADD COLUMN IF NOT EXISTS uploaded_at TIMESTAMP WITH TIME ZONE");
}

async function ensureVendorStaffMembersTable() {
  await dbPool.query('CREATE EXTENSION IF NOT EXISTS "uuid-ossp"');

  await dbPool.query(`
    CREATE TABLE IF NOT EXISTS vendor_staff_members (
      id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
      vendor_id UUID REFERENCES vendors(id) ON DELETE CASCADE,
      user_id UUID REFERENCES users(id) ON DELETE SET NULL,
      full_name VARCHAR(120) NOT NULL,
      email VARCHAR(150) NOT NULL,
      role VARCHAR(80) NOT NULL,
      access_level VARCHAR(120) NOT NULL,
      status VARCHAR(40) DEFAULT 'invited',
      invite_token VARCHAR(160) UNIQUE,
      invite_expires_at TIMESTAMP WITH TIME ZONE,
      accepted_at TIMESTAMP WITH TIME ZONE,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await dbPool.query("ALTER TABLE vendor_staff_members ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES users(id) ON DELETE SET NULL");
  await dbPool.query("ALTER TABLE vendor_staff_members ADD COLUMN IF NOT EXISTS invite_token VARCHAR(160) UNIQUE");
  await dbPool.query("ALTER TABLE vendor_staff_members ADD COLUMN IF NOT EXISTS invite_expires_at TIMESTAMP WITH TIME ZONE");
  await dbPool.query("ALTER TABLE vendor_staff_members ADD COLUMN IF NOT EXISTS accepted_at TIMESTAMP WITH TIME ZONE");
}

async function ensurePasswordResetTokensTable() {
  await dbPool.query('CREATE EXTENSION IF NOT EXISTS "uuid-ossp"');

  await dbPool.query(`
    CREATE TABLE IF NOT EXISTS password_reset_tokens (
      id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
      user_id UUID REFERENCES users(id) ON DELETE CASCADE,
      token VARCHAR(160) UNIQUE NOT NULL,
      expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
      used_at TIMESTAMP WITH TIME ZONE,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
    )
  `);
}

async function ensureMenuItemsColumns() {
  await dbPool.query('CREATE EXTENSION IF NOT EXISTS "uuid-ossp"');
  await dbPool.query("ALTER TABLE menu_items ADD COLUMN IF NOT EXISTS category VARCHAR(80) DEFAULT 'Popular'");
  await dbPool.query("ALTER TABLE menu_items ADD COLUMN IF NOT EXISTS prep_time VARCHAR(50) DEFAULT '25 min'");
  await dbPool.query("ALTER TABLE menu_items ADD COLUMN IF NOT EXISTS image_url TEXT");
  await dbPool.query("ALTER TABLE menu_items ADD COLUMN IF NOT EXISTS is_popular BOOLEAN DEFAULT false");
  await dbPool.query("ALTER TABLE menu_items ADD COLUMN IF NOT EXISTS discount_price NUMERIC(10, 2)");
  await dbPool.query("ALTER TABLE menu_items ADD COLUMN IF NOT EXISTS stock_limit INTEGER");
  await dbPool.query("ALTER TABLE menu_items ADD COLUMN IF NOT EXISTS sort_order INTEGER DEFAULT 0");
}

async function ensureMenuCategoriesTable() {
  await dbPool.query('CREATE EXTENSION IF NOT EXISTS "uuid-ossp"');

  await dbPool.query(`
    CREATE TABLE IF NOT EXISTS menu_categories (
      id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
      vendor_id UUID REFERENCES vendors(id) ON DELETE CASCADE,
      name VARCHAR(80) NOT NULL,
      sort_order INTEGER DEFAULT 0,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
      UNIQUE (vendor_id, name)
    )
  `);
}

async function ensureOrderDetailColumns() {
  await dbPool.query("ALTER TABLE orders ADD COLUMN IF NOT EXISTS delivery_notes TEXT");
  await dbPool.query("ALTER TABLE orders ADD COLUMN IF NOT EXISTS rider_status VARCHAR(80) DEFAULT 'unassigned'");
}

async function ensureRestaurantSettingsColumns() {
  await dbPool.query("ALTER TABLE vendors ADD COLUMN IF NOT EXISTS opening_hours VARCHAR(120) DEFAULT 'Mon-Sun, 9:00 AM - 9:00 PM'");
  await dbPool.query("ALTER TABLE vendors ADD COLUMN IF NOT EXISTS minimum_order_amount NUMERIC(10, 2) DEFAULT 0");
  await dbPool.query("ALTER TABLE vendors ADD COLUMN IF NOT EXISTS restaurant_phone VARCHAR(30)");
  await dbPool.query("ALTER TABLE vendors ADD COLUMN IF NOT EXISTS tax_rate NUMERIC(5, 2) DEFAULT 0");
  await dbPool.query("ALTER TABLE vendors ADD COLUMN IF NOT EXISTS service_fee NUMERIC(10, 2) DEFAULT 0");
  await dbPool.query("ALTER TABLE vendors ADD COLUMN IF NOT EXISTS auto_accept_orders BOOLEAN DEFAULT false");
}

async function seedVendorVerifications(vendorId: string) {
  await dbPool.query(
    `
      INSERT INTO vendor_verifications (vendor_id, item_key, label, status)
      VALUES
        ($1, 'business_registration', 'Business registration', 'pending_review'),
        ($1, 'food_handler_permit', 'Food handler permit', 'pending_review'),
        ($1, 'bank_account', 'Bank account', 'pending_review')
      ON CONFLICT (vendor_id, item_key) DO NOTHING
    `,
    [vendorId],
  );
}

function formatVerificationStatus(status: string) {
  const statusLabels: Record<string, string> = {
    verified: "Verified",
    pending_review: "Pending review",
    rejected: "Rejected",
    missing: "Missing",
  };

  return statusLabels[status] ?? "Pending review";
}

function sanitizeFileName(fileName: string) {
  return fileName
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 120);
}

function formatVerification(row: VerificationRow) {
  return {
    key: row.item_key,
    label: row.label,
    status: formatVerificationStatus(row.status),
    documentName: row.document_name,
    documentMimeType: row.document_mime_type,
    documentUrl: row.document_url,
    uploadedAt: row.uploaded_at,
  };
}

function formatStaffMember(row: StaffMemberRow) {
  return {
    id: row.id,
    name: row.full_name,
    email: row.email,
    role: row.role,
    access: row.access_level,
    status: row.status,
    invitePath: row.invite_token ? `/staff/invite/${row.invite_token}` : null,
    inviteExpiresAt: row.invite_expires_at ?? null,
  };
}

function formatOrderStatus(status: string) {
  return status
    .split("_")
    .filter(Boolean)
    .map((part) => `${part[0]?.toUpperCase() ?? ""}${part.slice(1)}`)
    .join(" ");
}

function formatOrderHistory(row: OrderHistoryRow) {
  return {
    id: row.id,
    customer: row.customer_name ?? "Guest customer",
    items: row.items ?? "Order items unavailable",
    totalAmount: Number(row.total_amount),
    status: formatOrderStatus(row.status),
    paymentStatus: formatOrderStatus(row.payment_status),
    createdAt: row.created_at,
  };
}

function mapDbOrderStatus(status: string) {
  const statusMap: Record<string, string> = {
    pending: "new",
    accepted: "accepted",
    preparing: "preparing",
    out_for_delivery: "ready",
    cancelled: "rejected",
  };

  return statusMap[status] ?? "new";
}

function mapDashboardOrderStatus(status: string) {
  const statusMap: Record<string, string> = {
    new: "pending",
    accepted: "accepted",
    preparing: "preparing",
    ready: "out_for_delivery",
    rejected: "cancelled",
  };

  return statusMap[status] ?? "";
}

function formatDashboardOrder(row: DashboardOrderRow) {
  return {
    id: row.id,
    customerName: row.customer_name ?? "Guest customer",
    items: row.items ? row.items.split(", ") : ["Order items unavailable"],
    total: formatNaira(row.total_amount),
    placedAt: row.created_at,
    status: mapDbOrderStatus(row.status),
  };
}

function formatPaymentStatus(status: string) {
  return formatOrderStatus(status);
}

function formatRiderStatus(status: string | null) {
  return formatOrderStatus(status ?? "unassigned");
}

function buildOrderTimeline(row: OrderDetailRow) {
  const activeStatus = mapDbOrderStatus(row.status);
  const steps = [
    { key: "new", label: "Order placed" },
    { key: "accepted", label: "Restaurant accepted" },
    { key: "preparing", label: "Preparing" },
    { key: "ready", label: "Ready for rider" },
  ];
  const activeIndex = steps.findIndex((step) => step.key === activeStatus);

  if (activeStatus === "rejected") {
    return [
      {
        label: "Order placed",
        status: "completed",
        time: row.created_at,
      },
      {
        label: "Order rejected",
        status: "completed",
        time: row.updated_at,
      },
    ];
  }

  return steps.map((step, index) => ({
    label: step.label,
    status: index <= activeIndex ? "completed" : "pending",
    time: index === 0 ? row.created_at : index === activeIndex ? row.updated_at : null,
  }));
}

function formatOrderDetail(row: OrderDetailRow, items: OrderDetailItemRow[]) {
  return {
    id: row.id,
    customerName: row.customer_name ?? "Guest customer",
    customerPhone: row.customer_phone ?? "Not provided",
    deliveryAddress: row.delivery_address,
    deliveryNotes: row.delivery_notes ?? "No delivery notes",
    total: formatNaira(row.total_amount),
    status: mapDbOrderStatus(row.status),
    paymentStatus: formatPaymentStatus(row.payment_status),
    paymentReference: row.payment_reference ?? "Not available",
    riderStatus: formatRiderStatus(row.rider_status),
    placedAt: row.created_at,
    updatedAt: row.updated_at,
    items: items.map((item) => ({
      id: item.id,
      name: item.name ?? "Menu item",
      quantity: item.quantity,
      unitPrice: formatNaira(item.unit_price),
      lineTotal: formatNaira(item.line_total),
    })),
    timeline: buildOrderTimeline(row),
  };
}

function formatNaira(value: string | number) {
  return `₦${Number(value).toLocaleString("en-NG", {
    maximumFractionDigits: 0,
  })}`;
}

function formatMenuItem(row: MenuItemRow) {
  return {
    id: row.id,
    name: row.name,
    category: row.category ?? "Popular",
    description: row.description ?? "",
    price: formatNaira(row.price),
    discountPrice: row.discount_price === null ? "" : formatNaira(row.discount_price),
    prepTime: row.prep_time ?? "25 min",
    imageUrl: row.image_url ?? "",
    isPopular: row.is_popular,
    stockLimit: row.stock_limit === null ? "" : String(row.stock_limit),
    isAvailable: row.is_available,
    sortOrder: row.sort_order ?? 0,
  };
}

function formatMenuCategory(row: MenuCategoryRow) {
  return {
    id: row.id,
    name: row.name,
    sortOrder: row.sort_order ?? 0,
  };
}

function parseNairaAmount(value: string) {
  const normalizedValue = value.replace(/[^\d.]/g, "");
  const amount = Number(normalizedValue);

  return Number.isNaN(amount) ? null : amount;
}

function parseOptionalNairaAmount(value?: string) {
  if (!value?.trim()) {
    return null;
  }

  return parseNairaAmount(value);
}

function parseOptionalStockLimit(value?: string) {
  if (!value?.trim()) {
    return null;
  }

  const amount = Number(value);

  return Number.isInteger(amount) && amount >= 0 ? amount : null;
}

function formatSettings(row: RestaurantSettingsRow) {
  return {
    estimatedDeliveryTime: row.estimated_delivery_time,
    deliveryPrepTime: row.estimated_delivery_time,
    openingHours: row.opening_hours ?? "Mon-Sun, 9:00 AM - 9:00 PM",
    minimumOrderAmount: formatNaira(row.minimum_order_amount ?? 0),
    restaurantPhone: row.restaurant_phone ?? "",
    address: row.address,
    taxRate: row.tax_rate === null ? "0" : String(Number(row.tax_rate)),
    serviceFee: formatNaira(row.service_fee ?? 0),
    autoAcceptOrders: row.auto_accept_orders ?? false,
    isActive: row.is_active,
  };
}

function escapeCsvValue(value: string | number) {
  const stringValue = String(value);

  if (!/[",\n]/.test(stringValue)) {
    return stringValue;
  }

  return `"${stringValue.replace(/"/g, '""')}"`;
}

function buildAuthResponse(user: UserRow, vendor: VendorRow, staff?: StaffMemberRow | null) {
  return {
    token: createAuthToken({
      userId: user.id,
      vendorId: vendor.id,
      role: "vendor",
    }),
    user: {
      id: user.id,
      fullName: user.full_name,
      email: user.email,
      phoneNumber: user.phone_number,
    },
    vendor: {
      id: vendor.id,
      businessName: vendor.business_name,
      address: vendor.address,
      isActive: vendor.is_active,
    },
    staff: staff
      ? {
          id: staff.id,
          role: staff.role,
          access: staff.access_level,
          status: staff.status,
        }
      : null,
  };
}

restaurantAuthRouter.post("/restaurant-auth/signup", async (req, res, next) => {
  const { restaurantName, ownerName, email, phone, password } = req.body as {
    restaurantName?: string;
    ownerName?: string;
    email?: string;
    phone?: string;
    password?: string;
  };

  const normalizedEmail = email?.trim().toLowerCase();
  const normalizedPhone = phone?.trim();

  if (!restaurantName?.trim() || !ownerName?.trim() || !normalizedEmail || !normalizedPhone || !password) {
    res.status(400).json({
      message: "Restaurant name, owner name, email, phone, and password are required.",
    });
    return;
  }

  const client = await dbPool.connect();

  try {
    await client.query("BEGIN");

    const existingUser = await client.query("SELECT id FROM users WHERE email = $1 OR phone_number = $2", [
      normalizedEmail,
      normalizedPhone,
    ]);

    if (existingUser.rowCount) {
      await client.query("ROLLBACK");
      res.status(409).json({
        message: "A user with this email or phone number already exists.",
      });
      return;
    }

    const userResult = await client.query<UserRow>(
      `
        INSERT INTO users (full_name, email, phone_number, password_hash, role)
        VALUES ($1, $2, $3, $4, 'vendor')
        RETURNING id, full_name, email, phone_number, password_hash
      `,
      [ownerName.trim(), normalizedEmail, normalizedPhone, hashPassword(password)],
    );

    const user = userResult.rows[0];

    const vendorResult = await client.query<VendorRow>(
      `
        INSERT INTO vendors (owner_id, business_name, address, description)
        VALUES ($1, $2, $3, $4)
        RETURNING id, business_name, address, is_active
      `,
      [user.id, restaurantName.trim(), "Address pending", "Restaurant profile pending setup"],
    );

    await client.query("COMMIT");

    res.status(201).json(buildAuthResponse(user, vendorResult.rows[0]));
  } catch (error) {
    await client.query("ROLLBACK");
    next(error);
  } finally {
    client.release();
  }
});

restaurantAuthRouter.post("/restaurant-auth/login", async (req, res, next) => {
  const { email, password } = req.body as {
    email?: string;
    password?: string;
  };

  const normalizedEmail = email?.trim().toLowerCase();

  if (!normalizedEmail || !password) {
    res.status(400).json({
      message: "Email and password are required.",
    });
    return;
  }

  try {
    const ownerResult = await dbPool.query<UserRow & VendorRow & { vendor_id: string }>(
      `
        SELECT
          users.id,
          users.full_name,
          users.email,
          users.phone_number,
          users.password_hash,
          vendors.id AS vendor_id,
          vendors.business_name,
          vendors.address,
          vendors.is_active
        FROM users
        INNER JOIN vendors ON vendors.owner_id = users.id
        WHERE users.email = $1 AND users.role = 'vendor'
        LIMIT 1
      `,
      [normalizedEmail],
    );

    const ownerRow = ownerResult.rows[0];

    if (ownerRow && verifyPassword(password, ownerRow.password_hash)) {
      res.status(200).json(
        buildAuthResponse(ownerRow, {
          id: ownerRow.vendor_id,
          business_name: ownerRow.business_name,
          address: ownerRow.address,
          is_active: ownerRow.is_active,
        }),
      );
      return;
    }

    await ensureVendorStaffMembersTable();

    const staffResult = await dbPool.query<
      UserRow & VendorRow & { vendor_id: string; staff_id: string; staff_role: string; access_level: string; staff_status: string }
    >(
      `
        SELECT
          users.id,
          users.full_name,
          users.email,
          users.phone_number,
          users.password_hash,
          vendors.id AS vendor_id,
          vendors.business_name,
          vendors.address,
          vendors.is_active,
          vendor_staff_members.id AS staff_id,
          vendor_staff_members.role AS staff_role,
          vendor_staff_members.access_level,
          vendor_staff_members.status AS staff_status
        FROM users
        INNER JOIN vendor_staff_members ON vendor_staff_members.user_id = users.id
        INNER JOIN vendors ON vendors.id = vendor_staff_members.vendor_id
        WHERE users.email = $1
          AND users.role = 'vendor'
          AND vendor_staff_members.status = 'active'
        LIMIT 1
      `,
      [normalizedEmail],
    );

    const staffRow = staffResult.rows[0];

    if (!staffRow || !verifyPassword(password, staffRow.password_hash)) {
      res.status(401).json({
        message: "Invalid restaurant email or password.",
      });
      return;
    }

    res.status(200).json(
      buildAuthResponse(
        staffRow,
        {
          id: staffRow.vendor_id,
          business_name: staffRow.business_name,
          address: staffRow.address,
          is_active: staffRow.is_active,
        },
        {
          id: staffRow.staff_id,
          full_name: staffRow.full_name,
          email: staffRow.email,
          role: staffRow.staff_role,
          access_level: staffRow.access_level,
          status: staffRow.staff_status,
        },
      ),
    );
  } catch (error) {
    next(error);
  }
});

restaurantAuthRouter.get(
  "/restaurant-auth/me",
  requireRestaurantAuth,
  async (req: RestaurantAuthRequest, res, next) => {
    try {
      await ensureVendorStaffMembersTable();

      const result = await dbPool.query<
        UserRow &
          VendorRow & {
            vendor_id: string;
            staff_id: string | null;
            staff_role: string | null;
            access_level: string | null;
            staff_status: string | null;
          }
      >(
        `
          SELECT
            users.id,
            users.full_name,
            users.email,
            users.phone_number,
            users.password_hash,
            vendors.id AS vendor_id,
            vendors.business_name,
            vendors.address,
            vendors.is_active,
            vendor_staff_members.id AS staff_id,
            vendor_staff_members.role AS staff_role,
            vendor_staff_members.access_level,
            vendor_staff_members.status AS staff_status
          FROM users
          INNER JOIN vendors ON vendors.id = $2
          LEFT JOIN vendor_staff_members
            ON vendor_staff_members.vendor_id = vendors.id
            AND vendor_staff_members.user_id = users.id
            AND vendor_staff_members.status = 'active'
          WHERE users.id = $1 AND vendors.id = $2
            AND (
              vendors.owner_id = users.id
              OR vendor_staff_members.id IS NOT NULL
            )
          LIMIT 1
        `,
        [req.restaurantAuth?.userId, req.restaurantAuth?.vendorId],
      );

      const row = result.rows[0];

      if (!row) {
        res.status(404).json({
          message: "Restaurant account not found.",
        });
        return;
      }

      res.status(200).json(
        buildAuthResponse(
          row,
          {
            id: row.vendor_id,
            business_name: row.business_name,
            address: row.address,
            is_active: row.is_active,
          },
          row.staff_id
            ? {
                id: row.staff_id,
                full_name: row.full_name,
                email: row.email,
                role: row.staff_role ?? "Staff",
                access_level: row.access_level ?? "Orders only",
                status: row.staff_status ?? "active",
              }
            : null,
        ),
      );
    } catch (error) {
      next(error);
    }
  },
);

restaurantAuthRouter.get(
  "/restaurant-auth/earnings",
  requireRestaurantAuth,
  async (req: RestaurantAuthRequest, res, next) => {
    try {
      const result = await dbPool.query<EarningsRow>(
        `
          SELECT
            COALESCE(
              SUM(total_amount) FILTER (
                WHERE status = 'delivered'
                  AND payment_status = 'completed'
              ),
              0
            ) AS available_balance,
            COALESCE(
              SUM(total_amount) FILTER (
                WHERE created_at >= CURRENT_DATE
                  AND status <> 'cancelled'
              ),
              0
            ) AS today_sales,
            COUNT(*) FILTER (
              WHERE created_at >= CURRENT_DATE
                AND status <> 'cancelled'
            ) AS today_orders,
            COALESCE(
              SUM(total_amount) FILTER (
                WHERE created_at >= date_trunc('week', CURRENT_DATE)
                  AND status <> 'cancelled'
              ),
              0
            ) AS week_sales,
            COUNT(*) FILTER (
              WHERE created_at >= date_trunc('week', CURRENT_DATE)
                AND status <> 'cancelled'
            ) AS week_orders
          FROM orders
          WHERE vendor_id = $1
        `,
        [req.restaurantAuth?.vendorId],
      );

      const row = result.rows[0];

      res.status(200).json({
        availableBalance: Number(row?.available_balance ?? 0),
        todaySales: Number(row?.today_sales ?? 0),
        todayOrders: Number(row?.today_orders ?? 0),
        weekSales: Number(row?.week_sales ?? 0),
        weekOrders: Number(row?.week_orders ?? 0),
      });
    } catch (error) {
      next(error);
    }
  },
);

restaurantAuthRouter.get(
  "/restaurant-auth/overview",
  requireRestaurantAuth,
  async (req: RestaurantAuthRequest, res, next) => {
    try {
      await ensureMenuItemsColumns();

      const result = await dbPool.query<DashboardOverviewRow>(
        `
          SELECT
            COALESCE(
              (
                SELECT SUM(total_amount)
                FROM orders
                WHERE vendor_id = $1
                  AND created_at >= CURRENT_DATE
                  AND status <> 'cancelled'
              ),
              0
            ) AS today_sales,
            COALESCE(
              (
                SELECT COUNT(*)
                FROM orders
                WHERE vendor_id = $1
                  AND created_at >= CURRENT_DATE
                  AND status <> 'cancelled'
              ),
              0
            ) AS today_orders,
            COALESCE(
              (
                SELECT COUNT(*)
                FROM orders
                WHERE vendor_id = $1
                  AND status IN ('pending', 'accepted', 'preparing', 'out_for_delivery')
              ),
              0
            ) AS active_orders,
            (
              SELECT AVG(NULLIF(regexp_replace(prep_time, '[^0-9]', '', 'g'), '')::integer)
              FROM menu_items
              WHERE vendor_id = $1
            ) AS average_prep_minutes
        `,
        [req.restaurantAuth?.vendorId],
      );

      const overview = result.rows[0];
      const averagePrepMinutes = overview?.average_prep_minutes ? Math.round(Number(overview.average_prep_minutes)) : null;

      res.status(200).json({
        overview: {
          todaySales: Number(overview?.today_sales ?? 0),
          todayOrders: Number(overview?.today_orders ?? 0),
          activeOrders: Number(overview?.active_orders ?? 0),
          averagePrepTime: averagePrepMinutes ? `${averagePrepMinutes} min` : "Not set",
          rating: "New",
          ratingDetail: "Ratings not connected yet",
        },
      });
    } catch (error) {
      next(error);
    }
  },
);

restaurantAuthRouter.get(
  "/restaurant-auth/order-history",
  requireRestaurantAuth,
  async (req: RestaurantAuthRequest, res, next) => {
    try {
      const result = await dbPool.query<OrderHistoryRow>(
        `
          SELECT
            orders.id,
            users.full_name AS customer_name,
            COALESCE(
              string_agg(
                CONCAT(COALESCE(menu_items.name, 'Menu item'), ' x', order_items.quantity),
                ', '
                ORDER BY order_items.created_at
              ),
              'Order items unavailable'
            ) AS items,
            orders.total_amount,
            orders.status,
            orders.payment_status,
            orders.created_at::text
          FROM orders
          LEFT JOIN users ON users.id = orders.customer_id
          LEFT JOIN order_items ON order_items.order_id = orders.id
          LEFT JOIN menu_items ON menu_items.id = order_items.menu_item_id
          WHERE orders.vendor_id = $1
          GROUP BY orders.id, users.full_name
          ORDER BY orders.created_at DESC
          LIMIT 25
        `,
        [req.restaurantAuth?.vendorId],
      );

      res.status(200).json({
        orders: result.rows.map(formatOrderHistory),
      });
    } catch (error) {
      next(error);
    }
  },
);

restaurantAuthRouter.get(
  "/restaurant-auth/order-history/report",
  requireRestaurantAuth,
  async (req: RestaurantAuthRequest, res, next) => {
    try {
      const result = await dbPool.query<OrderHistoryRow>(
        `
          SELECT
            orders.id,
            users.full_name AS customer_name,
            COALESCE(
              string_agg(
                CONCAT(COALESCE(menu_items.name, 'Menu item'), ' x', order_items.quantity),
                ', '
                ORDER BY order_items.created_at
              ),
              'Order items unavailable'
            ) AS items,
            orders.total_amount,
            orders.status,
            orders.payment_status,
            orders.created_at::text
          FROM orders
          LEFT JOIN users ON users.id = orders.customer_id
          LEFT JOIN order_items ON order_items.order_id = orders.id
          LEFT JOIN menu_items ON menu_items.id = order_items.menu_item_id
          WHERE orders.vendor_id = $1
          GROUP BY orders.id, users.full_name
          ORDER BY orders.created_at DESC
        `,
        [req.restaurantAuth?.vendorId],
      );

      const rows = result.rows.map(formatOrderHistory);
      const csvRows = [
        ["Order ID", "Customer", "Items", "Total", "Status", "Payment status", "Created at"],
        ...rows.map((order) => [
          order.id,
          order.customer,
          order.items,
          order.totalAmount,
          order.status,
          order.paymentStatus,
          order.createdAt,
        ]),
      ];
      const csv = csvRows.map((row) => row.map(escapeCsvValue).join(",")).join("\n");

      res.setHeader("Content-Type", "text/csv; charset=utf-8");
      res.setHeader("Content-Disposition", "attachment; filename=\"naijaeats-order-history.csv\"");
      res.status(200).send(csv);
    } catch (error) {
      next(error);
    }
  },
);

restaurantAuthRouter.get(
  "/restaurant-auth/orders",
  requireRestaurantAuth,
  async (req: RestaurantAuthRequest, res, next) => {
    try {
      const result = await dbPool.query<DashboardOrderRow>(
        `
          SELECT
            orders.id,
            users.full_name AS customer_name,
            COALESCE(
              string_agg(
                CONCAT(COALESCE(menu_items.name, 'Menu item'), ' x', order_items.quantity),
                ', '
                ORDER BY order_items.created_at
              ),
              'Order items unavailable'
            ) AS items,
            orders.total_amount,
            orders.status,
            orders.created_at::text
          FROM orders
          LEFT JOIN users ON users.id = orders.customer_id
          LEFT JOIN order_items ON order_items.order_id = orders.id
          LEFT JOIN menu_items ON menu_items.id = order_items.menu_item_id
          WHERE orders.vendor_id = $1
            AND orders.status IN ('pending', 'accepted', 'preparing', 'out_for_delivery')
          GROUP BY orders.id, users.full_name
          ORDER BY orders.created_at DESC
        `,
        [req.restaurantAuth?.vendorId],
      );

      res.status(200).json({
        orders: result.rows.map(formatDashboardOrder),
      });
    } catch (error) {
      next(error);
    }
  },
);

restaurantAuthRouter.get(
  "/restaurant-auth/orders/:orderId",
  requireRestaurantAuth,
  async (req: RestaurantAuthRequest, res, next) => {
    try {
      await ensureOrderDetailColumns();

      const orderResult = await dbPool.query<OrderDetailRow>(
        `
          SELECT
            orders.id,
            users.full_name AS customer_name,
            users.phone_number AS customer_phone,
            orders.delivery_address,
            orders.delivery_notes,
            orders.total_amount,
            orders.status,
            orders.payment_status,
            orders.payment_reference,
            orders.rider_status,
            orders.created_at::text,
            orders.updated_at::text
          FROM orders
          LEFT JOIN users ON users.id = orders.customer_id
          WHERE orders.id = $1
            AND orders.vendor_id = $2
          LIMIT 1
        `,
        [req.params.orderId, req.restaurantAuth?.vendorId],
      );

      const order = orderResult.rows[0];

      if (!order) {
        res.status(404).json({
          message: "Order not found.",
        });
        return;
      }

      const itemsResult = await dbPool.query<OrderDetailItemRow>(
        `
          SELECT
            order_items.id,
            menu_items.name,
            order_items.quantity,
            order_items.price_at_purchase AS unit_price,
            order_items.quantity * order_items.price_at_purchase AS line_total
          FROM order_items
          LEFT JOIN menu_items ON menu_items.id = order_items.menu_item_id
          WHERE order_items.order_id = $1
          ORDER BY order_items.created_at ASC
        `,
        [req.params.orderId],
      );

      res.status(200).json({
        order: formatOrderDetail(order, itemsResult.rows),
      });
    } catch (error) {
      next(error);
    }
  },
);

restaurantAuthRouter.patch(
  "/restaurant-auth/orders/:orderId/status",
  requireRestaurantAuth,
  async (req: RestaurantAuthRequest, res, next) => {
    const { orderId } = req.params;
    const { status } = req.body as {
      status?: string;
    };
    const dbStatus = status ? mapDashboardOrderStatus(status) : "";

    if (!dbStatus) {
      res.status(400).json({
        message: "Order status is invalid.",
      });
      return;
    }

    try {
      const result = await dbPool.query<DashboardOrderRow>(
        `
          WITH updated_order AS (
            UPDATE orders
            SET status = $1,
                updated_at = CURRENT_TIMESTAMP
            WHERE id = $2
              AND vendor_id = $3
            RETURNING id, customer_id, total_amount, status, created_at
          )
          SELECT
            updated_order.id,
            users.full_name AS customer_name,
            COALESCE(
              string_agg(
                CONCAT(COALESCE(menu_items.name, 'Menu item'), ' x', order_items.quantity),
                ', '
                ORDER BY order_items.created_at
              ),
              'Order items unavailable'
            ) AS items,
            updated_order.total_amount,
            updated_order.status,
            updated_order.created_at::text
          FROM updated_order
          LEFT JOIN users ON users.id = updated_order.customer_id
          LEFT JOIN order_items ON order_items.order_id = updated_order.id
          LEFT JOIN menu_items ON menu_items.id = order_items.menu_item_id
          GROUP BY updated_order.id, users.full_name, updated_order.total_amount, updated_order.status, updated_order.created_at
        `,
        [dbStatus, orderId, req.restaurantAuth?.vendorId],
      );

      const order = result.rows[0];

      if (!order) {
        res.status(404).json({
          message: "Order not found.",
        });
        return;
      }

      res.status(200).json({
        order: formatDashboardOrder(order),
      });
    } catch (error) {
      next(error);
    }
  },
);

restaurantAuthRouter.get(
  "/restaurant-auth/menu-categories",
  requireRestaurantAuth,
  async (req: RestaurantAuthRequest, res, next) => {
    try {
      await ensureMenuCategoriesTable();

      const result = await dbPool.query<MenuCategoryRow>(
        `
          SELECT id, name, sort_order
          FROM menu_categories
          WHERE vendor_id = $1
          ORDER BY sort_order ASC, created_at ASC
        `,
        [req.restaurantAuth?.vendorId],
      );

      res.status(200).json({
        categories: result.rows.map(formatMenuCategory),
      });
    } catch (error) {
      next(error);
    }
  },
);

restaurantAuthRouter.post(
  "/restaurant-auth/menu-categories",
  requireRestaurantAuth,
  async (req: RestaurantAuthRequest, res, next) => {
    const { name } = req.body as {
      name?: string;
    };

    if (!name?.trim()) {
      res.status(400).json({
        message: "Category name is required.",
      });
      return;
    }

    try {
      await ensureMenuCategoriesTable();

      const result = await dbPool.query<MenuCategoryRow>(
        `
          INSERT INTO menu_categories (vendor_id, name, sort_order)
          VALUES (
            $1,
            $2,
            COALESCE((SELECT MAX(sort_order) + 1 FROM menu_categories WHERE vendor_id = $1), 0)
          )
          ON CONFLICT (vendor_id, name)
          DO UPDATE SET updated_at = CURRENT_TIMESTAMP
          RETURNING id, name, sort_order
        `,
        [req.restaurantAuth?.vendorId, name.trim()],
      );

      res.status(201).json({
        category: formatMenuCategory(result.rows[0]),
      });
    } catch (error) {
      next(error);
    }
  },
);

restaurantAuthRouter.delete(
  "/restaurant-auth/menu-categories/:categoryId",
  requireRestaurantAuth,
  async (req: RestaurantAuthRequest, res, next) => {
    try {
      await ensureMenuCategoriesTable();

      const result = await dbPool.query<MenuCategoryRow>(
        `
          DELETE FROM menu_categories
          WHERE id = $1
            AND vendor_id = $2
          RETURNING id, name, sort_order
        `,
        [req.params.categoryId, req.restaurantAuth?.vendorId],
      );

      if (!result.rows[0]) {
        res.status(404).json({
          message: "Category not found.",
        });
        return;
      }

      res.status(200).json({
        category: formatMenuCategory(result.rows[0]),
      });
    } catch (error) {
      next(error);
    }
  },
);

restaurantAuthRouter.get(
  "/restaurant-auth/menu-items",
  requireRestaurantAuth,
  async (req: RestaurantAuthRequest, res, next) => {
    try {
      await ensureMenuItemsColumns();

      const result = await dbPool.query<MenuItemRow>(
        `
          SELECT
            id,
            name,
            category,
            description,
            price,
            discount_price,
            prep_time,
            image_url,
            is_popular,
            stock_limit,
            is_available,
            sort_order
          FROM menu_items
          WHERE vendor_id = $1
          ORDER BY sort_order ASC, created_at DESC
        `,
        [req.restaurantAuth?.vendorId],
      );

      res.status(200).json({
        menuItems: result.rows.map(formatMenuItem),
      });
    } catch (error) {
      next(error);
    }
  },
);

restaurantAuthRouter.post(
  "/restaurant-auth/menu-items",
  requireRestaurantAuth,
  async (req: RestaurantAuthRequest, res, next) => {
    const { name, category, description, price, discountPrice, prepTime, isPopular, stockLimit, isAvailable } =
      req.body as {
      name?: string;
      category?: string;
      description?: string;
      price?: string;
      discountPrice?: string;
      prepTime?: string;
      isPopular?: boolean;
      stockLimit?: string;
      isAvailable?: boolean;
    };
    const parsedPrice = price ? parseNairaAmount(price) : null;
    const parsedDiscountPrice = parseOptionalNairaAmount(discountPrice);
    const parsedStockLimit = parseOptionalStockLimit(stockLimit);

    if (!name?.trim() || !category?.trim() || !description?.trim() || parsedPrice === null || !prepTime?.trim()) {
      res.status(400).json({
        message: "Meal name, category, description, price, and prep time are required.",
      });
      return;
    }

    if (
      parsedDiscountPrice !== null &&
      (parsedDiscountPrice <= 0 || parsedDiscountPrice >= parsedPrice)
    ) {
      res.status(400).json({
        message: "Discount price must be lower than the main price.",
      });
      return;
    }

    if (stockLimit?.trim() && parsedStockLimit === null) {
      res.status(400).json({
        message: "Stock limit must be a whole number.",
      });
      return;
    }

    try {
      await ensureMenuItemsColumns();
      await ensureMenuCategoriesTable();

      await dbPool.query(
        `
          INSERT INTO menu_categories (vendor_id, name, sort_order)
          VALUES (
            $1,
            $2,
            COALESCE((SELECT MAX(sort_order) + 1 FROM menu_categories WHERE vendor_id = $1), 0)
          )
          ON CONFLICT (vendor_id, name) DO NOTHING
        `,
        [req.restaurantAuth?.vendorId, category.trim()],
      );

      const result = await dbPool.query<MenuItemRow>(
        `
          INSERT INTO menu_items (
            vendor_id,
            name,
            category,
            description,
            price,
            discount_price,
            prep_time,
            is_popular,
            stock_limit,
            sort_order,
            is_available
          )
          VALUES (
            $1,
            $2,
            $3,
            $4,
            $5,
            $6,
            $7,
            $8,
            $9,
            COALESCE((SELECT MAX(sort_order) + 1 FROM menu_items WHERE vendor_id = $1), 0),
            $10
          )
          RETURNING
            id,
            name,
            category,
            description,
            price,
            discount_price,
            prep_time,
            image_url,
            is_popular,
            stock_limit,
            is_available,
            sort_order
        `,
        [
          req.restaurantAuth?.vendorId,
          name.trim(),
          category.trim(),
          description.trim(),
          parsedPrice,
          parsedDiscountPrice,
          prepTime.trim(),
          isPopular ?? false,
          parsedStockLimit,
          isAvailable ?? true,
        ],
      );

      res.status(201).json({
        menuItem: formatMenuItem(result.rows[0]),
      });
    } catch (error) {
      next(error);
    }
  },
);

restaurantAuthRouter.patch(
  "/restaurant-auth/menu-items/:menuItemId",
  requireRestaurantAuth,
  async (req: RestaurantAuthRequest, res, next) => {
    const { menuItemId } = req.params;
    const { name, category, description, price, discountPrice, prepTime, isPopular, stockLimit, isAvailable } =
      req.body as {
      name?: string;
      category?: string;
      description?: string;
      price?: string;
      discountPrice?: string;
      prepTime?: string;
      isPopular?: boolean;
      stockLimit?: string;
      isAvailable?: boolean;
    };
    const parsedPrice = price ? parseNairaAmount(price) : null;
    const parsedDiscountPrice = parseOptionalNairaAmount(discountPrice);
    const parsedStockLimit = parseOptionalStockLimit(stockLimit);

    if (
      !name?.trim() ||
      !category?.trim() ||
      !description?.trim() ||
      parsedPrice === null ||
      !prepTime?.trim() ||
      typeof isAvailable !== "boolean"
    ) {
      res.status(400).json({
        message: "Meal name, category, description, price, prep time, and availability are required.",
      });
      return;
    }

    if (
      parsedDiscountPrice !== null &&
      parsedPrice !== null &&
      (parsedDiscountPrice <= 0 || parsedDiscountPrice >= parsedPrice)
    ) {
      res.status(400).json({
        message: "Discount price must be lower than the main price.",
      });
      return;
    }

    if (stockLimit?.trim() && parsedStockLimit === null) {
      res.status(400).json({
        message: "Stock limit must be a whole number.",
      });
      return;
    }

    try {
      await ensureMenuItemsColumns();
      await ensureMenuCategoriesTable();

      await dbPool.query(
        `
          INSERT INTO menu_categories (vendor_id, name, sort_order)
          VALUES (
            $1,
            $2,
            COALESCE((SELECT MAX(sort_order) + 1 FROM menu_categories WHERE vendor_id = $1), 0)
          )
          ON CONFLICT (vendor_id, name) DO NOTHING
        `,
        [req.restaurantAuth?.vendorId, category.trim()],
      );

      const result = await dbPool.query<MenuItemRow>(
        `
          UPDATE menu_items
          SET
            name = $1,
            category = $2,
            description = $3,
            price = $4,
            prep_time = $5,
            is_available = $6,
            discount_price = $7,
            is_popular = $8,
            stock_limit = $9
          WHERE id = $10
            AND vendor_id = $11
          RETURNING
            id,
            name,
            category,
            description,
            price,
            discount_price,
            prep_time,
            image_url,
            is_popular,
            stock_limit,
            is_available,
            sort_order
        `,
        [
          name.trim(),
          category.trim(),
          description.trim(),
          parsedPrice,
          prepTime.trim(),
          isAvailable,
          parsedDiscountPrice,
          isPopular ?? false,
          parsedStockLimit,
          menuItemId,
          req.restaurantAuth?.vendorId,
        ],
      );

      const menuItem = result.rows[0];

      if (!menuItem) {
        res.status(404).json({
          message: "Menu item not found.",
        });
        return;
      }

      res.status(200).json({
        menuItem: formatMenuItem(menuItem),
      });
    } catch (error) {
      next(error);
    }
  },
);

restaurantAuthRouter.patch(
  "/restaurant-auth/menu-items/:menuItemId/availability",
  requireRestaurantAuth,
  async (req: RestaurantAuthRequest, res, next) => {
    const { menuItemId } = req.params;
    const { isAvailable } = req.body as {
      isAvailable?: boolean;
    };

    if (typeof isAvailable !== "boolean") {
      res.status(400).json({
        message: "isAvailable must be true or false.",
      });
      return;
    }

    try {
      await ensureMenuItemsColumns();

      const result = await dbPool.query<MenuItemRow>(
        `
          UPDATE menu_items
          SET is_available = $1
          WHERE id = $2
            AND vendor_id = $3
          RETURNING
            id,
            name,
            category,
            description,
            price,
            discount_price,
            prep_time,
            image_url,
            is_popular,
            stock_limit,
            is_available,
            sort_order
        `,
        [isAvailable, menuItemId, req.restaurantAuth?.vendorId],
      );

      const menuItem = result.rows[0];

      if (!menuItem) {
        res.status(404).json({
          message: "Menu item not found.",
        });
        return;
      }

      res.status(200).json({
        menuItem: formatMenuItem(menuItem),
      });
    } catch (error) {
      next(error);
    }
  },
);

restaurantAuthRouter.delete(
  "/restaurant-auth/menu-items/:menuItemId",
  requireRestaurantAuth,
  async (req: RestaurantAuthRequest, res, next) => {
    try {
      await ensureMenuItemsColumns();

      const result = await dbPool.query<MenuItemRow>(
        `
          DELETE FROM menu_items
          WHERE id = $1
            AND vendor_id = $2
          RETURNING
            id,
            name,
            category,
            description,
            price,
            discount_price,
            prep_time,
            image_url,
            is_popular,
            stock_limit,
            is_available,
            sort_order
        `,
        [req.params.menuItemId, req.restaurantAuth?.vendorId],
      );

      if (!result.rows[0]) {
        res.status(404).json({
          message: "Menu item not found.",
        });
        return;
      }

      res.status(200).json({
        menuItem: formatMenuItem(result.rows[0]),
      });
    } catch (error) {
      next(error);
    }
  },
);

restaurantAuthRouter.post(
  "/restaurant-auth/menu-items/:menuItemId/photo",
  requireRestaurantAuth,
  async (req: RestaurantAuthRequest, res, next) => {
    const { menuItemId } = req.params;
    const { fileName, mimeType, fileData } = req.body as {
      fileName?: string;
      mimeType?: string;
      fileData?: string;
    };
    const allowedMimeTypes = ["image/jpeg", "image/png", "image/webp"];

    if (!fileName?.trim() || !mimeType || !fileData) {
      res.status(400).json({
        message: "File name, MIME type, and file data are required.",
      });
      return;
    }

    if (!allowedMimeTypes.includes(mimeType)) {
      res.status(400).json({
        message: "Upload a JPG, PNG, or WEBP meal photo.",
      });
      return;
    }

    try {
      await ensureMenuItemsColumns();

      const fileBuffer = Buffer.from(fileData, "base64");
      const maxFileSize = 5 * 1024 * 1024;

      if (!fileBuffer.length || fileBuffer.length > maxFileSize) {
        res.status(400).json({
          message: "Meal photo must be smaller than 5MB.",
        });
        return;
      }

      await mkdir(mealPhotoDirectory, { recursive: true });

      const safeFileName = sanitizeFileName(fileName) || "meal-photo";
      const storedFileName = `${req.restaurantAuth?.vendorId}-${menuItemId}-${Date.now()}-${safeFileName}`;
      const imageUrl = `/uploads/meal-photos/${storedFileName}`;

      await writeFile(path.join(mealPhotoDirectory, storedFileName), fileBuffer);

      const result = await dbPool.query<MenuItemRow>(
        `
          UPDATE menu_items
          SET image_url = $1
          WHERE id = $2
            AND vendor_id = $3
          RETURNING
            id,
            name,
            category,
            description,
            price,
            discount_price,
            prep_time,
            image_url,
            is_popular,
            stock_limit,
            is_available,
            sort_order
        `,
        [imageUrl, menuItemId, req.restaurantAuth?.vendorId],
      );

      const menuItem = result.rows[0];

      if (!menuItem) {
        res.status(404).json({
          message: "Menu item not found.",
        });
        return;
      }

      res.status(200).json({
        menuItem: formatMenuItem(menuItem),
      });
    } catch (error) {
      next(error);
    }
  },
);

restaurantAuthRouter.patch(
  "/restaurant-auth/menu-items-order",
  requireRestaurantAuth,
  async (req: RestaurantAuthRequest, res, next) => {
    const { itemIds } = req.body as {
      itemIds?: string[];
    };

    if (!Array.isArray(itemIds) || itemIds.length === 0 || itemIds.some((itemId) => typeof itemId !== "string")) {
      res.status(400).json({
        message: "Menu item IDs are required.",
      });
      return;
    }

    try {
      await ensureMenuItemsColumns();

      const result = await dbPool.query<MenuItemRow>(
        `
          WITH desired_order AS (
            SELECT id::uuid, sort_order
            FROM unnest($1::text[]) WITH ORDINALITY AS ordered_items(id, sort_order)
          ),
          updated_items AS (
            UPDATE menu_items
            SET sort_order = desired_order.sort_order - 1
            FROM desired_order
            WHERE menu_items.id = desired_order.id
              AND menu_items.vendor_id = $2
            RETURNING
              menu_items.id,
              menu_items.name,
              menu_items.category,
              menu_items.description,
              menu_items.price,
              menu_items.discount_price,
              menu_items.prep_time,
              menu_items.image_url,
              menu_items.is_popular,
              menu_items.stock_limit,
              menu_items.is_available,
              menu_items.sort_order,
              menu_items.created_at
          )
          SELECT
            id,
            name,
            category,
            description,
            price,
            discount_price,
            prep_time,
            image_url,
            is_popular,
            stock_limit,
            is_available,
            sort_order
          FROM updated_items
          ORDER BY sort_order ASC, created_at DESC
        `,
        [itemIds, req.restaurantAuth?.vendorId],
      );

      res.status(200).json({
        menuItems: result.rows.map(formatMenuItem),
      });
    } catch (error) {
      next(error);
    }
  },
);

restaurantAuthRouter.get(
  "/restaurant-auth/settlement-account",
  requireRestaurantAuth,
  async (req: RestaurantAuthRequest, res, next) => {
    try {
      await ensureSettlementAccountsTable();

      const result = await dbPool.query<SettlementAccountRow>(
        `
          SELECT bank_name, account_number, account_name, payout_schedule
          FROM vendor_settlement_accounts
          WHERE vendor_id = $1
          LIMIT 1
        `,
        [req.restaurantAuth?.vendorId],
      );

      const row = result.rows[0];

      res.status(200).json({
        settlementAccount: row
          ? {
              bankName: row.bank_name,
              accountNumber: row.account_number,
              accountName: row.account_name,
              payoutSchedule: row.payout_schedule ?? "Weekly Friday",
            }
          : null,
      });
    } catch (error) {
      next(error);
    }
  },
);

restaurantAuthRouter.patch(
  "/restaurant-auth/settlement-account",
  requireRestaurantAuth,
  async (req: RestaurantAuthRequest, res, next) => {
    const { bankName, accountNumber, accountName, payoutSchedule } = req.body as {
      bankName?: string;
      accountNumber?: string;
      accountName?: string;
      payoutSchedule?: string;
    };

    if (!bankName?.trim() || !accountNumber?.trim() || !accountName?.trim()) {
      res.status(400).json({
        message: "Bank name, account number, and account name are required.",
      });
      return;
    }

    try {
      await ensureSettlementAccountsTable();

      const result = await dbPool.query<SettlementAccountRow>(
        `
          INSERT INTO vendor_settlement_accounts (
            vendor_id,
            bank_name,
            account_number,
            account_name,
            payout_schedule
          )
          VALUES ($1, $2, $3, $4, $5)
          ON CONFLICT (vendor_id)
          DO UPDATE SET
            bank_name = EXCLUDED.bank_name,
            account_number = EXCLUDED.account_number,
            account_name = EXCLUDED.account_name,
            payout_schedule = EXCLUDED.payout_schedule,
            updated_at = CURRENT_TIMESTAMP
          RETURNING bank_name, account_number, account_name, payout_schedule
        `,
        [
          req.restaurantAuth?.vendorId,
          bankName.trim(),
          accountNumber.trim(),
          accountName.trim(),
          payoutSchedule?.trim() || "Weekly Friday",
        ],
      );

      const row = result.rows[0];

      res.status(200).json({
        settlementAccount: {
          bankName: row.bank_name,
          accountNumber: row.account_number,
          accountName: row.account_name,
          payoutSchedule: row.payout_schedule ?? "Weekly Friday",
        },
      });
    } catch (error) {
      next(error);
    }
  },
);

restaurantAuthRouter.get(
  "/restaurant-auth/verifications",
  requireRestaurantAuth,
  async (req: RestaurantAuthRequest, res, next) => {
    const vendorId = req.restaurantAuth?.vendorId;

    if (!vendorId) {
      res.status(401).json({
        message: "Restaurant authentication is required.",
      });
      return;
    }

    try {
      await ensureSettlementAccountsTable();
      await ensureVendorVerificationsTable();
      await seedVendorVerifications(vendorId);

      const result = await dbPool.query<VerificationRow>(
        `
          SELECT
            item_key,
            label,
            document_url,
            document_name,
            document_mime_type,
            uploaded_at,
            CASE
              WHEN item_key = 'bank_account'
                AND EXISTS (
                  SELECT 1
                  FROM vendor_settlement_accounts
                  WHERE vendor_settlement_accounts.vendor_id = vendor_verifications.vendor_id
                )
              THEN 'verified'
              ELSE status
            END AS status
          FROM vendor_verifications
          WHERE vendor_id = $1
          ORDER BY
            CASE item_key
              WHEN 'business_registration' THEN 1
              WHEN 'food_handler_permit' THEN 2
              WHEN 'bank_account' THEN 3
              ELSE 4
            END,
            label
        `,
        [vendorId],
      );

      res.status(200).json({
        verifications: result.rows.map(formatVerification),
      });
    } catch (error) {
      next(error);
    }
  },
);

restaurantAuthRouter.post(
  "/restaurant-auth/verifications/:itemKey/document",
  requireRestaurantAuth,
  async (req: RestaurantAuthRequest, res, next) => {
    const vendorId = req.restaurantAuth?.vendorId;
    const { itemKey } = req.params;
    const { fileName, mimeType, fileData } = req.body as {
      fileName?: string;
      mimeType?: string;
      fileData?: string;
    };

    const allowedItemKeys = ["business_registration", "food_handler_permit"];
    const allowedMimeTypes = ["application/pdf", "image/jpeg", "image/png", "image/webp"];

    if (!vendorId) {
      res.status(401).json({
        message: "Restaurant authentication is required.",
      });
      return;
    }

    if (!allowedItemKeys.includes(itemKey)) {
      res.status(400).json({
        message: "This verification item does not accept document uploads.",
      });
      return;
    }

    if (!fileName?.trim() || !mimeType || !fileData) {
      res.status(400).json({
        message: "File name, MIME type, and file data are required.",
      });
      return;
    }

    if (!allowedMimeTypes.includes(mimeType)) {
      res.status(400).json({
        message: "Upload a PDF, JPG, PNG, or WEBP document.",
      });
      return;
    }

    try {
      await ensureVendorVerificationsTable();
      await seedVendorVerifications(vendorId);

      const fileBuffer = Buffer.from(fileData, "base64");
      const maxFileSize = 5 * 1024 * 1024;

      if (!fileBuffer.length || fileBuffer.length > maxFileSize) {
        res.status(400).json({
          message: "Document must be smaller than 5MB.",
        });
        return;
      }

      await mkdir(uploadDirectory, { recursive: true });

      const safeFileName = sanitizeFileName(fileName) || "document";
      const storedFileName = `${vendorId}-${itemKey}-${Date.now()}-${safeFileName}`;
      const documentUrl = `/uploads/vendor-documents/${storedFileName}`;

      await writeFile(path.join(uploadDirectory, storedFileName), fileBuffer);

      const result = await dbPool.query<VerificationRow>(
        `
          UPDATE vendor_verifications
          SET
            status = 'pending_review',
            document_url = $1,
            document_name = $2,
            document_mime_type = $3,
            uploaded_at = CURRENT_TIMESTAMP,
            updated_at = CURRENT_TIMESTAMP
          WHERE vendor_id = $4
            AND item_key = $5
          RETURNING item_key, label, status, document_url, document_name, document_mime_type, uploaded_at
        `,
        [documentUrl, fileName.trim(), mimeType, vendorId, itemKey],
      );

      const row = result.rows[0];

      res.status(200).json({
        verification: formatVerification(row),
      });
    } catch (error) {
      next(error);
    }
  },
);

restaurantAuthRouter.get(
  "/restaurant-auth/staff",
  requireRestaurantAuth,
  async (req: RestaurantAuthRequest, res, next) => {
    try {
      await ensureVendorStaffMembersTable();

      const result = await dbPool.query<StaffMemberRow>(
        `
          SELECT id, full_name, email, role, access_level, status
          FROM vendor_staff_members
          WHERE vendor_id = $1
          ORDER BY created_at DESC
        `,
        [req.restaurantAuth?.vendorId],
      );

      res.status(200).json({
        staff: result.rows.map(formatStaffMember),
      });
    } catch (error) {
      next(error);
    }
  },
);

restaurantAuthRouter.post(
  "/restaurant-auth/staff",
  requireRestaurantAuth,
  async (req: RestaurantAuthRequest, res, next) => {
    const { name, email, role, access } = req.body as {
      name?: string;
      email?: string;
      role?: string;
      access?: string;
    };

    if (!name?.trim() || !email?.trim() || !role?.trim() || !access?.trim()) {
      res.status(400).json({
        message: "Staff name, email, role, and access are required.",
      });
      return;
    }

    try {
      await ensureVendorStaffMembersTable();
      const inviteToken = randomBytes(32).toString("hex");

      const result = await dbPool.query<StaffMemberRow>(
        `
          INSERT INTO vendor_staff_members (
            vendor_id,
            full_name,
            email,
            role,
            access_level,
            status,
            invite_token,
            invite_expires_at
          )
          VALUES ($1, $2, $3, $4, $5, 'invited', $6, CURRENT_TIMESTAMP + INTERVAL '7 days')
          RETURNING id, full_name, email, role, access_level, status, invite_token, invite_expires_at
        `,
        [
          req.restaurantAuth?.vendorId,
          name.trim(),
          email.trim().toLowerCase(),
          role.trim(),
          access.trim(),
          inviteToken,
        ],
      );

      res.status(201).json({
        staffMember: formatStaffMember(result.rows[0]),
        invitePath: `/staff/invite/${inviteToken}`,
      });
    } catch (error) {
      next(error);
    }
  },
);

restaurantAuthRouter.patch(
  "/restaurant-auth/staff/:staffId",
  requireRestaurantAuth,
  async (req: RestaurantAuthRequest, res, next) => {
    const { staffId } = req.params;
    const { role, access } = req.body as {
      role?: string;
      access?: string;
    };

    if (!role?.trim() || !access?.trim()) {
      res.status(400).json({
        message: "Staff role and access are required.",
      });
      return;
    }

    try {
      await ensureVendorStaffMembersTable();

      const result = await dbPool.query<StaffMemberRow>(
        `
          UPDATE vendor_staff_members
          SET
            role = $1,
            access_level = $2,
            updated_at = CURRENT_TIMESTAMP
          WHERE id = $3
            AND vendor_id = $4
          RETURNING id, full_name, email, role, access_level, status, invite_token, invite_expires_at
        `,
        [role.trim(), access.trim(), staffId, req.restaurantAuth?.vendorId],
      );

      const staffMember = result.rows[0];

      if (!staffMember) {
        res.status(404).json({
          message: "Staff member not found.",
        });
        return;
      }

      res.status(200).json({
        staffMember: formatStaffMember(staffMember),
      });
    } catch (error) {
      next(error);
    }
  },
);

restaurantAuthRouter.delete(
  "/restaurant-auth/staff/:staffId",
  requireRestaurantAuth,
  async (req: RestaurantAuthRequest, res, next) => {
    try {
      await ensureVendorStaffMembersTable();

      const result = await dbPool.query<StaffMemberRow>(
        `
          DELETE FROM vendor_staff_members
          WHERE id = $1
            AND vendor_id = $2
          RETURNING id, full_name, email, role, access_level, status, invite_token, invite_expires_at
        `,
        [req.params.staffId, req.restaurantAuth?.vendorId],
      );

      const staffMember = result.rows[0];

      if (!staffMember) {
        res.status(404).json({
          message: "Staff member not found.",
        });
        return;
      }

      res.status(200).json({
        staffMember: formatStaffMember(staffMember),
      });
    } catch (error) {
      next(error);
    }
  },
);

restaurantAuthRouter.get("/restaurant-auth/staff-invitations/:token", async (req, res, next) => {
  const { token } = req.params;

  try {
    await ensureVendorStaffMembersTable();

    const result = await dbPool.query<StaffInviteRow>(
      `
        SELECT
          vendor_staff_members.id,
          vendor_staff_members.vendor_id,
          vendor_staff_members.full_name,
          vendor_staff_members.email,
          vendor_staff_members.role,
          vendor_staff_members.access_level,
          vendor_staff_members.status,
          vendor_staff_members.invite_token,
          vendor_staff_members.invite_expires_at,
          vendors.business_name,
          vendors.address,
          vendors.is_active
        FROM vendor_staff_members
        INNER JOIN vendors ON vendors.id = vendor_staff_members.vendor_id
        WHERE vendor_staff_members.invite_token = $1
          AND vendor_staff_members.status = 'invited'
          AND vendor_staff_members.invite_expires_at > CURRENT_TIMESTAMP
        LIMIT 1
      `,
      [token],
    );

    const invitation = result.rows[0];

    if (!invitation) {
      res.status(404).json({
        message: "Staff invitation is invalid or expired.",
      });
      return;
    }

    res.status(200).json({
      invitation: {
        name: invitation.full_name,
        email: invitation.email,
        role: invitation.role,
        access: invitation.access_level,
        restaurantName: invitation.business_name,
      },
    });
  } catch (error) {
    next(error);
  }
});

restaurantAuthRouter.post("/restaurant-auth/staff-invitations/:token/accept", async (req, res, next) => {
  const { token } = req.params;
  const { phone, password } = req.body as {
    phone?: string;
    password?: string;
  };

  const normalizedPhone = phone?.trim();

  if (!normalizedPhone || !password || password.length < 8) {
    res.status(400).json({
      message: "Phone number and a password of at least 8 characters are required.",
    });
    return;
  }

  const client = await dbPool.connect();

  try {
    await ensureVendorStaffMembersTable();
    await client.query("BEGIN");

    const inviteResult = await client.query<StaffInviteRow>(
      `
        SELECT
          vendor_staff_members.id,
          vendor_staff_members.vendor_id,
          vendor_staff_members.full_name,
          vendor_staff_members.email,
          vendor_staff_members.role,
          vendor_staff_members.access_level,
          vendor_staff_members.status,
          vendors.business_name,
          vendors.address,
          vendors.is_active
        FROM vendor_staff_members
        INNER JOIN vendors ON vendors.id = vendor_staff_members.vendor_id
        WHERE vendor_staff_members.invite_token = $1
          AND vendor_staff_members.status = 'invited'
          AND vendor_staff_members.invite_expires_at > CURRENT_TIMESTAMP
        LIMIT 1
      `,
      [token],
    );

    const invitation = inviteResult.rows[0];

    if (!invitation) {
      await client.query("ROLLBACK");
      res.status(404).json({
        message: "Staff invitation is invalid or expired.",
      });
      return;
    }

    const existingUser = await client.query("SELECT id FROM users WHERE email = $1 OR phone_number = $2", [
      invitation.email,
      normalizedPhone,
    ]);

    if (existingUser.rowCount) {
      await client.query("ROLLBACK");
      res.status(409).json({
        message: "A user with this email or phone number already exists.",
      });
      return;
    }

    const userResult = await client.query<UserRow>(
      `
        INSERT INTO users (full_name, email, phone_number, password_hash, role)
        VALUES ($1, $2, $3, $4, 'vendor')
        RETURNING id, full_name, email, phone_number, password_hash
      `,
      [invitation.full_name, invitation.email, normalizedPhone, hashPassword(password)],
    );

    const user = userResult.rows[0];

    const staffResult = await client.query<StaffMemberRow>(
      `
        UPDATE vendor_staff_members
        SET
          user_id = $1,
          status = 'active',
          invite_token = NULL,
          invite_expires_at = NULL,
          accepted_at = CURRENT_TIMESTAMP,
          updated_at = CURRENT_TIMESTAMP
        WHERE id = $2
        RETURNING id, full_name, email, role, access_level, status
      `,
      [user.id, invitation.id],
    );

    await client.query("COMMIT");

    res.status(200).json(
      buildAuthResponse(
        user,
        {
          id: invitation.vendor_id,
          business_name: invitation.business_name,
          address: invitation.address,
          is_active: invitation.is_active,
        },
        staffResult.rows[0],
      ),
    );
  } catch (error) {
    await client.query("ROLLBACK");
    next(error);
  } finally {
    client.release();
  }
});

restaurantAuthRouter.patch(
  "/restaurant-auth/profile",
  requireRestaurantAuth,
  async (req: RestaurantAuthRequest, res, next) => {
    const { restaurantName, address } = req.body as {
      restaurantName?: string;
      address?: string;
    };

    if (!restaurantName?.trim() || !address?.trim()) {
      res.status(400).json({
        message: "Restaurant name and address are required.",
      });
      return;
    }

    const client = await dbPool.connect();

    try {
      await client.query("BEGIN");

      const userResult = await client.query<UserRow>(
        `
          SELECT id, full_name, email, phone_number, password_hash
          FROM users
          WHERE id = $1 AND role = 'vendor'
          LIMIT 1
        `,
        [req.restaurantAuth?.userId],
      );

      const vendorResult = await client.query<VendorRow>(
        `
          UPDATE vendors
          SET business_name = $1,
              address = $2
          WHERE id = $3 AND owner_id = $4
          RETURNING id, business_name, address, is_active
        `,
        [restaurantName.trim(), address.trim(), req.restaurantAuth?.vendorId, req.restaurantAuth?.userId],
      );

      const user = userResult.rows[0];
      const vendor = vendorResult.rows[0];

      if (!user || !vendor) {
        await client.query("ROLLBACK");
        res.status(404).json({
          message: "Restaurant account not found.",
        });
        return;
      }

      await client.query("COMMIT");

      res.status(200).json(buildAuthResponse(user, vendor));
    } catch (error) {
      await client.query("ROLLBACK");
      next(error);
    } finally {
      client.release();
    }
  },
);

restaurantAuthRouter.patch(
  "/restaurant-auth/password",
  requireRestaurantAuth,
  async (req: RestaurantAuthRequest, res, next) => {
    const { currentPassword, newPassword } = req.body as {
      currentPassword?: string;
      newPassword?: string;
    };

    if (!currentPassword || !newPassword || newPassword.length < 8) {
      res.status(400).json({
        message: "Current password and a new password of at least 8 characters are required.",
      });
      return;
    }

    if (currentPassword === newPassword) {
      res.status(400).json({
        message: "New password must be different from the current password.",
      });
      return;
    }

    try {
      await ensureVendorStaffMembersTable();

      const userResult = await dbPool.query<UserRow>(
        `
          SELECT users.id, users.full_name, users.email, users.phone_number, users.password_hash
          FROM users
          INNER JOIN vendors ON vendors.id = $2
          LEFT JOIN vendor_staff_members
            ON vendor_staff_members.vendor_id = vendors.id
            AND vendor_staff_members.user_id = users.id
            AND vendor_staff_members.status = 'active'
          WHERE users.id = $1
            AND users.role = 'vendor'
            AND (
              vendors.owner_id = users.id
              OR vendor_staff_members.id IS NOT NULL
            )
          LIMIT 1
        `,
        [req.restaurantAuth?.userId, req.restaurantAuth?.vendorId],
      );

      const user = userResult.rows[0];

      if (!user || !verifyPassword(currentPassword, user.password_hash)) {
        res.status(401).json({
          message: "Current password is incorrect.",
        });
        return;
      }

      await dbPool.query(
        `
          UPDATE users
          SET password_hash = $1,
              updated_at = CURRENT_TIMESTAMP
          WHERE id = $2
        `,
        [hashPassword(newPassword), user.id],
      );

      res.status(200).json({
        message: "Password updated successfully.",
      });
    } catch (error) {
      next(error);
    }
  },
);

restaurantAuthRouter.get(
  "/restaurant-auth/settings",
  requireRestaurantAuth,
  async (req: RestaurantAuthRequest, res, next) => {
    try {
      await ensureRestaurantSettingsColumns();

      const result = await dbPool.query<RestaurantSettingsRow>(
        `
          SELECT
            estimated_delivery_time,
            is_active,
            opening_hours,
            minimum_order_amount,
            restaurant_phone,
            address,
            tax_rate,
            service_fee,
            auto_accept_orders
          FROM vendors
          WHERE id = $1
          LIMIT 1
        `,
        [req.restaurantAuth?.vendorId],
      );

      const settings = result.rows[0];

      if (!settings) {
        res.status(404).json({
          message: "Restaurant settings not found.",
        });
        return;
      }

      res.status(200).json({
        settings: formatSettings(settings),
      });
    } catch (error) {
      next(error);
    }
  },
);

restaurantAuthRouter.patch(
  "/restaurant-auth/settings",
  requireRestaurantAuth,
  async (req: RestaurantAuthRequest, res, next) => {
    const {
      estimatedDeliveryTime,
      deliveryPrepTime,
      openingHours,
      minimumOrderAmount,
      restaurantPhone,
      address,
      taxRate,
      serviceFee,
      autoAcceptOrders,
    } = req.body as {
      estimatedDeliveryTime?: string;
      deliveryPrepTime?: string;
      openingHours?: string;
      minimumOrderAmount?: string;
      restaurantPhone?: string;
      address?: string;
      taxRate?: string;
      serviceFee?: string;
      autoAcceptOrders?: boolean;
    };
    const nextDeliveryPrepTime = deliveryPrepTime?.trim() || estimatedDeliveryTime?.trim() || "";
    const parsedMinimumOrderAmount = minimumOrderAmount ? parseNairaAmount(minimumOrderAmount) : null;
    const parsedServiceFee = serviceFee ? parseNairaAmount(serviceFee) : null;
    const parsedTaxRate = taxRate?.trim() ? Number(taxRate) : 0;

    if (!nextDeliveryPrepTime || !openingHours?.trim() || !restaurantPhone?.trim() || !address?.trim()) {
      res.status(400).json({
        message: "Opening hours, delivery prep time, restaurant phone, and address are required.",
      });
      return;
    }

    if (parsedMinimumOrderAmount === null || parsedServiceFee === null || Number.isNaN(parsedTaxRate) || parsedTaxRate < 0) {
      res.status(400).json({
        message: "Minimum order amount, service fee, and tax rate must be valid numbers.",
      });
      return;
    }

    try {
      await ensureRestaurantSettingsColumns();

      const result = await dbPool.query<RestaurantSettingsRow>(
        `
          UPDATE vendors
          SET
            estimated_delivery_time = $1,
            opening_hours = $2,
            minimum_order_amount = $3,
            restaurant_phone = $4,
            address = $5,
            tax_rate = $6,
            service_fee = $7,
            auto_accept_orders = $8
          WHERE id = $9
          RETURNING
            estimated_delivery_time,
            is_active,
            opening_hours,
            minimum_order_amount,
            restaurant_phone,
            address,
            tax_rate,
            service_fee,
            auto_accept_orders
        `,
        [
          nextDeliveryPrepTime,
          openingHours.trim(),
          parsedMinimumOrderAmount,
          restaurantPhone.trim(),
          address.trim(),
          parsedTaxRate,
          parsedServiceFee,
          autoAcceptOrders ?? false,
          req.restaurantAuth?.vendorId,
        ],
      );

      const settings = result.rows[0];

      if (!settings) {
        res.status(404).json({
          message: "Restaurant settings not found.",
        });
        return;
      }

      res.status(200).json({
        settings: formatSettings(settings),
      });
    } catch (error) {
      next(error);
    }
  },
);

restaurantAuthRouter.post(
  "/restaurant-auth/password-reset-link",
  requireRestaurantAuth,
  async (req: RestaurantAuthRequest, res, next) => {
    try {
      await ensureVendorStaffMembersTable();
      await ensurePasswordResetTokensTable();

      const userResult = await dbPool.query<PasswordResetRow>(
        `
          SELECT users.id AS user_id, users.full_name, users.email
          FROM users
          INNER JOIN vendors ON vendors.id = $2
          LEFT JOIN vendor_staff_members
            ON vendor_staff_members.vendor_id = vendors.id
            AND vendor_staff_members.user_id = users.id
            AND vendor_staff_members.status = 'active'
          WHERE users.id = $1
            AND users.role = 'vendor'
            AND (
              vendors.owner_id = users.id
              OR vendor_staff_members.id IS NOT NULL
            )
          LIMIT 1
        `,
        [req.restaurantAuth?.userId, req.restaurantAuth?.vendorId],
      );

      const user = userResult.rows[0];

      if (!user) {
        res.status(404).json({
          message: "Restaurant account not found.",
        });
        return;
      }

      const resetToken = randomBytes(32).toString("hex");
      const resetPath = `/reset-password/${resetToken}`;

      await dbPool.query(
        `
          INSERT INTO password_reset_tokens (user_id, token, expires_at)
          VALUES ($1, $2, CURRENT_TIMESTAMP + INTERVAL '30 minutes')
        `,
        [user.user_id, resetToken],
      );

      res.status(200).json({
        message: `Password reset link sent to ${user.email}.`,
        email: user.email,
        resetPath,
      });
    } catch (error) {
      next(error);
    }
  },
);

restaurantAuthRouter.post("/restaurant-auth/password-reset/:token", async (req, res, next) => {
  const { token } = req.params;
  const { password } = req.body as {
    password?: string;
  };

  if (!password || password.length < 8) {
    res.status(400).json({
      message: "Use a new password of at least 8 characters.",
    });
    return;
  }

  const client = await dbPool.connect();

  try {
    await ensurePasswordResetTokensTable();
    await client.query("BEGIN");

    const resetResult = await client.query<{ user_id: string }>(
      `
        SELECT user_id
        FROM password_reset_tokens
        WHERE token = $1
          AND used_at IS NULL
          AND expires_at > CURRENT_TIMESTAMP
        LIMIT 1
      `,
      [token],
    );

    const resetToken = resetResult.rows[0];

    if (!resetToken) {
      await client.query("ROLLBACK");
      res.status(404).json({
        message: "Password reset link is invalid or expired.",
      });
      return;
    }

    await client.query(
      `
        UPDATE users
        SET password_hash = $1,
            updated_at = CURRENT_TIMESTAMP
        WHERE id = $2
      `,
      [hashPassword(password), resetToken.user_id],
    );

    await client.query(
      `
        UPDATE password_reset_tokens
        SET used_at = CURRENT_TIMESTAMP
        WHERE token = $1
      `,
      [token],
    );

    await client.query("COMMIT");

    res.status(200).json({
      message: "Password updated successfully. You can sign in with the new password.",
    });
  } catch (error) {
    await client.query("ROLLBACK");
    next(error);
  } finally {
    client.release();
  }
});

restaurantAuthRouter.patch(
  "/restaurant-auth/availability",
  requireRestaurantAuth,
  async (req: RestaurantAuthRequest, res, next) => {
    const { isActive } = req.body as {
      isActive?: boolean;
    };

    if (typeof isActive !== "boolean") {
      res.status(400).json({
        message: "isActive must be true or false.",
      });
      return;
    }

    try {
      const result = await dbPool.query<UserRow & VendorRow & { vendor_id: string }>(
        `
          UPDATE vendors
          SET is_active = $1
          FROM users
          WHERE vendors.id = $2
            AND vendors.owner_id = users.id
            AND users.id = $3
            AND users.role = 'vendor'
          RETURNING
            users.id,
            users.full_name,
            users.email,
            users.phone_number,
            users.password_hash,
            vendors.id AS vendor_id,
            vendors.business_name,
            vendors.address,
            vendors.is_active
        `,
        [isActive, req.restaurantAuth?.vendorId, req.restaurantAuth?.userId],
      );

      const row = result.rows[0];

      if (!row) {
        res.status(404).json({
          message: "Restaurant account not found.",
        });
        return;
      }

      res.status(200).json(
        buildAuthResponse(row, {
          id: row.vendor_id,
          business_name: row.business_name,
          address: row.address,
          is_active: row.is_active,
        }),
      );
    } catch (error) {
      next(error);
    }
  },
);
