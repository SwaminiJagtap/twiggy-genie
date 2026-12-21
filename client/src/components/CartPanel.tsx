import {
  ShoppingBag,
  Plus,
  Minus,
  Trash2,
  Utensils,
  ArrowRight,
} from "lucide-react";

function CartPanel() {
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

      <div className="cart-items">
        <h3>Order Summary</h3>

        <div className="cart-item">
          <div className="item-details">
            <h4>Paneer Butter Masala</h4>
            <p>₹220</p>
          </div>

          <div className="quantity-control">
            <button aria-label="Decrease quantity">
              <Minus size={13} />
            </button>

            <span>1</span>

            <button aria-label="Increase quantity">
              <Plus size={13} />
            </button>
          </div>
        </div>

        <div className="cart-item">
          <div className="item-details">
            <h4>Butter Naan</h4>
            <p>₹50</p>
          </div>

          <div className="quantity-control">
            <button aria-label="Decrease quantity">
              <Minus size={13} />
            </button>

            <span>2</span>

            <button aria-label="Increase quantity">
              <Plus size={13} />
            </button>
          </div>
        </div>

        <button className="clear-cart-button">
          <Trash2 size={14} />
          Clear Cart
        </button>
      </div>

      <div className="cart-footer">
        <div className="price-row">
          <span>Subtotal</span>
          <span>₹320</span>
        </div>

        <div className="price-row">
          <span>Delivery fee</span>
          <span>₹30</span>
        </div>

        <div className="price-row total-row">
          <strong>Total</strong>
          <strong>₹350</strong>
        </div>

        <button className="checkout-button">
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
