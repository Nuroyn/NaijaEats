import { Navigate, Route, Routes } from "react-router-dom";

import { AppShell } from "./components/AppShell";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { DashboardPage } from "./pages/DashboardPage";
import { DeliveriesPage } from "./pages/DeliveriesPage";
import { DeliveryDetailPage } from "./pages/DeliveryDetailPage";
import { EarningsPage } from "./pages/EarningsPage";
import { LoginPage } from "./pages/LoginPage";
import { ProfilePage } from "./pages/ProfilePage";
import { SignUpPage } from "./pages/SignUpPage";

export function App() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route element={<LoginPage />} path="/login" />
        <Route element={<SignUpPage />} path="/signup" />

        <Route element={<ProtectedRoute />}>
          <Route element={<DashboardPage />} path="/" />
          <Route element={<DeliveriesPage />} path="/deliveries" />
          <Route element={<DeliveryDetailPage />} path="/deliveries/:deliveryId" />
          <Route element={<EarningsPage />} path="/earnings" />
          <Route element={<ProfilePage />} path="/profile" />
        </Route>
      </Route>
      <Route element={<Navigate replace to="/" />} path="*" />
    </Routes>
  );
}
