
import { Router } from "express";
import { supabase } from "../config/supabase.js";
import { authenticateToken } from "../middleware/authMiddleware.js";

const router = Router();


// Get all orders for the logged-in user
router.get("/", authenticateToken, async (req, res) => {
  try {
    const userId = (req as any).userId;

    const { data: orders, error } = await supabase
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
      .eq("user_id", userId)
      .order("created_at", { ascending: false });

    if (error) throw error;

    return res.status(200).json({
      success: true,
      count: orders?.length ?? 0,
      orders: orders ?? []
    });

  } catch (error) {
    console.error("Get orders error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve your orders."
    });
  }
});


// Preview order before placing it
router.post("/preview", authenticateToken, async (req, res) => {
  try {
    const userId = (req as any).userId;

    // Get active cart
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

    // Get cart items and official dish details
    const { data: items, error: itemsError } = await supabase
      .from("cart_items")
      .select(`
        id,
        dish_id,
        quantity,
        unit_price,
        dishes (
          id,
          name,
          price,
          restaurant_id,
          veg_type,
          allergens,
          prep_minutes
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

    // Check dish prices and collect restaurant IDs
    const restaurantIds = new Set<string>();

    for (const item of items) {
      const dish = item.dishes as any;

      if (!dish) {
        return res.status(400).json({
          success: false,
          message: `Dish ${item.dish_id} was not found.`
        });
      }

      if (Number(item.unit_price) !== Number(dish.price)) {
        return res.status(400).json({
          success: false,
          message: "A dish price has changed. Please update your cart and preview again.",
          dishId: item.dish_id,
          oldPrice: item.unit_price,
          currentPrice: dish.price
        });
      }

      restaurantIds.add(dish.restaurant_id);
    }

    // Check that all restaurants are open
    const { data: restaurants, error: restaurantError } = await supabase
      .from("restaurants")
      .select("id, name, is_open")
      .in("id", Array.from(restaurantIds));

    if (restaurantError) throw restaurantError;

    const closedRestaurant = restaurants?.find(
      (restaurant) => !restaurant.is_open
    );

    if (closedRestaurant) {
      return res.status(400).json({
        success: false,
        message: `${closedRestaurant.name} is currently closed.`,
        restaurantId: closedRestaurant.id
      });
    }

    // Calculate order total
    const totalAmount = items.reduce(
      (total, item) =>
        total + Number(item.quantity) * Number(item.unit_price),
      0
    );

    // Get user profile
  
    // Get user profile (budget and city)
    const { data: profile, error: profileError } = await supabase
      .from("user_profiles")
      .select("budget, city")
      .eq("id", userId)
      .single();

    if (profileError) throw profileError;

    // Get the user's default saved delivery address
    const { data: savedAddress, error: addressError } = await supabase
      .from("user_addresses")
      .select(`
        id,
        address_type,
        recipient_name,
        phone,
        house_number,
        building_name,
        street_area,
        landmark,
        city,
        state,
        pincode,
        is_default
      `)
      .eq("user_id", userId)
      .eq("is_default", true)
      .maybeSingle();

    if (addressError) throw addressError;

    // Validate delivery address
    if (!savedAddress) {
      return res.status(400).json({
        success: false,
        message: "Please add and select a default delivery address in your profile."
      });
    }

    // Format address for order preview
    const deliveryAddress = [
      savedAddress.recipient_name,
      savedAddress.phone,
      savedAddress.house_number,
      savedAddress.building_name,
      savedAddress.street_area,
      savedAddress.landmark,
      savedAddress.city,
      savedAddress.state,
      savedAddress.pincode
    ]
      .filter(Boolean)
      .join(", ");

    // Check budget when configured
    if (
      profile.budget !== null &&
      totalAmount > Number(profile.budget)
    ) {
      return res.status(400).json({
        success: false,
        message: "Order total exceeds your budget.",
        budget: profile.budget,
        totalAmount
      });
    }

    // Generate confirmation ID valid for 10 minutes
    const expiresAt = new Date(
      Date.now() + 10 * 60 * 1000
    ).toISOString();

    const { data: confirmation, error: confirmationError } =
      await supabase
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
            unitPrice: Number(item.unit_price)
          }))
        })
        .select("id, expires_at")
        .single();

    if (confirmationError) throw confirmationError;

    return res.status(200).json({
      success: true,
      message: "Please review your order before confirming.",
      items,
      totalAmount,
      budget: profile.budget,
      deliveryAddress,
      confirmationId: confirmation.id,
      expiresAt: confirmation.expires_at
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
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
        confirmationId
      )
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
        message.includes("Invalid confirmation") ||
        message.includes("budget") ||
        message.includes("Delivery address") ||
        message.includes("restaurant") ||
        message.includes("price") ||
        message.includes("Cart changed")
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
      message: "An unexpected error occurred while placing your order."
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

export default router;
