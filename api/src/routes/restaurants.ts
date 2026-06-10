import { Router } from "express";

import { dbPool } from "../db/pool";

type RestaurantRow = {
  id: string;
  business_name: string;
  description: string | null;
  banner_url: string | null;
  delivery_fee: string;
  estimated_delivery_time: string;
  minimum_order_amount: string | number | null;
  is_active: boolean;
  address: string;
};

type MenuItemRow = {
  id: string;
  vendor_id: string;
  name: string;
  category: string | null;
  description: string | null;
  price: string;
  discount_price: string | null;
  image_url: string | null;
  is_popular: boolean;
  stock_limit: number | null;
  is_available: boolean;
};

export const restaurantsRouter = Router();

async function ensurePublicMenuColumns() {
  await dbPool.query("ALTER TABLE menu_items ADD COLUMN IF NOT EXISTS category VARCHAR(80) DEFAULT 'Popular'");
  await dbPool.query("ALTER TABLE menu_items ADD COLUMN IF NOT EXISTS image_url TEXT");
  await dbPool.query("ALTER TABLE menu_items ADD COLUMN IF NOT EXISTS is_popular BOOLEAN DEFAULT false");
  await dbPool.query("ALTER TABLE menu_items ADD COLUMN IF NOT EXISTS discount_price NUMERIC(10, 2)");
  await dbPool.query("ALTER TABLE menu_items ADD COLUMN IF NOT EXISTS stock_limit INTEGER");
  await dbPool.query("ALTER TABLE menu_items ADD COLUMN IF NOT EXISTS sort_order INTEGER DEFAULT 0");
}

function mapRestaurant(row: RestaurantRow, menuItems: MenuItemRow[]) {
  return {
    id: row.id,
    name: row.business_name,
    cuisine: row.description ?? "Nigerian meals",
    deliveryFee: `From ₦${Number(row.delivery_fee).toLocaleString("en-NG")}`,
    estimatedDeliveryTime: row.estimated_delivery_time,
    image: row.banner_url ?? "",
    isActive: row.is_active,
    rating: "New",
    tag: "Restaurant",
    address: row.address,
    minimumOrder: `₦${Number(row.minimum_order_amount ?? 0).toLocaleString("en-NG")}`,
    menu: menuItems
      .filter((item) => item.vendor_id === row.id)
      .map((item) => ({
        id: item.id,
        name: item.name,
        description: item.description ?? "",
        price: `₦${Number(item.price).toLocaleString("en-NG")}`,
        discountPrice: item.discount_price ? `₦${Number(item.discount_price).toLocaleString("en-NG")}` : "",
        imageUrl: item.image_url ?? "",
        isPopular: item.is_popular,
        stockLimit: item.stock_limit,
        isAvailable: item.is_available,
        category: item.category ?? "Popular",
      })),
  };
}

restaurantsRouter.get("/restaurants", async (_req, res, next) => {
  try {
    await ensurePublicMenuColumns();

    const restaurantsResult = await dbPool.query<RestaurantRow>(
      `
        SELECT id, business_name, description, banner_url, delivery_fee, estimated_delivery_time, minimum_order_amount, is_active, address
        FROM vendors
        ORDER BY created_at DESC
      `,
    );

    const menuResult = await dbPool.query<MenuItemRow>(
      `
        SELECT id, vendor_id, name, category, description, price, discount_price, image_url, is_popular, stock_limit, is_available
        FROM menu_items
        ORDER BY sort_order ASC, created_at DESC
      `,
    );

    res.status(200).json({
      restaurants: restaurantsResult.rows.map((restaurant) => mapRestaurant(restaurant, menuResult.rows)),
    });
  } catch (error) {
    next(error);
  }
});

