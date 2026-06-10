import { createContext, type ReactNode, useContext, useEffect, useMemo, useRef, useState } from "react";

import type { MenuItem, RestaurantListing } from "../models/restaurant";
import { clearCustomerCart, fetchCustomerCart, saveCustomerCart } from "../services/cart";
import { CUSTOMER_AUTH_CHANGED_EVENT, getCustomerToken } from "../services/auth";

const CART_STORAGE_KEY = "naijaeats.customerWeb.cart";

export type CartItem = {
  item: MenuItem;
  quantity: number;
};

type CartRestaurant = Pick<RestaurantListing, "id" | "name" | "estimatedDeliveryTime" | "minimumOrder">;

export type CartState = {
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
  const [authRevision, setAuthRevision] = useState(0);
  const hasLoadedServerCart = useRef(false);
  const lastSyncedCart = useRef("");

  useEffect(() => {
    function handleAuthChange() {
      setAuthRevision((currentRevision) => currentRevision + 1);
    }

    window.addEventListener(CUSTOMER_AUTH_CHANGED_EVENT, handleAuthChange);

    return () => {
      window.removeEventListener(CUSTOMER_AUTH_CHANGED_EVENT, handleAuthChange);
    };
  }, []);

  useEffect(() => {
    const token = getCustomerToken();
    hasLoadedServerCart.current = false;

    if (!token) {
      hasLoadedServerCart.current = true;
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
      return;
    }

    let isMounted = true;

    async function loadServerCart() {
      try {
        const serverCart = await fetchCustomerCart();

        if (!isMounted) {
          return;
        }

        if (serverCart.items.length) {
          lastSyncedCart.current = serializeCart(serverCart);
          setCart(serverCart);
          window.localStorage.removeItem(CART_STORAGE_KEY);
          return;
        }

        if (cart.items.length) {
          const savedCart = await saveCustomerCart(cart);

          if (isMounted) {
            lastSyncedCart.current = serializeCart(savedCart);
            setCart(savedCart);
            window.localStorage.removeItem(CART_STORAGE_KEY);
          }
          return;
        }

        lastSyncedCart.current = serializeCart(emptyCart);
        window.localStorage.removeItem(CART_STORAGE_KEY);
      } finally {
        if (isMounted) {
          hasLoadedServerCart.current = true;
        }
      }
    }

    void loadServerCart();

    return () => {
      isMounted = false;
    };
  }, [authRevision]);

  useEffect(() => {
    const token = getCustomerToken();

    if (!token) {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
      return;
    }

    if (!hasLoadedServerCart.current) {
      return;
    }

    const serializedCart = serializeCart(cart);

    if (serializedCart === lastSyncedCart.current) {
      return;
    }

    lastSyncedCart.current = serializedCart;

    if (!cart.items.length) {
      void clearCustomerCart().catch(() => undefined);
      return;
    }

    void saveCustomerCart(cart).catch(() => undefined);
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

  function incrementItem(itemId: string) {
    setCart((currentCart) => ({
      ...currentCart,
      items: currentCart.items.map((cartItem) =>
        cartItem.item.id === itemId ? { ...cartItem, quantity: cartItem.quantity + 1 } : cartItem,
      ),
    }));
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

  const value = useMemo<CartContextValue>(() => {
    return {
      ...cart,
      itemCount: cart.items.reduce((count, cartItem) => count + cartItem.quantity, 0),
      subtotal: cart.items.reduce((total, cartItem) => total + parseNaira(cartItem.item.price) * cartItem.quantity, 0),
      addItem,
      incrementItem,
      decrementItem,
      removeItem,
      clearCart,
    };
  }, [cart]);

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

function serializeCart(cart: CartState) {
  return JSON.stringify({
    restaurantId: cart.restaurant?.id ?? "",
    items: cart.items.map((cartItem) => ({
      itemId: cartItem.item.id,
      quantity: cartItem.quantity,
    })),
  });
}

function parseNaira(price: string) {
  return Number(price.replace(/[^\d]/g, "")) || 0;
}
