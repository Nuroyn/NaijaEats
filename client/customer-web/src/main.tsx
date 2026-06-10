import React from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";

import { App } from "./App";
import { AddressProvider } from "./context/AddressContext";
import { CartProvider } from "./context/CartContext";
import { OrderProvider } from "./context/OrderContext";
import "./styles/global.css";

createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <BrowserRouter>
      <CartProvider>
        <AddressProvider>
          <OrderProvider>
            <App />
          </OrderProvider>
        </AddressProvider>
      </CartProvider>
    </BrowserRouter>
  </React.StrictMode>,
);
