import { createContext, type ReactNode, useContext, useEffect, useMemo, useState } from "react";

import type { MenuItem, RestaurantListing } from "../models/restaurant";
import { parseNaira } from "../utils/currency";

const CART_STORAGE_KEY = "naijaeats.customerApp.cart";

export type CartItem = {
  item: MenuItem;
  quantity: number;
};

type CartRestaurant = Pick<RestaurantListing, "id" | "name" | "estimatedDeliveryTime" | "minimumOrder">;

type CartState = {
  restaurant: CartRestaurant | null;
  items: CartItem[];
};

type CartContextValue = CartState & {
  itemCount: number;
  subtotal: number;
  addItem: (restaurant: RestaurantListing, item: MenuItem) => void;
  incrementItem: (itemId: string) => void;
  decrementItem: (itemId: string) => void;
  removeItem: (itemId: string) => void;
  clearCart: () => void;
};

const emptyCart: CartState = {
  restaurant: null,
  items: [],
};

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const [cart, setCart] = useState<CartState>(readStoredCart);

  useEffect(() => {
    window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
  }, [cart]);

  function addItem(restaurant: RestaurantListing, item: MenuItem) {
    setCart((currentCart) => {
      const cartRestaurant = {
        id: restaurant.id,
        name: restaurant.name,
        estimatedDeliveryTime: restaurant.estimatedDeliveryTime,
        minimumOrder: restaurant.minimumOrder,
      };
      const activeCart = currentCart.restaurant?.id === restaurant.id ? currentCart : { restaurant: cartRestaurant, items: [] };
      const existingItem = activeCart.items.find((cartItem) => cartItem.item.id === item.id);

      if (existingItem) {
        return {
          ...activeCart,
          items: activeCart.items.map((cartItem) =>
            cartItem.item.id === item.id ? { ...cartItem, quantity: cartItem.quantity + 1 } : cartItem,
          ),
        };
      }

      return {
        restaurant: cartRestaurant,
        items: [...activeCart.items, { item, quantity: 1 }],
      };
    });
  }

  function incrementItem(itemId: string) {
    setCart((currentCart) => ({
      ...currentCart,
      items: currentCart.items.map((cartItem) =>
        cartItem.item.id === itemId ? { ...cartItem, quantity: cartItem.quantity + 1 } : cartItem,
      ),
    }));
  }

  function decrementItem(itemId: string) {
    setCart((currentCart) => {
      const items = currentCart.items
        .map((cartItem) =>
          cartItem.item.id === itemId ? { ...cartItem, quantity: cartItem.quantity - 1 } : cartItem,
        )
        .filter((cartItem) => cartItem.quantity > 0);

      return items.length ? { ...currentCart, items } : emptyCart;
    });
  }

  function removeItem(itemId: string) {
    setCart((currentCart) => {
      const items = currentCart.items.filter((cartItem) => cartItem.item.id !== itemId);
      return items.length ? { ...currentCart, items } : emptyCart;
    });
  }

  function clearCart() {
    setCart(emptyCart);
  }

  const value = useMemo<CartContextValue>(
    () => ({
      ...cart,
      itemCount: cart.items.reduce((count, cartItem) => count + cartItem.quantity, 0),
      subtotal: cart.items.reduce((total, cartItem) => total + parseNaira(cartItem.item.price) * cartItem.quantity, 0),
      addItem,
      incrementItem,
      decrementItem,
      removeItem,
      clearCart,
    }),
    [cart],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const cart = useContext(CartContext);

  if (!cart) {
    throw new Error("useCart must be used within CartProvider.");
  }

  return cart;
}

function readStoredCart(): CartState {
  const storedCart = window.localStorage.getItem(CART_STORAGE_KEY);

  if (!storedCart) {
    return emptyCart;
  }

  try {
    const parsedCart = JSON.parse(storedCart) as CartState;
    return Array.isArray(parsedCart.items) ? parsedCart : emptyCart;
  } catch {
    return emptyCart;
  }
}
