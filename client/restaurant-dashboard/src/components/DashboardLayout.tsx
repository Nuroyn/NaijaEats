import { Sidebar } from "./Sidebar";
import { TopBar } from "./TopBar";

type DashboardLayoutProps = {
  children: React.ReactNode;
  isAcceptingOrders: boolean;
  unreadAlertCount: number;
  onClearUnreadAlerts: () => void;
  onToggleOrders: () => void;
};

export function DashboardLayout({
  children,
  isAcceptingOrders,
  unreadAlertCount,
  onClearUnreadAlerts,
  onToggleOrders,
}: DashboardLayoutProps) {
  return (
    <div className="dashboard-shell">
      <Sidebar />
      <div className="dashboard-content">
        <TopBar
          isAcceptingOrders={isAcceptingOrders}
          unreadAlertCount={unreadAlertCount}
          onClearUnreadAlerts={onClearUnreadAlerts}
          onToggleOrders={onToggleOrders}
        />
        {children}
      </div>
    </div>
  );
}
