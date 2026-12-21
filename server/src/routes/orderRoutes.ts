import { Router } from "express";
import { supabase } from "../config/supabase.js";
import { authenticateToken } from "../middleware/authMiddleware.js";

const router = Router();

// Preview order before placing it
router.post("/preview", authenticateToken, async (req, res) => {
  try {
    const userId = (req as any).userId;

    // Get the user's active cart
    const { data: cart, error: cartError } = await supabase
      .from("carts")
      .select("id")
      .eq("user_id", userId)
      .eq("status", "active")
      .maybeSingle();

    if (cartError) throw cartError;

    if (!cart) {
      return res.status(400).json({
        success: false,
        message: "Your cart is empty."
      });
    }

    // Get cart items and their dish details
    const { data: items, error: itemsError } = await supabase
      .from("cart_items")
      .select(`
        id,
        dish_id,
        quantity,
        unit_price,
        dishes (
          name,
          price,
          is_available,
          restaurant_id
        )
      `)
      .eq("cart_id", cart.id);

    if (itemsError) throw itemsError;

    if (!items || items.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Your cart is empty."
      });
    }

    // Calculate total amount
    const totalAmount = items.reduce(
      (total, item) => total + item.quantity * item.unit_price,
      0
    );

    // Get user budget and delivery address
    const { data: profile, error: profileError } = await supabase
      .from("user_profiles")
    .select("budget, city, delivery_address")
      .eq("id", userId)
      .single();

    if (profileError) throw profileError;

    // Check budget
    if (totalAmount > profile.budget) {
      return res.status(400).json({
        success: false,
        message: "Order total exceeds your budget.",
        budget: profile.budget,
        totalAmount
      });
    }

    // Generate confirmation ID valid for 10 minutes
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString();

    const { data: confirmation, error: confirmationError } = await supabase
      .from("order_confirmations")
     .insert({
  user_id: userId,
  cart_id: cart.id,
  total_amount: totalAmount,
  expires_at: expiresAt,
  cart_snapshot: items.map((item) => ({
    cartItemId: item.id,
    dishId: item.dish_id,
    quantity: item.quantity,
    unitPrice: item.unit_price
  }))
})
      .select()
      .single();

    if (confirmationError) throw confirmationError;

    return res.status(200).json({
      success: true,
      message: "Please review your order before confirming.",
      items,
      totalAmount,
      budget: profile.budget,
      deliveryAddress: profile.delivery_address,
      confirmationId: confirmation.id,
      expiresAt
    });

  } catch (error) {
    console.error("Order preview error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to preview order."
    });
  }
});
// Place order after explicit user confirmation
router.post("/place", authenticateToken, async (req, res) => {
  try {
    const userId = (req as any).userId;
   const { confirmationId } = req.body || {};

    if (
      typeof confirmationId !== "string" ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(confirmationId)
    ) {
      return res.status(400).json({
        success: false,
        message: "A valid confirmation ID is required."
      });
    }

    const { data, error } = await supabase.rpc(
      "place_order_transaction",
      {
        p_user_id: userId,
        p_confirmation_id: confirmationId
      }
    );

  if (error) {
  console.error("Place order transaction error:", error);

  const message = error.message || "";

  if (
    message.includes("Confirmation already used") ||
    message.includes("expired") ||
    message.includes("Invalid confirmation")
  ) {
    return res.status(400).json({
      success: false,
      message
    });
  }

  return res.status(500).json({
    success: false,
    message: "Unable to place order due to a server error."
  });
}

    return res.status(201).json(data);

  } catch (error) {
    console.error("Place order error:", error);

    return res.status(500).json({
      success: false,
      message: "An unexpected error occurred while placing your order"
    });
  }
});

// Track order status
router.get("/track/:orderId", authenticateToken, async (req, res) => {
  try {
    const userId = (req as any).userId;
    const { orderId } = req.params;

    if (!orderId) {
      return res.status(400).json({
        success: false,
        message: "Order ID is required."
      });
    }

    const { data: order, error } = await supabase
      .from("orders")
      .select(`
        id,
        total_amount,
        status,
        delivery_address,
        estimated_delivery_minutes,
        created_at,
        updated_at
      `)
      .eq("id", orderId)
      .eq("user_id", userId)
      .maybeSingle();

    if (error) throw error;

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found."
      });
    }

    const { data: history, error: historyError } = await supabase
      .from("order_status_history")
      .select("status, changed_at")
      .eq("order_id", orderId)
      .order("changed_at", { ascending: true });

    if (historyError) throw historyError;

    return res.status(200).json({
      success: true,
      message: "Order details retrieved successfully.",
      order,
      statusHistory: history
    });

  } catch (error) {
    console.error("Track order error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to track order."
    });
  }
});

// Update order status (simulation)
router.patch("/update-status/:orderId", authenticateToken, async (req, res) => {
  try {
    const userId = (req as any).userId;
    const { orderId } = req.params;
    const { status } = req.body || {};

    const allowedStatuses = [
      "ACCEPTED",
      "PREPARING",
      "OUT_FOR_DELIVERY",
      "DELIVERED"
    ];

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order status."
      });
    }

    // Find order belonging to the logged-in user
    const { data: order, error: orderError } = await supabase
      .from("orders")
      .select("id, status")
      .eq("id", orderId)
      .eq("user_id", userId)
      .maybeSingle();

    if (orderError) throw orderError;

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found."
      });
    }

    const statusFlow = [
      "PLACED",
      "ACCEPTED",
      "PREPARING",
      "OUT_FOR_DELIVERY",
      "DELIVERED"
    ];

    const currentIndex = statusFlow.indexOf(order.status);
    const nextIndex = statusFlow.indexOf(status);

    if (nextIndex !== currentIndex + 1) {
      return res.status(400).json({
        success: false,
        message: `Invalid status transition from ${order.status} to ${status}.`
      });
    }

    // Update order status
    const { data: updatedOrder, error: updateError } = await supabase
      .from("orders")
      .update({
        status,
        updated_at: new Date().toISOString()
      })
      .eq("id", orderId)
      .eq("user_id", userId)
      .select()
      .single();

    if (updateError) throw updateError;

    // Save status history
    const { error: historyError } = await supabase
      .from("order_status_history")
      .insert({
        order_id: orderId,
        status
      });

    if (historyError) throw historyError;

    return res.status(200).json({
      success: true,
      message: "Order status updated successfully.",
      order: updatedOrder
    });

  } catch (error) {
    console.error("Update order status error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update order status."
    });
  }
});

export default router;