restaurantsRouter.get("/customer-home", async (_req, res, next) => {
  try {
    await ensurePublicMenuColumns();

    const restaurantsResult = await dbPool.query<RestaurantRow>(
      `
        SELECT id, business_name, description, banner_url, delivery_fee, estimated_delivery_time, minimum_order_amount, is_active, address
        FROM vendors
        ORDER BY is_active DESC, created_at DESC
      `,
    );

    const menuResult = await dbPool.query<MenuItemRow>(
      `
        SELECT id, vendor_id, name, category, description, price, discount_price, image_url, is_popular, stock_limit, is_available
        FROM menu_items
        ORDER BY sort_order ASC, created_at DESC
      `,
    );

    const restaurants = restaurantsResult.rows.map((restaurant) => mapRestaurant(restaurant, menuResult.rows));
    const availableMenu = menuResult.rows.filter((item) => item.is_available);
    const categories = Array.from(new Set(availableMenu.map((item) => item.category ?? "Popular"))).slice(0, 8);
    const fastestEta = restaurants
      .filter((restaurant) => restaurant.isActive)
      .map((restaurant) => Number.parseInt(restaurant.estimatedDeliveryTime, 10))
      .filter((eta) => Number.isFinite(eta))
      .sort((left, right) => left - right)[0];

    res.status(200).json({
      categories,
      offers: [
        {
          title: `${restaurants.filter((restaurant) => restaurant.isActive).length} kitchens open`,
          detail: "Order from active restaurants accepting customer orders now.",
        },
        {
          title: fastestEta ? `From ${fastestEta} mins` : "Fast delivery picks",
          detail: "Find restaurants with shorter prep and delivery windows.",
        },
        {
          title: `${availableMenu.length} meals available`,
          detail: "Browse currently available meals from local menus.",
        },
      ],
      featuredRestaurants: restaurants.filter((restaurant) => restaurant.isActive).slice(0, 3),
      collections: [
        {
          id: "lunch",
          title: "Best for lunch",
          detail: "Available rice and grill meals suited to a quick lunch.",
        },
        {
          id: "budget",
          title: "Under ₦5,000",
          detail: "Restaurants with at least one available meal priced at ₦5,000 or less.",
        },
        {
          id: "buka",
          title: "Buka favorites",
          detail: "Buka-style meals including amala, swallow, soups, and local staples.",
        },
        {
          id: "fast",
          title: "Fast delivery picks",
          detail: "Active restaurants whose estimated delivery starts within 25 minutes.",
        },
      ],
      steps: ["Enter your address", "Choose a restaurant", "Track your order live"],
      benefits: [
        {
          title: "Real-time tracking",
          detail: "Follow each order from kitchen acceptance to doorstep delivery.",
        },
        {
          title: "Trusted local restaurants",
          detail: "Discover Nigerian kitchens customers already know and rate highly.",
        },
        {
          title: "Fast reorder flow",
          detail: "Get back to meals you love without rebuilding the same basket.",
        },
      ],
    });
  } catch (error) {
    next(error);
  }
});

restaurantsRouter.get("/restaurants/:restaurantId", async (req, res, next) => {
  try {
    await ensurePublicMenuColumns();

    const restaurantsResult = await dbPool.query<RestaurantRow>(
      `
        SELECT id, business_name, description, banner_url, delivery_fee, estimated_delivery_time, minimum_order_amount, is_active, address
        FROM vendors
        WHERE id = $1
        LIMIT 1
      `,
      [req.params.restaurantId],
    );

    const restaurant = restaurantsResult.rows[0];

    if (!restaurant) {
      res.status(404).json({
        message: "Restaurant not found.",
      });
      return;
    }

    const menuResult = await dbPool.query<MenuItemRow>(
      `
        SELECT id, vendor_id, name, category, description, price, discount_price, image_url, is_popular, stock_limit, is_available
        FROM menu_items
        WHERE vendor_id = $1
        ORDER BY sort_order ASC, created_at DESC
      `,
      [req.params.restaurantId],
    );

    res.status(200).json({
      restaurant: mapRestaurant(restaurant, menuResult.rows),
    });
  } catch (error) {
    next(error);
  }
});
