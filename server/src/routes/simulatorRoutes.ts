
import { Router } from "express";
import { supabase } from "../config/supabase.js";
import dotenv from "dotenv";

dotenv.config();

const router = Router();

const simulatorSecret = process.env.SIMULATOR_SECRET;

// Backend-controlled order status simulator
router.post("/advance/:orderId", async (req, res) => {
  try {
    // Verify simulator secret
    const providedSecret = req.headers["x-simulator-secret"];

    if (
      !simulatorSecret ||
      typeof providedSecret !== "string" ||
      providedSecret !== simulatorSecret
    ) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized simulator access."
      });
    }

    const { orderId } = req.params;

    if (!orderId) {
      return res.status(400).json({
        success: false,
        message: "Order ID is required."
      });
    }

    // Find the order
    const { data: order, error: orderError } = await supabase
      .from("orders")
      .select("id, status")
      .eq("id", orderId)
      .maybeSingle();

    if (orderError) throw orderError;

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found."
      });
    }

    // Define valid order lifecycle
    const statusFlow = [
      "PLACED",
      "ACCEPTED",
      "PREPARING",
      "OUT_FOR_DELIVERY",
      "DELIVERED"
    ];

    const currentIndex = statusFlow.indexOf(order.status);

    if (currentIndex === -1 || currentIndex === statusFlow.length - 1) {
      return res.status(400).json({
        success: false,
        message: `Order cannot advance from ${order.status}.`
      });
    }

    const nextStatus = statusFlow[currentIndex + 1];

    // Update order status only if it has not changed
    const { data: updatedOrder, error: updateError } = await supabase
      .from("orders")
      .update({
        status: nextStatus,
        updated_at: new Date().toISOString()
      })
      .eq("id", orderId)
      .eq("status", order.status)
      .select()
      .maybeSingle();

    if (updateError) throw updateError;

    if (!updatedOrder) {
      return res.status(409).json({
        success: false,
        message: "Order status changed. Please try again."
      });
    }

    // Save status history
    const { error: historyError } = await supabase
      .from("order_status_history")
      .insert({
        order_id: orderId,
        status: nextStatus
      });

    if (historyError) throw historyError;

    return res.status(200).json({
      success: true,
      message: "Order status advanced successfully.",
      order: updatedOrder
    });

  } catch (error) {
    console.error("Order simulator error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to advance order status."
    });
  }
});

export default router;
