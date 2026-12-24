
import { Router } from "express";
import { supabase } from "../config/supabase.js";
import { authenticateToken } from "../middleware/authMiddleware.js";

const router = Router();

// Check whether a dish matches the user's diet.
function isDietCompatible(
  userDiet: string,
  dishType: string,
  jainFriendly: boolean
) {
  switch (userDiet) {
    case "veg":
      return dishType === "veg";

    case "jain":
      return dishType === "veg" && jainFriendly;

    case "eggetarian":
      return ["veg", "egg"].includes(dishType);

    case "nonveg":
      return ["veg", "egg", "nonveg"].includes(dishType);

    default:
      return false;
  }
}

// Calculate the current cart total.
async function getCartTotal(cartId: string): Promise<number> {
  const { data, error } = await supabase
    .from("cart_items")
    .select("quantity, unit_price")
    .eq("cart_id", cartId);

  if (error) throw error;

  return (data ?? []).reduce(
    (total, item) =>
      total + Number(item.quantity) * Number(item.unit_price),
    0
  );
}

// Get or create the user's active cart.
async function getOrCreateCart(userId: string) {
  const { data: existingCart, error } = await supabase
    .from("carts")
    .select("id")
    .eq("user_id", userId)
    .eq("status", "active")
    .maybeSingle();

  if (error) throw error;

  if (existingCart) {
    return existingCart;
  }

  const { data: newCart, error: createError } = await supabase
    .from("carts")
    .insert({ user_id: userId })
    .select("id")
    .single();

  if (createError) throw createError;

  return newCart;
}

// POST: Add dish to cart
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

    // Get user profile.
    const { data: user, error: userError } = await supabase
      .from("user_profiles")
      .select("id, diet, allergens, budget")
      .eq("id", userId)
      .maybeSingle();

    if (userError) throw userError;

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found."
      });
    }

    // Get dish.
    const { data: dish, error: dishError } = await supabase
      .from("dishes")
      .select("*")
      .eq("id", dishId.trim())
      .maybeSingle();

    if (dishError) throw dishError;

    if (!dish) {
      return res.status(404).json({
        success: false,
        message: "Dish not found."
      });
    }

    // Check restaurant availability.
    const { data: restaurant, error: restaurantError } =
      await supabase
        .from("restaurants")
        .select("id, name, is_open")
        .eq("id", dish.restaurant_id)
        .maybeSingle();

    if (restaurantError) throw restaurantError;

    if (!restaurant || !restaurant.is_open) {
      return res.status(400).json({
        success: false,
        message: "This restaurant is currently closed."
      });
    }

    // Check dietary restrictions.
    if (
      !isDietCompatible(
        user.diet,
        dish.veg_type,
        dish.jain_friendly
      )
    ) {
      return res.status(400).json({
        success: false,
        message: "This dish does not match your dietary preference."
      });
    }

    // Check allergens.
    const userAllergens: string[] = user.allergens ?? [];
    const dishAllergens: string[] = dish.allergens ?? [];

    const normalizedDishAllergens = dishAllergens.map(
      (allergen: string) => allergen.trim().toLowerCase()
    );

    const conflicts = userAllergens.filter(
      (allergen: string) =>
        normalizedDishAllergens.includes(
          allergen.trim().toLowerCase()
        )
    );

    if (conflicts.length > 0) {
      return res.status(400).json({
        success: false,
        message: "This dish contains an allergen in your profile.",
        allergens: conflicts
      });
    }

    // Get or create cart.
    const cart = await getOrCreateCart(userId);

    // IMPORTANT: Prevent mixing restaurants in one cart.
    const { data: currentItems, error: currentItemsError } =
      await supabase
        .from("cart_items")
        .select(`
          dish_id,
          dishes (
            restaurant_id
          )
        `)
        .eq("cart_id", cart.id);

    if (currentItemsError) throw currentItemsError;

    const hasDifferentRestaurant = (currentItems ?? []).some(
      (item: any) => {
        const cartDish = Array.isArray(item.dishes)
          ? item.dishes[0]
          : item.dishes;

        return (
          cartDish?.restaurant_id &&
          cartDish.restaurant_id !== dish.restaurant_id
        );
      }
    );

    if (hasDifferentRestaurant) {
      return res.status(400).json({
        success: false,
        message:
          "Your cart already contains items from another restaurant. Please clear your cart before adding dishes from this restaurant."
      });
    }

    // Check whether this dish already exists in the cart.
    const { data: existingItem, error: existingItemError } =
      await supabase
        .from("cart_items")
        .select("id, quantity")
        .eq("cart_id", cart.id)
        .eq("dish_id", dish.id)
        .maybeSingle();

    if (existingItemError) throw existingItemError;

    const newQuantity =
      (existingItem?.quantity ?? 0) + quantity;

    // Calculate updated cart total.
    const currentTotal = await getCartTotal(cart.id);

    const previousItemTotal = existingItem
      ? Number(existingItem.quantity) * Number(dish.price)
      : 0;

    const newTotal =
      currentTotal -
      previousItemTotal +
      newQuantity * Number(dish.price);

    // Check budget.
    if (
      user.budget !== null &&
      user.budget !== undefined &&
      newTotal > Number(user.budget)
    ) {
      return res.status(400).json({
        success: false,
        message: "Adding this dish would exceed your budget.",
        budget: Number(user.budget),
        currentTotal,
        requestedTotal: newTotal
      });
    }

    // Insert new item or update existing item.
    let cartItem;
    let itemError;

    if (existingItem) {
      const result = await supabase
        .from("cart_items")
        .update({
          quantity: newQuantity,
          unit_price: dish.price
        })
        .eq("id", existingItem.id)
        .select()
        .single();

      cartItem = result.data;
      itemError = result.error;
    } else {
      const result = await supabase
        .from("cart_items")
        .insert({
          cart_id: cart.id,
          dish_id: dish.id,
          quantity,
          unit_price: dish.price
        })
        .select()
        .single();

      cartItem = result.data;
      itemError = result.error;
    }

    if (itemError) throw itemError;

    return res.status(201).json({
      success: true,
      message: "Dish added to cart.",
      cartId: cart.id,
      cartItem,
      totalAmount: newTotal
    });

  } catch (error) {
    console.error("Add to cart error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to add dish to cart."
    });
  }
});

