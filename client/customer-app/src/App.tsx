import { Navigate, Route, Routes } from "react-router-dom";

import { AppShell } from "./components/AppShell";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { AccountPage } from "./pages/AccountPage";
import { AddressesPage } from "./pages/AddressesPage";
import { CartPage } from "./pages/CartPage";
import { CheckoutPage } from "./pages/CheckoutPage";
import { ExplorePage } from "./pages/ExplorePage";
import { HomePage } from "./pages/HomePage";
import { LoginPage } from "./pages/LoginPage";
import { OrderDetailPage } from "./pages/OrderDetailPage";
import { OrdersPage } from "./pages/OrdersPage";
import { RestaurantPage } from "./pages/RestaurantPage";
import { SignUpPage } from "./pages/SignUpPage";

export function App() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route element={<HomePage />} path="/" />
        <Route element={<ExplorePage />} path="/explore" />
        <Route element={<RestaurantPage />} path="/restaurants/:restaurantId" />
        <Route element={<CartPage />} path="/cart" />
        <Route element={<LoginPage />} path="/login" />
        <Route element={<SignUpPage />} path="/signup" />

        <Route element={<ProtectedRoute />}>
          <Route element={<CheckoutPage />} path="/checkout" />
          <Route element={<AccountPage />} path="/account" />
          <Route element={<AddressesPage />} path="/addresses" />
          <Route element={<OrdersPage />} path="/orders" />
          <Route element={<OrderDetailPage />} path="/orders/:orderId" />
        </Route>
      </Route>
      <Route element={<Navigate replace to="/" />} path="*" />
    </Routes>
  );
}
