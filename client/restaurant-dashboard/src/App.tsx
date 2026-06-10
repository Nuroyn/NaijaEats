import { useEffect, useRef, useState } from "react";
import { Navigate, Route, Routes, useLocation, useNavigate, useParams } from "react-router-dom";

import { DashboardRouteLayout } from "./components/DashboardRouteLayout";
import { NewOrderToast } from "./components/NewOrderToast";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { useDocumentTitle } from "./hooks/useDocumentTitle";
import type { MenuCategory, MenuItem, OrderStatus, RestaurantOrder } from "./models/dashboard";
import { DashboardPage } from "./pages/DashboardPage";
import { LoginPage } from "./pages/LoginPage";
import { MenuPage } from "./pages/MenuPage";
import { OrderDetailsPage } from "./pages/OrderDetailsPage";
import { OrdersPage } from "./pages/OrdersPage";
import { ProfilePage } from "./pages/ProfilePage";
import { ResetPasswordPage } from "./pages/ResetPasswordPage";
import { SettingsPage } from "./pages/SettingsPage";
import { StaffInvitePage } from "./pages/StaffInvitePage";
import { StaffPage } from "./pages/StaffPage";
import { SignUpPage } from "./pages/SignUpPage";
import {
  createRestaurantMenuItem,
  createRestaurantMenuCategory,
  deleteRestaurantMenuCategory,
  deleteRestaurantMenuItem,
  fetchRestaurantMenuCategories,
  fetchRestaurantMenuItems,
  fetchRestaurantOrders,
  fetchRestaurantOverview,
  getRestaurantAuth,
  isRestaurantAuthenticated,
  signOutRestaurant,
  type RestaurantOverview,
  updateRestaurantAvailability,
  updateRestaurantMenuItem,
  updateRestaurantMenuItemAvailability,
  updateRestaurantOrderStatus,
  reorderRestaurantMenuItems,
  uploadRestaurantMenuItemPhoto,
} from "./services/auth";
import {
  getNotificationPreferences,
  playNewOrderSound,
  type NotificationPreferences,
} from "./services/notifications";

