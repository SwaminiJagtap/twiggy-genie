
import { useCallback, useEffect, useState } from "react";
import {
  ShoppingBag,
  Plus,
  Minus,
  Trash2,
  Utensils,
  ArrowRight,
  LoaderCircle,
} from "lucide-react";

import {
  getCart,
  updateCartItem,
  removeCartItem,
  type CartItem,
} from "../services/api";

const CART_UPDATED_EVENT = "twiggy-cart-updated";

function notifyCartUpdated() {
  window.dispatchEvent(
    new CustomEvent(CART_UPDATED_EVENT, {
      detail: { source: "cart-panel" },
    })
  );
}

function CartPanel() {
  const [items, setItems] = useState<CartItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [error, setError] = useState("");

  const subtotal = items.reduce((sum, item) => {
    return (
      sum +
      Number(item.unit_price) * Number(item.quantity)
    );
  }, 0);

  const deliveryFee = items.length > 0 ? 30 : 0;
  const total = subtotal + deliveryFee;

  const loadCart = useCallback(async () => {
    try {
      const response = await getCart();
      setItems(response.items || []);
      setError("");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load cart."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCart();

    const handleCartUpdate = (event: Event) => {
      const customEvent = event as CustomEvent<{
        source?: string;
      }>;

      // Do not reload again for updates triggered by this component.
      if (customEvent.detail?.source === "cart-panel") {
        return;
      }

      void loadCart();
    };

    window.addEventListener(
      CART_UPDATED_EVENT,
      handleCartUpdate
    );

    return () => {
      window.removeEventListener(
        CART_UPDATED_EVENT,
        handleCartUpdate
      );
    };
  }, [loadCart]);

  async function handleQuantityChange(
    item: CartItem,
    change: number
  ) {
    const currentQuantity = Number(item.quantity);
    const newQuantity = currentQuantity + change;

    if (!Number.isFinite(newQuantity) || newQuantity < 0) {
      setError("Invalid item quantity.");
      return;
    }

    setUpdating(true);
    setError("");

    try {
      if (newQuantity === 0) {
        await removeCartItem(item.id);
      } else {
        await updateCartItem(item.id, newQuantity);
      }

      await loadCart();
      notifyCartUpdated();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to update quantity."
      );
    } finally {
      setUpdating(false);
    }
  }

  async function handleRemoveItem(cartItemId: string) {
    setUpdating(true);
    setError("");

    try {
      await removeCartItem(cartItemId);
      await loadCart();
      notifyCartUpdated();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to remove item."
      );
    } finally {
      setUpdating(false);
    }
  }

  async function handleClearCart() {
    if (items.length === 0 || updating) return;

    setUpdating(true);
    setError("");

    try {
      const results = await Promise.allSettled(
        items.map((item) => removeCartItem(item.id))
      );

      const failedOperations = results.filter(
        (result) => result.status === "rejected"
      );

      // Always reload to show the actual server-side cart.
      await loadCart();

      if (failedOperations.length > 0) {
        setError(
          "Some items could not be removed. Please try again."
        );
      } else {
        notifyCartUpdated();
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to clear cart."
      );

      await loadCart();
    } finally {
      setUpdating(false);
    }
  }

  function handlePreviewOrder() {
    if (items.length === 0 || loading || updating) return;

    sessionStorage.setItem("twiggy_preview_order", "true");
    window.dispatchEvent(new Event("open-genie-chat"));
  }

  return (
    <aside className="cart-panel">
      <div className="cart-header">
        <div>
          <h2>Your Cart</h2>
          <p>Review your selected items</p>
        </div>

        <div className="cart-icon">
          <ShoppingBag size={21} />
        </div>
      </div>

      {loading ? (
        <div className="cart-empty">
          <LoaderCircle
            className="thinking-spinner"
            size={28}
          />
          <p>Loading your cart...</p>
        </div>
      ) : items.length === 0 ? (
        <div className="cart-empty">
          <div className="empty-cart-icon">
            <Utensils size={32} />
          </div>

          <h3>Your cart is empty</h3>

          <p>
            Looks like you haven't added anything yet.
            Let Genie help you find something delicious!
          </p>
        </div>
      ) : (
        <div className="cart-items">
          <h3>Order Summary ({items.length})</h3>

          {items.map((item) => (
            <div className="cart-item" key={item.id}>
              <div className="item-details">
                <h4>
                  {item.dishes?.name || "Dish unavailable"}
                </h4>

                <p>
                  ₹{Number(item.unit_price).toFixed(0)} ×{" "}
                  {Number(item.quantity)}
                </p>

                <button
                  className="cart-remove-item"
                  onClick={() => handleRemoveItem(item.id)}
                  disabled={updating}
                >
                  <Trash2 size={12} />
                  Remove
                </button>
              </div>

              <div className="quantity-control">
                <button
                  aria-label="Decrease quantity"
                  onClick={() =>
                    handleQuantityChange(item, -1)
                  }
                  disabled={updating}
                >
                  <Minus size={13} />
                </button>

                <span>{Number(item.quantity)}</span>

                <button
                  aria-label="Increase quantity"
                  onClick={() =>
                    handleQuantityChange(item, 1)
                  }
                  disabled={updating}
                >
                  <Plus size={13} />
                </button>
              </div>
            </div>
          ))}

          <button
            className="clear-cart-button"
            onClick={handleClearCart}
            disabled={updating}
          >
            {updating ? (
              <LoaderCircle
                className="thinking-spinner"
                size={14}
              />
            ) : (
              <Trash2 size={14} />
            )}
            Clear Cart
          </button>
        </div>
      )}

      {error && (
        <p className="cart-error" role="alert">
          {error}
        </p>
      )}

      <div className="cart-footer">
        <div className="price-row">
          <span>Subtotal</span>
          <span>₹{subtotal.toFixed(0)}</span>
        </div>

        <div className="price-row">
          <span>Delivery fee</span>
          <span>₹{deliveryFee.toFixed(0)}</span>
        </div>

        <div className="price-row total-row">
          <strong>Total</strong>
          <strong>₹{total.toFixed(0)}</strong>
        </div>

        <button
          className="checkout-button"
          onClick={handlePreviewOrder}
          disabled={
            items.length === 0 || loading || updating
          }
        >
          Preview Order
          <ArrowRight size={17} />
        </button>

        <p className="checkout-note">
          You'll review your order before placing it.
        </p>
      </div>
    </aside>
  );
}

export default CartPanel;
