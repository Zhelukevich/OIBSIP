import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Button, ButtonLink } from "../components/Button";
import { PageContainer } from "../components/PageContainer";
import { api } from "../services/api";
import { formatPrice } from "../storefront";
import type { Order } from "../types";

const ordersRefreshInterval = 15000;

type OrdersState =
  { status: "loading" } | { status: "error" } | { status: "loaded"; orders: Order[] };

export function OrderHistory({ state, onRetry }: { state: OrdersState; onRetry: () => void }) {
  if (state.status === "loading")
    return (
      <p className="text-muted" role="status">
        Loading orders…
      </p>
    );
  if (state.status === "error") {
    return (
      <div className="grid justify-items-start gap-3">
        <p className="text-danger" role="alert">
          Could not load your orders.
        </p>
        <Button variant="outline" onClick={onRetry}>
          Try again
        </Button>
      </div>
    );
  }
  if (!state.orders.length) {
    return (
      <div className="counter-panel order-empty">
        <p>No orders yet.</p>
        <ButtonLink to="/#menu">
          Browse pizzas <span aria-hidden="true">→</span>
        </ButtonLink>
      </div>
    );
  }

  return (
    <ul className="order-list" aria-label="Your orders">
      {state.orders.map((order) => (
        <li key={order._id}>
          <Link to={`/orders/${order._id}`} className="order-card counter-panel">
            <div>
              <strong>Order #{order._id.slice(-6)}</strong>
              <p>{formatPrice(order.total, order.currency ?? "INR")}</p>
            </div>
            <span className="order-status" data-status={order.status}>
              {order.status.replaceAll("_", " ")}
            </span>
            <span className="order-card__arrow" aria-hidden="true">
              ↗
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function OrdersPage() {
  const [state, setState] = useState<OrdersState>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    let refreshTimer: number | undefined;

    async function loadOrders() {
      try {
        const { data } = await api.get<{ orders: Order[] }>("/orders/mine", { signal });
        if (!signal.aborted) setState({ status: "loaded", orders: data.orders });
      } catch {
        if (!signal.aborted) {
          setState((current) => (current.status === "loaded" ? current : { status: "error" }));
        }
      } finally {
        if (!signal.aborted) refreshTimer = window.setTimeout(loadOrders, ordersRefreshInterval);
      }
    }

    void loadOrders();
    return () => {
      controller.abort();
      window.clearTimeout(refreshTimer);
    };
  }, [attempt]);

  function retry() {
    setState({ status: "loading" });
    setAttempt((previous) => previous + 1);
  }

  return (
    <PageContainer width="reading" className="order-page">
      <h1 className="counter-title">My orders</h1>
      <OrderHistory state={state} onRetry={retry} />
    </PageContainer>
  );
}
