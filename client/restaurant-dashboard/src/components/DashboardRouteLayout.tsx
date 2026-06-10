import { Outlet } from "react-router-dom";

import { DashboardLayout } from "./DashboardLayout";

type DashboardRouteLayoutProps = {
  isAcceptingOrders: boolean;
  unreadAlertCount: number;
  onClearUnreadAlerts: () => void;
  onToggleOrders: () => void;
};

export function DashboardRouteLayout({
  isAcceptingOrders,
  unreadAlertCount,
  onClearUnreadAlerts,
  onToggleOrders,
}: DashboardRouteLayoutProps) {
  return (
    <DashboardLayout
      isAcceptingOrders={isAcceptingOrders}
      unreadAlertCount={unreadAlertCount}
      onClearUnreadAlerts={onClearUnreadAlerts}
      onToggleOrders={onToggleOrders}
    >
      <Outlet />
    </DashboardLayout>
  );
}