export function App() {
  useDocumentTitle("NaijaEats Restaurant Dashboard");
  const location = useLocation();
  const navigate = useNavigate();

  const [isAcceptingOrders, setIsAcceptingOrders] = useState(() => {
    return getRestaurantAuth()?.vendor.isActive ?? true;
  });
  const [orders, setOrders] = useState<RestaurantOrder[]>([]);
  const [isLoadingOrders, setIsLoadingOrders] = useState(false);
  const [ordersError, setOrdersError] = useState("");
  const [orderUpdateError, setOrderUpdateError] = useState("");
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [menuCategories, setMenuCategories] = useState<MenuCategory[]>([]);
  const [overview, setOverview] = useState<RestaurantOverview | null>(null);
  const [notificationPreferences, setNotificationPreferences] = useState<NotificationPreferences>(() =>
    getNotificationPreferences(),
  );
  const [unreadAlertCount, setUnreadAlertCount] = useState(0);
  const [latestOrderAlert, setLatestOrderAlert] = useState<RestaurantOrder | null>(null);
  const knownOrderIdsRef = useRef<Set<string>>(new Set());
  const hasLoadedOrdersRef = useRef(false);

  function isSessionError(error: unknown) {
    return error instanceof Error && error.message.toLowerCase().includes("authentication");
  }

  function handleSessionExpired() {
    signOutRestaurant();
    navigate("/login", {
      replace: true,
      state: {
        sessionExpired: true,
      },
    });
  }

  function applyOrders(nextOrders: RestaurantOrder[], shouldAlert: boolean) {
    const knownOrderIds = knownOrderIdsRef.current;
    const newOrders = shouldAlert && hasLoadedOrdersRef.current
      ? nextOrders.filter((order) => !knownOrderIds.has(order.id) && order.status === "new")
      : [];

    knownOrderIdsRef.current = new Set(nextOrders.map((order) => order.id));
    hasLoadedOrdersRef.current = true;
    setOrders(nextOrders);

    if (!newOrders.length) {
      return;
    }

    const latestOrder = newOrders[0];
    setUnreadAlertCount((currentCount) => currentCount + newOrders.length);

    if (notificationPreferences.toastEnabled) {
      setLatestOrderAlert(latestOrder);
    }

    if (notificationPreferences.soundEnabled) {
      playNewOrderSound();
    }

    if (
      notificationPreferences.browserNotificationsEnabled &&
      "Notification" in window &&
      window.Notification.permission === "granted"
    ) {
      new window.Notification("New NaijaEats order", {
        body: `${latestOrder.customerName} · ${latestOrder.total}`,
      });
    }
  }

  useEffect(() => {
    if (!isRestaurantAuthenticated()) {
      return;
    }

    let isMounted = true;
    setIsLoadingOrders(true);
    setOrdersError("");

    Promise.all([
      fetchRestaurantMenuItems(),
      fetchRestaurantMenuCategories(),
      fetchRestaurantOrders(),
      fetchRestaurantOverview(),
    ])
      .then(([menuResponse, categoryResponse, orderResponse, overviewResponse]) => {
        if (isMounted) {
          setMenuItems(menuResponse.menuItems);
          setMenuCategories(categoryResponse.categories);
          applyOrders(orderResponse.orders, false);
          setOverview(overviewResponse.overview);
          setOrdersError("");
        }
      })
      .catch((error) => {
        if (isSessionError(error)) {
          handleSessionExpired();
          return;
        }

        if (isMounted) {
          setOrdersError(error instanceof Error ? error.message : "Unable to load dashboard data.");
        }
        // eslint-disable-next-line no-console
        console.error(error);
      })
      .finally(() => {
        if (isMounted) {
          setIsLoadingOrders(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [location.pathname]);

  useEffect(() => {
    if (!isRestaurantAuthenticated()) {
      return;
    }

    const intervalId = window.setInterval(() => {
      fetchRestaurantOrders()
        .then((response) => {
          applyOrders(response.orders, true);
          setOrdersError("");
        })
        .catch((error) => {
          if (isSessionError(error)) {
            handleSessionExpired();
            return;
          }

          setOrdersError(error instanceof Error ? error.message : "Unable to refresh restaurant orders.");
          // eslint-disable-next-line no-console
          console.error(error);
        });
    }, 15000);

    return () => window.clearInterval(intervalId);
  }, [notificationPreferences]);

  async function toggleOrders() {
    const nextValue = !isAcceptingOrders;
    setIsAcceptingOrders(nextValue);

    try {
      await updateRestaurantAvailability(nextValue);
    } catch (error) {
      setIsAcceptingOrders(!nextValue);
      // eslint-disable-next-line no-console
      console.error(error);
    }
  }

  async function updateOrderStatus(orderId: string, status: OrderStatus) {
    const previousOrders = orders;

    setOrders((currentOrders) =>
      currentOrders.map((order) => (order.id === orderId ? { ...order, status } : order)),
    );
    setOrderUpdateError("");

    try {
      const response = await updateRestaurantOrderStatus(orderId, status);
      setOrders((currentOrders) =>
        currentOrders.map((order) => (order.id === orderId ? response.order : order)),
      );
      const overviewResponse = await fetchRestaurantOverview();
      setOverview(overviewResponse.overview);
    } catch (error) {
      setOrders(previousOrders);
      if (isSessionError(error)) {
        handleSessionExpired();
        return;
      }

      setOrderUpdateError(error instanceof Error ? error.message : "Failed to update order.");
      // eslint-disable-next-line no-console
      console.error(error);
    }
  }

  async function toggleMenuItem(itemId: string) {
    const item = menuItems.find((currentItem) => currentItem.id === itemId);

    if (!item) {
      return;
    }

    const nextAvailability = !item.isAvailable;
    setMenuItems((currentItems) =>
      currentItems.map((currentItem) =>
        currentItem.id === itemId ? { ...currentItem, isAvailable: nextAvailability } : currentItem,
      ),
    );

    try {
      const response = await updateRestaurantMenuItemAvailability(itemId, nextAvailability);
      setMenuItems((currentItems) =>
        currentItems.map((currentItem) => (currentItem.id === itemId ? response.menuItem : currentItem)),
      );
    } catch (error) {
      setMenuItems((currentItems) =>
        currentItems.map((currentItem) => (currentItem.id === itemId ? item : currentItem)),
      );
      // eslint-disable-next-line no-console
      console.error(error);
    }
  }

  async function addMenuItem(item: Omit<MenuItem, "id" | "imageUrl" | "sortOrder">) {
    const response = await createRestaurantMenuItem(item);
    setMenuItems((currentItems) => [response.menuItem, ...currentItems]);
  }

  async function updateMenuItem(updatedItem: MenuItem) {
    const response = await updateRestaurantMenuItem(updatedItem);
    setMenuItems((currentItems) =>
      currentItems.map((item) => (item.id === updatedItem.id ? response.menuItem : item)),
    );
  }

  async function deleteMenuItem(itemId: string) {
    await deleteRestaurantMenuItem(itemId);
    setMenuItems((currentItems) => currentItems.filter((item) => item.id !== itemId));
  }

  async function uploadMenuItemPhoto(itemId: string, file: File) {
    const response = await uploadRestaurantMenuItemPhoto(itemId, file);
    setMenuItems((currentItems) => currentItems.map((item) => (item.id === itemId ? response.menuItem : item)));
  }

  async function addMenuCategory(name: string) {
    const response = await createRestaurantMenuCategory(name);
    setMenuCategories((currentCategories) => {
      if (currentCategories.some((category) => category.id === response.category.id)) {
        return currentCategories.map((category) =>
          category.id === response.category.id ? response.category : category,
        );
      }

      return [...currentCategories, response.category];
    });
  }

  async function deleteMenuCategory(categoryId: string) {
    await deleteRestaurantMenuCategory(categoryId);
    setMenuCategories((currentCategories) => currentCategories.filter((category) => category.id !== categoryId));
  }

  async function reorderMenuItems(itemIds: string[]) {
    const previousItems = menuItems;
    const orderedItems = itemIds
      .map((itemId) => menuItems.find((item) => item.id === itemId))
      .filter((item): item is MenuItem => Boolean(item));

    setMenuItems(orderedItems);

    try {
      const response = await reorderRestaurantMenuItems(itemIds);
      setMenuItems(response.menuItems);
    } catch (error) {
      setMenuItems(previousItems);
      // eslint-disable-next-line no-console
      console.error(error);
    }
  }

  return (
    <>
      <Routes>
      <Route element={<LoginPage />} path="/login" />
      <Route element={<SignUpPage />} path="/signup" />
      <Route element={<StaffInviteRoute />} path="/staff/invite/:token" />
      <Route element={<ResetPasswordRoute />} path="/reset-password/:token" />
      <Route element={<ProtectedRoute />}>
        <Route
          element={
            <DashboardRouteLayout
              isAcceptingOrders={isAcceptingOrders}
              unreadAlertCount={unreadAlertCount}
              onClearUnreadAlerts={() => setUnreadAlertCount(0)}
              onToggleOrders={toggleOrders}
            />
          }
        >
          <Route
            element={
              <DashboardPage
                isAcceptingOrders={isAcceptingOrders}
                menuItems={menuItems}
                overview={overview}
                orders={orders}
                isLoadingOrders={isLoadingOrders}
                ordersError={ordersError}
                orderUpdateError={orderUpdateError}
                onToggleItem={toggleMenuItem}
                onUpdateStatus={updateOrderStatus}
              />
            }
            path="/"
          />
          <Route
            element={
              <OrdersPage
                orders={orders}
                isLoadingOrders={isLoadingOrders}
                ordersError={ordersError}
                orderUpdateError={orderUpdateError}
                onUpdateStatus={updateOrderStatus}
              />
            }
            path="/orders"
          />
          <Route
            element={<OrderDetailsRoute orderUpdateError={orderUpdateError} onUpdateStatus={updateOrderStatus} />}
            path="/orders/:orderId"
          />
          <Route
            element={
              <MenuPage
                categories={menuCategories}
                menuItems={menuItems}
                onAddCategory={addMenuCategory}
                onAddItem={addMenuItem}
                onDeleteCategory={deleteMenuCategory}
                onDeleteItem={deleteMenuItem}
                onReorderItems={reorderMenuItems}
                onToggleItem={toggleMenuItem}
                onUpdateItem={updateMenuItem}
                onUploadPhoto={uploadMenuItemPhoto}
              />
            }
            path="/menu"
          />
          <Route
            element={
              <SettingsPage
                isAcceptingOrders={isAcceptingOrders}
                notificationPreferences={notificationPreferences}
                onNotificationPreferencesChange={setNotificationPreferences}
                onToggleOrders={toggleOrders}
              />
            }
            path="/settings"
          />
          <Route element={<StaffPage />} path="/staff" />
          <Route element={<ProfilePage />} path="/profile" />
        </Route>
      </Route>
      <Route element={<Navigate replace to="/" />} path="*" />
      </Routes>
      <NewOrderToast order={latestOrderAlert} onDismiss={() => setLatestOrderAlert(null)} />
    </>
  );
}

function StaffInviteRoute() {
  const { token = "" } = useParams();
  return <StaffInvitePage token={token} />;
}

function ResetPasswordRoute() {
  const { token = "" } = useParams();
  return <ResetPasswordPage token={token} />;
}

function OrderDetailsRoute({
  orderUpdateError,
  onUpdateStatus,
}: {
  orderUpdateError: string;
  onUpdateStatus: (orderId: string, status: OrderStatus) => Promise<void> | void;
}) {
  const { orderId = "" } = useParams();
  return <OrderDetailsPage orderId={orderId} updateError={orderUpdateError} onUpdateStatus={onUpdateStatus} />;
}
