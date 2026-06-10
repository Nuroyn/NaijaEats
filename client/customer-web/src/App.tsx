import { Navigate, Route, Routes, useParams } from "react-router-dom";

import { ProtectedRoute } from "./components/ProtectedRoute";
import { AddressesPage } from "./pages/AddressesPage";
import { CartPage } from "./pages/CartPage";
import { CheckoutPage } from "./pages/CheckoutPage";
import { HomePage } from "./pages/HomePage";
import { LoginPage } from "./pages/LoginPage";
import { OrdersPage } from "./pages/OrdersPage";
import { OrderTrackingPage } from "./pages/OrderTrackingPage";
import { ProfilePage } from "./pages/ProfilePage";
import { ProtectedPlaceholderPage } from "./pages/ProtectedPlaceholderPage";
import { RestaurantDetailPage } from "./pages/RestaurantDetailPage";
import { RestaurantsPage } from "./pages/RestaurantsPage";
import { SignUpPage } from "./pages/SignUpPage";

export function App() {
  return (
    <Routes>
      <Route element={<HomePage />} path="/" />
      <Route element={<RestaurantsPage />} path="/restaurants" />
      <Route element={<RestaurantDetailRoute />} path="/restaurants/:restaurantId" />
      <Route element={<LoginPage />} path="/login" />
      <Route element={<SignUpPage />} path="/signup" />

      <Route element={<ProtectedRoute />}>
        <Route element={<ProfilePage />} path="/profile" />
        <Route element={<AddressesPage />} path="/profile/addresses" />
        <Route element={<OrdersPage />} path="/orders" />
        <Route element={<OrderTrackingPage />} path="/orders/:orderId" />
        <Route element={<CartPage />} path="/cart" />
        <Route element={<CheckoutPage />} path="/checkout" />
        <Route element={<ProtectedPlaceholderPage heading="Payments" title="Payment methods" />} path="/payment-methods" />
      </Route>

      <Route element={<Navigate replace to="/" />} path="*" />
    </Routes>
  );
}

function RestaurantDetailRoute() {
  const { restaurantId = "" } = useParams();
  return <RestaurantDetailPage restaurantId={restaurantId} />;
}
