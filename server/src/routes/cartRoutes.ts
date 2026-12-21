import { Router } from "express";
import { supabase } from "../config/supabase.js";
import { authenticateToken } from "../middleware/authMiddleware.js";

const router = Router();
router.post("/add", authenticateToken, async (req, res) => {
  try {
    const userId = (req as any).userId;
    const { dishId, quantity = 1 } = req.body;

    if (
      typeof dishId !== "string" ||
      !dishId.trim() ||
      !Number.isInteger(quantity) ||
      quantity <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Valid dishId and positive quantity are required."
      });
    }

    // Get user profile
    const { data: user, error: userError } = await supabase
      .from("user_profiles")
      .select("id, diet, allergens, budget")
      .eq("id", userId)
      .maybeSingle();

    if (userError || !user) {
      return res.status(404).json({
        success: false,
        message: "User not found."
      });
    }

    // Get dish details
    const { data: dish, error: dishError } = await supabase
      .from("dishes")
      .select("*")
      .eq("id", dishId)
      .maybeSingle();

    if (dishError || !dish) {
      return res.status(404).json({
        success: false,
        message: "Dish not found."
      });
    }

    if (!dish.is_available) {
      return res.status(400).json({
        success: false,
        message: "This dish is currently unavailable."
      });
    }

    // Enforce diet preference
    const compatible =
      user.diet === "nonveg" ||
      dish.diet_type === user.diet ||
      (user.diet === "veg" && dish.diet_type === "jain");

    if (!compatible) {
      return res.status(400).json({
        success: false,
        message: "This dish does not match your dietary preference."
      });
    }

    // Fail closed when allergen data is unverified
    const userAllergens: string[] = user.allergens ?? [];

    if (userAllergens.length > 0 && !dish.allergen_data_verified) {
      return res.status(400).json({
        success: false,
        message: "Cannot add this dish because its allergen information is unverified."
      });
    }

    const dishAllergens: string[] = dish.allergens ?? [];
    const conflicts = userAllergens.filter((allergen) =>
      dishAllergens.includes(allergen)
    );

    if (conflicts.length > 0) {
      return res.status(400).json({
        success: false,
        message: "This dish contains an allergen in your profile.",
        allergens: conflicts
      });
    }

    // Get or create active cart
    let { data: cart, error: cartError } = await supabase
      .from("carts")
      .select("id")
      .eq("user_id", userId)
      .eq("status", "active")
      .maybeSingle();

    if (cartError) {
      throw cartError;
    }

    if (!cart) {
      const { data: newCart, error: createError } = await supabase
        .from("carts")
        .insert({ user_id: userId })
        .select("id")
        .single();

      if (createError) {
        throw createError;
      }

      cart = newCart;
    }

    // Add item to cart
    const { data: cartItem, error: itemError } = await supabase
      .from("cart_items")
      .insert({
        cart_id: cart.id,
        dish_id: dish.id,
        quantity,
        unit_price: dish.price
      })
      .select()
      .single();

    if (itemError) {
      throw itemError;
    }

    return res.status(201).json({
      success: true,
      message: "Dish added to cart.",
      cartId: cart.id,
      cartItem
    });

  } catch (error) {
    console.error("Add to cart error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to add dish to cart."
    });
  }
});
// View logged-in user's cart
router.get("/", authenticateToken, async (req, res) => {
  try {
    const userId = (req as any).userId;

    // Find the user's active cart
    const { data: cart, error: cartError } = await supabase
      .from("carts")
      .select("id, status, created_at")
      .eq("user_id", userId)
      .eq("status", "active")
      .maybeSingle();

    if (cartError) {
      throw cartError;
    }

    if (!cart) {
      return res.status(200).json({
        success: true,
        message: "Your cart is empty.",
        items: [],
        totalAmount: 0
      });
    }

    // Get cart items
    const { data: items, error: itemsError } = await supabase
      .from("cart_items")
      .select(`
        id,
        dish_id,
        quantity,
        unit_price,
        dishes (
          name,
          category,
          diet_type
        )
      `)
      .eq("cart_id", cart.id);

    if (itemsError) {
      throw itemsError;
    }

    const totalAmount = items.reduce(
      (total, item) => total + item.quantity * item.unit_price,
      0
    );

    return res.status(200).json({
      success: true,
      cartId: cart.id,
      itemCount: items.length,
      items,
      totalAmount
    });

  } catch (error) {
    console.error("View cart error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve cart."
    });
  }
});

// Update cart item quantity
router.patch("/update", authenticateToken, async (req, res) => {
  try {
    const userId = (req as any).userId;
    const { cartItemId, quantity } = req.body;

    if (
      typeof cartItemId !== "string" ||
      !Number.isInteger(quantity) ||
      quantity < 1
    ) {
      return res.status(400).json({
        success: false,
        message: "Valid cartItemId and quantity are required."
      });
    }

    const { data: cart, error: cartError } = await supabase
      .from("carts")
      .select("id")
      .eq("user_id", userId)
      .eq("status", "active")
      .maybeSingle();

    if (cartError) throw cartError;

    if (!cart) {
      return res.status(404).json({
        success: false,
        message: "Active cart not found."
      });
    }

    const { data: cartItem, error: itemError } = await supabase
      .from("cart_items")
      .select("id, cart_id, unit_price")
      .eq("id", cartItemId)
      .eq("cart_id", cart.id)
      .maybeSingle();

    if (itemError) throw itemError;

    if (!cartItem) {
      return res.status(404).json({
        success: false,
        message: "Cart item not found."
      });
    }

    const { data: updatedItem, error: updateError } = await supabase
      .from("cart_items")
      .update({ quantity })
      .eq("id", cartItemId)
      .select()
      .single();

    if (updateError) throw updateError;

    return res.status(200).json({
      success: true,
      message: "Cart quantity updated.",
      cartItem: updatedItem,
      itemTotal: quantity * cartItem.unit_price
    });

  } catch (error) {
    console.error("Update cart error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update cart."
    });
  }
});

// Remove item from cart
router.delete("/remove/:cartItemId", authenticateToken, async (req, res) => {
  try {
    const userId = (req as any).userId;
    const { cartItemId } = req.params;

    // Find the user's active cart
    const { data: cart, error: cartError } = await supabase
      .from("carts")
      .select("id")
      .eq("user_id", userId)
      .eq("status", "active")
      .maybeSingle();

    if (cartError) throw cartError;

    if (!cart) {
      return res.status(404).json({
        success: false,
        message: "Active cart not found."
      });
    }

    // Verify that the item belongs to this cart
    const { data: cartItem, error: itemError } = await supabase
      .from("cart_items")
      .select("id")
      .eq("id", cartItemId)
      .eq("cart_id", cart.id)
      .maybeSingle();

    if (itemError) throw itemError;

    if (!cartItem) {
      return res.status(404).json({
        success: false,
        message: "Cart item not found."
      });
    }

    // Delete the item
    const { error: deleteError } = await supabase
      .from("cart_items")
      .delete()
      .eq("id", cartItemId)
      .eq("cart_id", cart.id);

    if (deleteError) throw deleteError;

    return res.status(200).json({
      success: true,
      message: "Item removed from cart."
    });

  } catch (error) {
    console.error("Remove cart item error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to remove cart item."
    });
  }
});

export default router;