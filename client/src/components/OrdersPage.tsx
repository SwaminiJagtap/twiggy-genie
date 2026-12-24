
import { useEffect, useState } from "react";
import {
  Package,
  Clock,
  MapPin,
  IndianRupee,
  RefreshCw,
  ShoppingBag,
  Truck,
  CheckCircle2,
  XCircle
} from "lucide-react";
import { getMyOrders, type Order } from "../services/api";

function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadOrders() {
    try {
      setLoading(true);
      setError("");
      const data = await getMyOrders();
      setOrders(data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load orders."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadOrders();
  }, []);

  function getStatusIcon(status: string) {
    const value = status.toLowerCase();

    if (value.includes("deliver")) return <CheckCircle2 size={18} />;
    if (value.includes("cancel")) return <XCircle size={18} />;
    if (value.includes("out")) return <Truck size={18} />;

    return <Clock size={18} />;
  }

  function getStatusClass(status: string) {
    const value = status.toLowerCase();

    if (value.includes("deliver")) return "delivered";
    if (value.includes("cancel")) return "cancelled";
    if (value.includes("out")) return "out-for-delivery";

    return "processing";
  }

  function formatDate(date: string) {
    return new Date(date).toLocaleString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit"
    });
  }

  return (
    <div className="orders-page">
      <div className="orders-header">
        <div>
          <span className="orders-eyebrow">YOUR FOOD JOURNEY</span>
          <h1>My Orders</h1>
          <p>All your delicious moments, in one place.</p>
        </div>

        <button
          className="orders-refresh-btn"
          onClick={loadOrders}
          disabled={loading}
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      {loading ? (
        <div className="orders-message">
          <RefreshCw className="orders-spinner" size={28} />
          <p>Loading your orders...</p>
        </div>
      ) : error ? (
        <div className="orders-message orders-error">
          <p>{error}</p>
          <button onClick={loadOrders}>Try again</button>
        </div>
      ) : orders.length === 0 ? (
        <div className="orders-empty">
          <div className="orders-empty-icon">
            <ShoppingBag size={36} />
          </div>
          <h2>No orders yet!</h2>
          <p>Your next delicious meal is waiting for you.</p>
        </div>
      ) : (
        <div className="orders-list">
          {orders.map((order) => (
            <div className="order-card" key={order.id}>
              <div className="order-card-top">
                <div className="order-icon">
                  <Package size={22} />
                </div>

                <div className="order-heading">
                  <h3>Order #{order.id.slice(0, 8)}</h3>
                  <p>{formatDate(order.created_at)}</p>
                </div>

                <span
                  className={`order-status ${getStatusClass(order.status)}`}
                >
                  {getStatusIcon(order.status)}
                  {order.status.replaceAll("_", " ")}
                </span>
              </div>

              <div className="order-card-details">
                <div className="order-detail">
                  <IndianRupee size={17} />
                  <div>
                    <small>Order total</small>
                    <strong>₹{Number(order.total_amount).toFixed(2)}</strong>
                  </div>
                </div>

                <div className="order-detail">
                  <MapPin size={17} />
                  <div>
                    <small>Delivery address</small>
                    <strong>{order.delivery_address}</strong>
                  </div>
                </div>

                <div className="order-detail">
                  <Clock size={17} />
                  <div>
                    <small>Estimated delivery</small>
                    <strong>
                      {order.estimated_delivery_minutes != null
                        ? `${order.estimated_delivery_minutes} minutes`
                        : "Not available"}
                    </strong>
                  </div>
                </div>
              </div>

              <div className="order-card-footer">
                <span>Thank you for ordering with Twiggy Genie!</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default OrdersPage;
