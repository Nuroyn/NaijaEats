-- 1. Enable UUID extension for secure, random IDs
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 2. Create Custom Enums for Order Tracking & User Roles
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'user_role') THEN
    CREATE TYPE user_role AS ENUM ('customer', 'vendor', 'driver', 'admin');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'order_status') THEN
    CREATE TYPE order_status AS ENUM ('pending', 'accepted', 'preparing', 'out_for_delivery', 'delivered', 'cancelled');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'payment_status') THEN
    CREATE TYPE payment_status AS ENUM ('pending', 'completed', 'failed', 'refunded');
  END IF;
END $$;

-- 3. Users Table
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  full_name VARCHAR(100) NOT NULL,
  email VARCHAR(150) UNIQUE NOT NULL,
  phone_number VARCHAR(20) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role user_role DEFAULT 'customer',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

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
);

-- 4. Vendors Table
CREATE TABLE IF NOT EXISTS vendors (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  owner_id UUID REFERENCES users(id) ON DELETE CASCADE,
  business_name VARCHAR(150) NOT NULL,
  description TEXT,
  banner_url TEXT,
  delivery_fee NUMERIC(10, 2) DEFAULT 0.00,
  estimated_delivery_time VARCHAR(50) DEFAULT '30-45 mins',
  opening_hours VARCHAR(120) DEFAULT 'Mon-Sun, 9:00 AM - 9:00 PM',
  minimum_order_amount NUMERIC(10, 2) DEFAULT 0.00,
  restaurant_phone VARCHAR(30),
  tax_rate NUMERIC(5, 2) DEFAULT 0.00,
  service_fee NUMERIC(10, 2) DEFAULT 0.00,
  auto_accept_orders BOOLEAN DEFAULT false,
  is_active BOOLEAN DEFAULT true,
  address TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

ALTER TABLE vendors ADD COLUMN IF NOT EXISTS opening_hours VARCHAR(120) DEFAULT 'Mon-Sun, 9:00 AM - 9:00 PM';
ALTER TABLE vendors ADD COLUMN IF NOT EXISTS minimum_order_amount NUMERIC(10, 2) DEFAULT 0.00;
ALTER TABLE vendors ADD COLUMN IF NOT EXISTS restaurant_phone VARCHAR(30);
ALTER TABLE vendors ADD COLUMN IF NOT EXISTS tax_rate NUMERIC(5, 2) DEFAULT 0.00;
ALTER TABLE vendors ADD COLUMN IF NOT EXISTS service_fee NUMERIC(10, 2) DEFAULT 0.00;
ALTER TABLE vendors ADD COLUMN IF NOT EXISTS auto_accept_orders BOOLEAN DEFAULT false;

-- 5. Menu Items Table
CREATE TABLE IF NOT EXISTS menu_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  vendor_id UUID REFERENCES vendors(id) ON DELETE CASCADE,
  name VARCHAR(100) NOT NULL,
  category VARCHAR(80) DEFAULT 'Popular',
  description TEXT,
  price NUMERIC(10, 2) NOT NULL,
  discount_price NUMERIC(10, 2),
  prep_time VARCHAR(50) DEFAULT '25 min',
  image_url TEXT,
  is_popular BOOLEAN DEFAULT false,
  stock_limit INTEGER,
  is_available BOOLEAN DEFAULT true,
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

ALTER TABLE menu_items ADD COLUMN IF NOT EXISTS category VARCHAR(80) DEFAULT 'Popular';
ALTER TABLE menu_items ADD COLUMN IF NOT EXISTS prep_time VARCHAR(50) DEFAULT '25 min';
ALTER TABLE menu_items ADD COLUMN IF NOT EXISTS image_url TEXT;
ALTER TABLE menu_items ADD COLUMN IF NOT EXISTS is_popular BOOLEAN DEFAULT false;
ALTER TABLE menu_items ADD COLUMN IF NOT EXISTS discount_price NUMERIC(10, 2);
ALTER TABLE menu_items ADD COLUMN IF NOT EXISTS stock_limit INTEGER;
ALTER TABLE menu_items ADD COLUMN IF NOT EXISTS sort_order INTEGER DEFAULT 0;

CREATE TABLE IF NOT EXISTS menu_categories (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  vendor_id UUID REFERENCES vendors(id) ON DELETE CASCADE,
  name VARCHAR(80) NOT NULL,
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (vendor_id, name)
);

-- 6. Orders Table
CREATE TABLE IF NOT EXISTS orders (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  customer_id UUID REFERENCES users(id) ON DELETE SET NULL,
  vendor_id UUID REFERENCES vendors(id) ON DELETE SET NULL,
  total_amount NUMERIC(10, 2) NOT NULL,
  delivery_address TEXT NOT NULL,
  delivery_notes TEXT,
  status order_status DEFAULT 'pending',
  payment_status payment_status DEFAULT 'pending',
  payment_reference VARCHAR(100) UNIQUE,
  rider_status VARCHAR(80) DEFAULT 'unassigned',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

ALTER TABLE orders ADD COLUMN IF NOT EXISTS delivery_notes TEXT;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS rider_status VARCHAR(80) DEFAULT 'unassigned';
ALTER TABLE orders ADD COLUMN IF NOT EXISTS delivery_address_label VARCHAR(80) DEFAULT 'Delivery address';
ALTER TABLE orders ADD COLUMN IF NOT EXISTS delivery_city VARCHAR(100);
ALTER TABLE orders ADD COLUMN IF NOT EXISTS delivery_option VARCHAR(30) DEFAULT 'standard';
ALTER TABLE orders ADD COLUMN IF NOT EXISTS payment_method VARCHAR(30) DEFAULT 'card';
ALTER TABLE orders ADD COLUMN IF NOT EXISTS service_fee NUMERIC(10, 2) DEFAULT 0.00;

-- 7. Order Items Table
CREATE TABLE IF NOT EXISTS order_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  order_id UUID REFERENCES orders(id) ON DELETE CASCADE,
  menu_item_id UUID REFERENCES menu_items(id) ON DELETE SET NULL,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  price_at_purchase NUMERIC(10, 2) NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 8. Customer Cart Items Table
CREATE TABLE IF NOT EXISTS customer_cart_items (
  customer_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  vendor_id UUID NOT NULL REFERENCES vendors(id) ON DELETE CASCADE,
  menu_item_id UUID NOT NULL REFERENCES menu_items(id) ON DELETE CASCADE,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (customer_id, menu_item_id)
);

-- 9. Vendor Settlement Accounts Table
CREATE TABLE IF NOT EXISTS vendor_settlement_accounts (
  vendor_id UUID PRIMARY KEY REFERENCES vendors(id) ON DELETE CASCADE,
  bank_name VARCHAR(120) NOT NULL,
  account_number VARCHAR(20) NOT NULL,
  account_name VARCHAR(150) NOT NULL,
  payout_schedule VARCHAR(80) DEFAULT 'Weekly Friday',
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 10. Vendor Verification Status Table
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
);

ALTER TABLE vendor_verifications ADD COLUMN IF NOT EXISTS document_url TEXT;
ALTER TABLE vendor_verifications ADD COLUMN IF NOT EXISTS document_name VARCHAR(255);
ALTER TABLE vendor_verifications ADD COLUMN IF NOT EXISTS document_mime_type VARCHAR(120);
ALTER TABLE vendor_verifications ADD COLUMN IF NOT EXISTS uploaded_at TIMESTAMP WITH TIME ZONE;

-- 11. Vendor Staff Members Table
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
);

ALTER TABLE vendor_staff_members ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES users(id) ON DELETE SET NULL;
ALTER TABLE vendor_staff_members ADD COLUMN IF NOT EXISTS invite_token VARCHAR(160) UNIQUE;
ALTER TABLE vendor_staff_members ADD COLUMN IF NOT EXISTS invite_expires_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE vendor_staff_members ADD COLUMN IF NOT EXISTS accepted_at TIMESTAMP WITH TIME ZONE;

-- 12. Password Reset Tokens Table
CREATE TABLE IF NOT EXISTS password_reset_tokens (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  token VARCHAR(160) UNIQUE NOT NULL,
  expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
  used_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 13. Add indexes to speed up common database lookups
CREATE INDEX IF NOT EXISTS idx_menu_vendor ON menu_items(vendor_id);
CREATE INDEX IF NOT EXISTS idx_customer_addresses_customer ON customer_addresses(customer_id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_customer_addresses_single_default ON customer_addresses(customer_id) WHERE is_default = true;
CREATE INDEX IF NOT EXISTS idx_customer_cart_items_customer ON customer_cart_items(customer_id);
CREATE INDEX IF NOT EXISTS idx_orders_customer ON orders(customer_id);
CREATE INDEX IF NOT EXISTS idx_orders_vendor ON orders(vendor_id);
CREATE INDEX IF NOT EXISTS idx_vendor_verifications_vendor ON vendor_verifications(vendor_id);
CREATE INDEX IF NOT EXISTS idx_vendor_staff_members_vendor ON vendor_staff_members(vendor_id);
CREATE INDEX IF NOT EXISTS idx_vendor_staff_members_invite_token ON vendor_staff_members(invite_token);
CREATE INDEX IF NOT EXISTS idx_password_reset_tokens_token ON password_reset_tokens(token);