// GET: View active cart.
router.get("/", authenticateToken, async (req, res) => {
  try {
    const userId = (req as any).userId;

    const { data: cart, error: cartError } = await supabase
      .from("carts")
      .select("id, status, created_at")
      .eq("user_id", userId)
      .eq("status", "active")
      .maybeSingle();

    if (cartError) throw cartError;

    if (!cart) {
      return res.status(200).json({
        success: true,
        message: "Your cart is empty.",
        items: [],
        itemCount: 0,
        totalAmount: 0
      });
    }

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
          veg_type,
          jain_friendly,
          spice_level,
          allergens,
          price,
          prep_minutes,
          rating,
          restaurant_id
        )
      `)
      .eq("cart_id", cart.id);

    if (itemsError) throw itemsError;

    const totalAmount = (items ?? []).reduce(
      (total, item) =>
        total +
        Number(item.quantity) * Number(item.unit_price),
      0
    );

    return res.status(200).json({
      success: true,
      cartId: cart.id,
      itemCount: items?.length ?? 0,
      items: items ?? [],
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

// PATCH: Update cart item quantity.
router.patch("/update", authenticateToken, async (req, res) => {
  try {
    const userId = (req as any).userId;
    const { cartItemId, quantity } = req.body;

    if (
      typeof cartItemId !== "string" ||
      !cartItemId.trim() ||
      !Number.isInteger(quantity) ||
      quantity < 1
    ) {
      return res.status(400).json({
        success: false,
        message: "Valid cartItemId and positive quantity are required."
      });
    }

    // Get user profile.
    const { data: user, error: userError } = await supabase
      .from("user_profiles")
      .select("budget")
      .eq("id", userId)
      .maybeSingle();

    if (userError) throw userError;

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found."
      });
    }

    // Find active cart.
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

    // Verify cart item ownership.
    const { data: cartItem, error: itemError } = await supabase
      .from("cart_items")
      .select("id, cart_id, quantity, unit_price")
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

    // Calculate updated cart total.
    const currentTotal = await getCartTotal(cart.id);

    const newTotal =
      currentTotal -
      Number(cartItem.quantity) * Number(cartItem.unit_price) +
      quantity * Number(cartItem.unit_price);

    // Check budget.
    if (
      user.budget !== null &&
      user.budget !== undefined &&
      newTotal > Number(user.budget)
    ) {
      return res.status(400).json({
        success: false,
        message: "Updated quantity would exceed your budget.",
        budget: Number(user.budget),
        requestedTotal: newTotal
      });
    }

    const { data: updatedItem, error: updateError } =
      await supabase
        .from("cart_items")
        .update({ quantity })
        .eq("id", cartItemId)
        .eq("cart_id", cart.id)
        .select()
        .single();

    if (updateError) throw updateError;

    return res.status(200).json({
      success: true,
      message: "Cart quantity updated.",
      cartItem: updatedItem,
      itemTotal: quantity * Number(cartItem.unit_price),
      totalAmount: newTotal
    });

  } catch (error) {
    console.error("Update cart error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update cart."
    });
  }
});

// DELETE: Remove item from cart.
router.delete(
  "/remove/:cartItemId",
  authenticateToken,
  async (req, res) => {
    try {
      const userId = (req as any).userId;
      const { cartItemId } = req.params;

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

      const { error: deleteError } = await supabase
        .from("cart_items")
        .delete()
        .eq("id", cartItemId)
        .eq("cart_id", cart.id);

      if (deleteError) throw deleteError;

      const totalAmount = await getCartTotal(cart.id);

      return res.status(200).json({
        success: true,
        message: "Item removed from cart.",
        totalAmount
      });

    } catch (error) {
      console.error("Remove cart item error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to remove cart item."
      });
    }
  }
);

export default router;
