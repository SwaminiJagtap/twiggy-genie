
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { z } from "zod";
import jwt from "jsonwebtoken";
import { supabase } from "../config/supabase.js";

// Create MCP server for authenticated user
export function createMcpServer(userId: string) {
  const server = new McpServer({
    name: "twiggy-genie",
    version: "1.0.0"
  });

  // Get the authenticated user's active cart
  async function getActiveCart() {
    const { data: cart, error } = await supabase
      .from("carts")
      .select("id")
      .eq("user_id", userId)
      .eq("status", "active")
      .maybeSingle();

    if (error) throw error;
    return cart;
  }

  // Invalidate previous order previews after cart changes.
  // userId is already available from the parent function.
  async function invalidateCartConfirmations(
    cartId: string
  ): Promise<void> {
    const { data: confirmations, error: fetchError } = await supabase
      .from("order_confirmations")
      .select("id")
      .eq("user_id", userId)
      .eq("cart_id", cartId);

    if (fetchError) {
      throw new Error(
        `Failed to fetch order confirmations: ${fetchError.message}`
      );
    }

    if (!confirmations || confirmations.length === 0) {
      return;
    }

    const confirmationIds = confirmations.map((item) => item.id);

    // Clear foreign-key references before deleting confirmations.
    const { error: updateError } = await supabase
      .from("chat_sessions")
      .update({ pending_confirmation_id: null })
      .eq("user_id", userId)
      .in("pending_confirmation_id", confirmationIds);

    if (updateError) {
      throw new Error(
        `Failed to clear pending confirmations: ${updateError.message}`
      );
    }

    const { error: deleteError } = await supabase
      .from("order_confirmations")
      .delete()
      .in("id", confirmationIds);

    if (deleteError) {
      throw new Error(
        `Failed to delete old confirmations: ${deleteError.message}`
      );
    }
  }

  // TOOL 1: Search Restaurants
  server.registerTool(
    "search_restaurants",
    {
      title: "Search Restaurants",
      description:
        "Search restaurants by city, cuisine, open status, rating and price range.",
      inputSchema: {
        city: z.string().min(1),
        cuisine: z.string().optional(),
        isOpen: z.boolean().optional(),
        minRating: z.number().min(0).max(5).optional(),
        minPriceBand: z.number().int().min(1).max(3).optional(),
        maxPriceBand: z.number().int().min(1).max(3).optional()
      }
    },
    async ({ city, cuisine, isOpen, minRating, minPriceBand, maxPriceBand }) => {
      try {
        if (
          minPriceBand !== undefined &&
          maxPriceBand !== undefined &&
          minPriceBand > maxPriceBand
        ) {
          throw new Error(
            "Minimum price band cannot exceed maximum price band."
          );
        }

        let query = supabase
          .from("restaurants")
          .select("*")
          .ilike("city", city.trim());

        if (cuisine?.trim()) query = query.ilike("cuisine", cuisine.trim());
        if (isOpen !== undefined) query = query.eq("is_open", isOpen);
        if (minRating !== undefined) query = query.gte("rating", minRating);
        if (minPriceBand !== undefined) query = query.gte("price_band", minPriceBand);
        if (maxPriceBand !== undefined) query = query.lte("price_band", maxPriceBand);

        const { data, error } = await query.order("rating", {
          ascending: false
        });

        if (error) throw error;

        return {
          content: [{
            type: "text",
            text: JSON.stringify({
              success: true,
              count: data.length,
              restaurants: data
            }, null, 2)
          }]
        };
      } catch (error) {
        console.error("MCP restaurant search error:", error);
        return {
          isError: true,
          content: [{
            type: "text",
            text: error instanceof Error
              ? error.message
              : "Unable to search restaurants."
          }]
        };
      }
    }
  );


  // TOOL 2: Get Restaurant Menu

  // TOOL 2: Get Restaurant Menu
  server.registerTool(
    "get_menu",
    {
      title: "Get Restaurant Menu",
      description:
        "Get dishes from a restaurant. Pass the exact restaurant database ID returned by search_restaurants (for example R001), or its exact restaurant name. Never create or guess a restaurant ID. ALWAYS enforce the authenticated user's saved dietary preference.",
      inputSchema: {
        restaurantId: z.string().min(1),
        diet: z.enum(["veg", "nonveg", "jain", "eggetarian"]).optional(),
        maxPrice: z.number().positive().optional(),
        maxSpiceLevel: z.number().int().min(1).max(5).optional(),
        jainFriendly: z.boolean().optional()
      }
    },
    async ({ restaurantId, maxPrice, maxSpiceLevel, jainFriendly }) => {
      try {
        const input = restaurantId.trim();

        // Resolve the restaurant using its database ID or exact name.
        let restaurantQuery = supabase
          .from("restaurants")
          .select("id, name")
          .eq("id", input);

        let { data: restaurant, error: restaurantError } =
          await restaurantQuery.maybeSingle();

        if (restaurantError) throw restaurantError;

        if (!restaurant) {
          const { data: matches, error: nameError } = await supabase
            .from("restaurants")
            .select("id, name")
            .ilike("name", input);

          if (nameError) throw nameError;

          if (!matches || matches.length === 0) {
            throw new Error(
              `Restaurant "${input}" was not found. Search restaurants first and use the returned restaurant ID.`
            );
          }

          if (matches.length > 1) {
            throw new Error(
              `Multiple restaurants match "${input}". Please select a restaurant from the search results.`
            );
          }

          restaurant = matches[0];
        }

        // Always enforce the authenticated user's saved dietary preference.
        const { data: profile, error: profileError } = await supabase
          .from("user_profiles")
          .select("diet")
          .eq("id", userId)
          .single();

        if (profileError || !profile) {
          throw new Error("User profile not found.");
        }

        const userDiet = String(profile.diet || "veg").toLowerCase();

        let query = supabase
          .from("dishes")
          .select("*")
          .eq("restaurant_id", restaurant.id);

        if (userDiet === "veg") {
          query = query.eq("veg_type", "veg");
        } else if (userDiet === "nonveg") {
          query = query.eq("veg_type", "nonveg");
        } else if (userDiet === "jain") {
          query = query
            .eq("veg_type", "veg")
            .eq("jain_friendly", true);
        } else if (userDiet === "eggetarian") {
          query = query.in("veg_type", ["veg", "egg"]);
        } else {
          throw new Error("Invalid dietary preference in user profile.");
        }

        if (maxPrice !== undefined) {
          query = query.lte("price", maxPrice);
        }

        if (maxSpiceLevel !== undefined) {
          query = query.lte("spice_level", maxSpiceLevel);
        }

        if (jainFriendly !== undefined) {
          query = query.eq("jain_friendly", jainFriendly);
        }

        const { data, error } = await query.order("rating", {
          ascending: false
        });

        if (error) throw error;

        console.log("GET_MENU RESULTS:", {
          restaurantId: restaurant.id,
          restaurantName: restaurant.name,
          userDiet,
          count: data?.length,
          firstDish: data?.[0]?.name
        });

        return {
          content: [{
            type: "text",
            text: JSON.stringify({
              success: true,
              restaurantId: restaurant.id,
              restaurantName: restaurant.name,
              appliedDiet: userDiet,
              count: data.length,
              dishes: data
            }, null, 2)
          }]
        };
      } catch (error) {
        console.error("MCP menu search error:", error);

        return {
          isError: true,
          content: [{
            type: "text",
            text: error instanceof Error
              ? error.message
              : "Unable to fetch restaurant menu."
          }]
        };
      }
    }
  );


  // TOOL 3: Add Dish to Cart
  server.registerTool(
    "add_to_cart",
    {
      title: "Add to Cart",
      description:
        "Add a dish to the authenticated user's cart. Check diet, allergens, restaurant availability, single-restaurant cart rule and budget. Adding the same dish again increases its quantity.",
      inputSchema: {
        dishId: z.string().min(1),
        quantity: z.number().int().min(1).max(20)
      }
    },
    async ({ dishId, quantity }) => {
      try {
        const { data: profile, error: profileError } = await supabase
          .from("user_profiles")
          .select("id, diet, allergens, budget")
          .eq("id", userId)
          .single();

        if (profileError || !profile) {
          throw new Error("User profile not found.");
        }

        const { data: dish, error: dishError } = await supabase
          .from("dishes")
          .select("*")
          .eq("id", dishId)
          .single();

        if (dishError || !dish) {
          throw new Error("Dish not found.");
        }

        const { data: restaurant, error: restaurantError } = await supabase
          .from("restaurants")
          .select("id, name, is_open")
          .eq("id", dish.restaurant_id)
          .single();

        if (restaurantError || !restaurant) {
          throw new Error("Restaurant not found.");
        }

        if (!restaurant.is_open) {
          throw new Error("This restaurant is currently closed.");
        }

        const dietAllowed =
          profile.diet === "nonveg"
            ? dish.veg_type === "nonveg"
            : profile.diet === "jain"
              ? dish.veg_type === "veg" && dish.jain_friendly === true
              : profile.diet === "eggetarian"
                ? dish.veg_type === "veg" || dish.veg_type === "egg"
                : dish.veg_type === "veg";

        if (!dietAllowed) {
          throw new Error("This dish does not match your dietary preference.");
        }

        const userAllergens = (profile.allergens || []).map(
          (item: string) => item.toLowerCase()
        );

        const dishAllergens = (dish.allergens || []).map(
          (item: string) => item.toLowerCase()
        );

        const matchedAllergens = userAllergens.filter(
          (item: string) => dishAllergens.includes(item)
        );

        if (matchedAllergens.length > 0) {
          throw new Error(
            `This dish contains your allergen(s): ${matchedAllergens.join(", ")}.`
          );
        }

        let cart = await getActiveCart();

        if (!cart) {
          const { data: newCart, error: createCartError } = await supabase
            .from("carts")
            .insert({
              user_id: userId,
              status: "active"
            })
            .select("id")
            .single();

          if (createCartError) throw createCartError;
          cart = newCart;
        }

        const { data: existingItems, error: itemsError } = await supabase
          .from("cart_items")
          .select("dish_id, quantity")
          .eq("cart_id", cart.id);

        if (itemsError) throw itemsError;

        const existingDishIds = (existingItems || [])
          .filter((item) => item.dish_id !== dishId)
          .map((item) => item.dish_id);

        if (existingDishIds.length > 0) {
          const { data: existingDishes, error: existingDishesError } =
            await supabase
              .from("dishes")
              .select("id, restaurant_id")
              .in("id", existingDishIds);

          if (existingDishesError) throw existingDishesError;

          const hasDifferentRestaurant = (existingDishes || []).some(
            (item) => item.restaurant_id !== dish.restaurant_id
          );

          if (hasDifferentRestaurant) {
            throw new Error(
              "Your cart already contains items from another restaurant. Please clear your cart before ordering from this restaurant."
            );
          }
        }

        const existingQuantity =
          (existingItems || []).find(
            (item) => item.dish_id === dishId
          )?.quantity || 0;

        let otherItemsAmount = 0;

        if (existingDishIds.length > 0) {
          const { data: otherDishes, error: otherDishesError } = await supabase
            .from("dishes")
            .select("id, price")
            .in("id", existingDishIds);

          if (otherDishesError) throw otherDishesError;

          const quantityMap = new Map(
            (existingItems || []).map((item) => [
              item.dish_id,
              Number(item.quantity)
            ])
          );

          otherItemsAmount = (otherDishes || []).reduce(
            (sum, item) =>
              sum + Number(item.price) * (quantityMap.get(item.id) || 0),
            0
          );
        }

        const newQuantity = Number(existingQuantity) + quantity;
        const newCartTotal =
          newQuantity * Number(dish.price) + otherItemsAmount;

        if (
          profile.budget !== null &&
          newCartTotal > Number(profile.budget)
        ) {
          throw new Error(
            `Adding this dish would exceed your budget of ₹${Number(profile.budget)}.`
          );
        }

        const { data: cartItem, error: addError } = await supabase
          .from("cart_items")
          .upsert({
            cart_id: cart.id,
            dish_id: dishId,
            quantity: newQuantity,
            unit_price: dish.price
          }, {
            onConflict: "cart_id,dish_id"
          })
          .select()
          .single();

        if (addError) throw addError;

        await invalidateCartConfirmations(cart.id);

        return {
          content: [{
            type: "text",
            text: JSON.stringify({
              success: true,
              message: "Dish added to cart successfully.",
              restaurant: restaurant.name,
              dish: dish.name,
              quantity: cartItem.quantity,
              unitPrice: dish.price,
              cartTotal: newCartTotal
            }, null, 2)
          }]
        };
      } catch (error) {
        console.error("MCP add to cart error:", error);
        return {
          isError: true,
          content: [{
            type: "text",
            text: error instanceof Error
              ? error.message
              : "Unable to add dish to cart."
          }]
        };
      }
    }
  );

  // TOOL 4: View Cart
  server.registerTool(
    "view_cart",
    {
      title: "View Cart",
      description:
        "View the authenticated user's active cart with dish details, quantities and total amount.",
      inputSchema: {}
    },
    async () => {
      try {
        const cart = await getActiveCart();

        if (!cart) {
          return {
            content: [{
              type: "text",
              text: JSON.stringify({
                success: true,
                message: "Your cart is empty.",
                items: [],
                itemCount: 0,
                totalAmount: 0
              }, null, 2)
            }]
          };
        }

        const { data: cartItems, error: itemsError } = await supabase
          .from("cart_items")
          .select("dish_id, quantity, unit_price")
          .eq("cart_id", cart.id);

        if (itemsError) throw itemsError;

        if (!cartItems || cartItems.length === 0) {
          return {
            content: [{
              type: "text",
              text: JSON.stringify({
                success: true,
                message: "Your cart is empty.",
                cartId: cart.id,
                items: [],
                itemCount: 0,
                totalAmount: 0
              }, null, 2)
            }]
          };
        }

        const dishIds = cartItems.map((item) => item.dish_id);

        const { data: dishes, error: dishesError } = await supabase
          .from("dishes")
          .select("id, name, veg_type, restaurant_id")
          .in("id", dishIds);

        if (dishesError) throw dishesError;

        const items = cartItems.map((item) => {
          const dish = (dishes || []).find(
            (d) => d.id === item.dish_id
          );

          return {
            dishId: item.dish_id,
            dishName: dish?.name || "Unknown dish",
            vegType: dish?.veg_type || "unknown",
            restaurantId: dish?.restaurant_id || null,
            quantity: item.quantity,
            unitPrice: Number(item.unit_price),
            subtotal: Number(item.unit_price) * Number(item.quantity)
          };
        });

        const totalAmount = items.reduce(
          (total, item) => total + item.subtotal,
          0
        );

        const itemCount = items.reduce(
          (total, item) => total + Number(item.quantity),
          0
        );

        return {
          content: [{
            type: "text",
            text: JSON.stringify({
              success: true,
              message: "Cart retrieved successfully.",
              cartId: cart.id,
              items,
              itemCount,
              totalAmount
            }, null, 2)
          }]
        };
      } catch (error) {
        console.error("MCP view cart error:", error);
        return {
          isError: true,
          content: [{
            type: "text",
            text: error instanceof Error
              ? error.message
              : "Unable to retrieve cart."
          }]
        };
      }
    }
  );

  // TOOL 5: Update Exact Cart Quantity
  server.registerTool(
    "update_cart_quantity",
    {
      title: "Update Cart Quantity",
      description:
        "Set the exact quantity of a dish in the cart. Use the current quantity minus one when the user asks to remove one item. Set quantity to zero to remove the dish completely.",
      inputSchema: {
        dishId: z.string().min(1),
        quantity: z.number().int().min(0).max(20)
      }
    },
    async ({ dishId, quantity }) => {
      try {
        const cart = await getActiveCart();
        if (!cart) throw new Error("Your cart is empty.");

        const { data: cartItem, error: itemError } = await supabase
          .from("cart_items")
          .select("id, dish_id, quantity, unit_price")
          .eq("cart_id", cart.id)
          .eq("dish_id", dishId)
          .maybeSingle();

        if (itemError) throw itemError;
        if (!cartItem) throw new Error("This dish is not in your cart.");

        if (quantity === 0) {
          const { error: deleteError } = await supabase
            .from("cart_items")
            .delete()
            .eq("id", cartItem.id)
            .eq("cart_id", cart.id);

          if (deleteError) throw deleteError;
        } else {
          const { data: profile, error: profileError } = await supabase
            .from("user_profiles")
            .select("budget")
            .eq("id", userId)
            .single();

          if (profileError || !profile) {
            throw new Error("User profile not found.");
          }

          const { data: otherItems, error: otherItemsError } = await supabase
            .from("cart_items")
            .select("dish_id, quantity, unit_price")
            .eq("cart_id", cart.id)
            .neq("dish_id", dishId);

          if (otherItemsError) throw otherItemsError;

          const otherTotal = (otherItems || []).reduce(
            (sum, item) =>
              sum + Number(item.unit_price) * Number(item.quantity),
            0
          );

          const newTotal =
            otherTotal + Number(cartItem.unit_price) * quantity;

          if (
            profile.budget !== null &&
            newTotal > Number(profile.budget)
          ) {
            throw new Error("This quantity would exceed your budget.");
          }

          const { error: updateError } = await supabase
            .from("cart_items")
            .update({ quantity })
            .eq("id", cartItem.id)
            .eq("cart_id", cart.id);

          if (updateError) throw updateError;
        }

        await invalidateCartConfirmations(cart.id);

        return {
          content: [{
            type: "text",
            text: JSON.stringify({
              success: true,
              message: quantity === 0
                ? "Dish removed from cart."
                : "Cart quantity updated successfully.",
              dishId,
              quantity
            }, null, 2)
          }]
        };
      } catch (error) {
        console.error("MCP update cart quantity error:", error);
        return {
          isError: true,
          content: [{
            type: "text",
            text: error instanceof Error
              ? error.message
              : "Unable to update cart quantity."
          }]
        };
      }
    }
  );

  // TOOL 6: Remove Entire Dish Entry from Cart
  server.registerTool(
    "remove_from_cart",
    {
      title: "Remove from Cart",
      description:
        "Remove a dish and all its units from the authenticated user's cart. To remove only one unit, use update_cart_quantity with the current quantity minus one.",
      inputSchema: {
        dishId: z.string().min(1)
      }
    },
    async ({ dishId }) => {
      try {
        const cart = await getActiveCart();
        if (!cart) throw new Error("Your cart is empty.");

        const { data: cartItem, error: itemError } = await supabase
          .from("cart_items")
          .select("id")
          .eq("cart_id", cart.id)
          .eq("dish_id", dishId)
          .maybeSingle();

        if (itemError) throw itemError;
        if (!cartItem) throw new Error("This dish is not in your cart.");

        const { error: deleteError } = await supabase
          .from("cart_items")
          .delete()
          .eq("id", cartItem.id)
          .eq("cart_id", cart.id);

        if (deleteError) throw deleteError;

        await invalidateCartConfirmations(cart.id);

        return {
          content: [{
            type: "text",
            text: JSON.stringify({
              success: true,
              message: "Dish removed from cart successfully.",
              dishId
            }, null, 2)
          }]
        };
      } catch (error) {
        console.error("MCP remove from cart error:", error);
        return {
          isError: true,
          content: [{
            type: "text",
            text: error instanceof Error
              ? error.message
              : "Unable to remove dish from cart."
          }]
        };
      }
    }
  );

  // TOOL 7: Clear Entire Cart
  server.registerTool(
    "clear_cart",
    {
      title: "Clear Cart",
      description:
        "Remove every dish from the authenticated user's active cart. Use only when the user explicitly asks to empty or clear the cart.",
      inputSchema: {}
    },
    async () => {
      try {
        const cart = await getActiveCart();

        if (!cart) {
          return {
            content: [{
              type: "text",
              text: JSON.stringify({
                success: true,
                message: "Your cart is already empty."
              }, null, 2)
            }]
          };
        }

        const { error: deleteError } = await supabase
          .from("cart_items")
          .delete()
          .eq("cart_id", cart.id);

        if (deleteError) throw deleteError;

        await invalidateCartConfirmations(cart.id);

        return {
          content: [{
            type: "text",
            text: JSON.stringify({
              success: true,
              message: "Your cart has been cleared successfully.",
              cartId: cart.id,
              items: [],
              totalAmount: 0
            }, null, 2)
          }]
        };
      } catch (error) {
        console.error("MCP clear cart error:", error);
        return {
          isError: true,
          content: [{
            type: "text",
            text: error instanceof Error
              ? error.message
              : "Unable to clear cart."
          }]
        };
      }
    }
  );

  // TOOL 8: Preview Order
  server.registerTool(
    "preview_order",
    {
      title: "Preview Order",
      description:
        "Validate the authenticated user's active cart and create a 10-minute confirmation ID. This tool does not place the order.",
      inputSchema: {}
    },
    async () => {
      try {
        const { data: profile, error: profileError } = await supabase
          .from("user_profiles")
          .select("id, diet, allergens, budget")
          .eq("id", userId)
          .single();

        if (profileError || !profile) {
          throw new Error("User profile not found.");
        }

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

        if (!savedAddress) {
          throw new Error(
            "No default delivery address found. Please set a default address in your profile."
          );
        }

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

        const cart = await getActiveCart();

        if (!cart) throw new Error("Your cart is empty.");

        const { data: cartItems, error: itemsError } = await supabase
          .from("cart_items")
          .select("id, dish_id, quantity, unit_price")
          .eq("cart_id", cart.id);

        if (itemsError) throw itemsError;

        if (!cartItems || cartItems.length === 0) {
          throw new Error("Your cart is empty.");
        }

        const dishIds = cartItems.map((item) => item.dish_id);

        const { data: dishes, error: dishesError } = await supabase
          .from("dishes")
          .select("id, name, restaurant_id, veg_type, jain_friendly, allergens, price, prep_minutes")
          .in("id", dishIds);

        if (dishesError) throw dishesError;

        if (!dishes || dishes.length !== cartItems.length) {
          throw new Error(
            "One or more dishes in your cart are no longer available."
          );
        }

        const restaurantIds = [
          ...new Set(dishes.map((dish) => dish.restaurant_id))
        ];

        if (restaurantIds.length !== 1) {
          throw new Error(
            "Your cart contains dishes from multiple restaurants. Please clear your cart and add items from only one restaurant."
          );
        }

        const { data: restaurants, error: restaurantsError } = await supabase
          .from("restaurants")
          .select("id, name, is_open")
          .in("id", restaurantIds);

        if (restaurantsError) throw restaurantsError;

        const restaurantMap = new Map(
          (restaurants || []).map((restaurant) => [
            restaurant.id,
            restaurant
          ])
        );

        const userAllergens = (profile.allergens || []).map(
          (item: string) => item.toLowerCase()
        );

        const previewItems = cartItems.map((cartItem) => {
          const dish = dishes.find(
            (item) => item.id === cartItem.dish_id
          );

          if (!dish) {
            throw new Error(`Dish ${cartItem.dish_id} was not found.`);
          }

          const restaurant = restaurantMap.get(dish.restaurant_id);

          if (!restaurant) {
            throw new Error(`Restaurant for ${dish.name} was not found.`);
          }

          if (!restaurant.is_open) {
            throw new Error(
              `${restaurant.name} is currently closed and cannot accept orders.`
            );
          }

          const dietAllowed =
            profile.diet === "nonveg"
              ? dish.veg_type === "nonveg"
              : profile.diet === "jain"
                ? dish.veg_type === "veg" && dish.jain_friendly === true
                : profile.diet === "eggetarian"
                  ? dish.veg_type === "veg" || dish.veg_type === "egg"
                  : dish.veg_type === "veg";

          if (!dietAllowed) {
            throw new Error(
              `${dish.name} does not match your dietary preference.`
            );
          }

          const dishAllergens = (dish.allergens || []).map(
            (item: string) => item.toLowerCase()
          );

          const matchedAllergens = userAllergens.filter(
            (item: string) => dishAllergens.includes(item)
          );

          if (matchedAllergens.length > 0) {
            throw new Error(
              `${dish.name} contains your allergen(s): ${matchedAllergens.join(", ")}.`
            );
          }

          if (Number(dish.price) !== Number(cartItem.unit_price)) {
            throw new Error(
              `${dish.name} price has changed. Please review your cart again.`
            );
          }

          const unitPrice = Number(cartItem.unit_price);
          const quantity = Number(cartItem.quantity);

          return {
            dishId: dish.id,
            dishName: dish.name,
            restaurantId: dish.restaurant_id,
            restaurantName: restaurant.name,
            quantity,
            unitPrice,
            subtotal: unitPrice * quantity,
            prepMinutes: Number(dish.prep_minutes || 0)
          };
        });

        const subtotal = previewItems.reduce(
          (total, item) => total + item.subtotal,
          0
        );

        const deliveryFee = previewItems.length > 0 ? 30 : 0;
        const totalAmount = subtotal + deliveryFee;

        if (
          profile.budget !== null &&
          totalAmount > Number(profile.budget)
        ) {
          throw new Error(
            `Your order total of ₹${totalAmount} (including ₹${deliveryFee} delivery fee) exceeds your budget of ₹${Number(profile.budget)}.`
          );
        }

        const cartSnapshot = cartItems
          .map((item) => ({
            cartItemId: item.id,
            dishId: item.dish_id,
            quantity: Number(item.quantity),
            unitPrice: Number(item.unit_price)
          }))
          .sort((a, b) =>
            a.cartItemId.localeCompare(b.cartItemId)
          );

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
              cart_snapshot: cartSnapshot,
              expires_at: expiresAt
            })
            .select("id, expires_at")
            .single();

        if (confirmationError) throw confirmationError;

        return {
          content: [{
            type: "text",
            text: JSON.stringify({
              success: true,
              message:
                "Order preview created. Please review the details. No order has been placed.",
              confirmationId: confirmation.id,
              expiresAt: confirmation.expires_at,
              deliveryAddress,
              items: previewItems,
              itemCount: previewItems.reduce(
                (total, item) => total + item.quantity,
                0
              ),
              subtotal,
              deliveryFee,
              totalAmount,
              budget:
                profile.budget === null
                  ? null
                  : Number(profile.budget),
              estimatedDeliveryMinutes: 30,
              requiresExplicitConfirmation: true
            }, null, 2)
          }]
        };
      } catch (error) {
        console.error("MCP preview order error:", error);
        return {
          isError: true,
          content: [{
            type: "text",
            text: error instanceof Error
              ? error.message
              : "Unable to preview your order."
          }]
        };
      }
    }
  );

  // TOOL 9: Place Order
  server.registerTool(
    "place_order",
    {
      title: "Place Order",
      description:
        "Place the authenticated user's order using a valid, unexpired confirmation ID from preview_order. Call only after the user explicitly confirms.",
      inputSchema: {
        confirmationId: z.string().uuid()
      }
    },
    async ({ confirmationId }) => {
      try {
        const { data, error } = await supabase.rpc(
          "place_order_transaction",
          {
            p_confirmation_id: confirmationId,
            p_user_id: userId
          }
        );

        if (error) throw error;

        const result = Array.isArray(data) ? data[0] : data;

        if (!result) {
          throw new Error("Order placement returned no result.");
        }

        if (result.success === false) {
          throw new Error(
            result.message || "Order could not be placed."
          );
        }

        return {
          content: [{
            type: "text",
            text: JSON.stringify({
              success: true,
              message: "Your order has been placed successfully.",
              order: result.order || result
            }, null, 2)
          }]
        };
      } catch (error) {
        console.error("MCP place order error:", error);
        return {
          isError: true,
          content: [{
            type: "text",
            text: error instanceof Error
              ? error.message
              : "Unable to place your order."
          }]
        };
      }
    }
  );

  // TOOL 10: Track Order
  server.registerTool(
    "track_order",
    {
      title: "Track Order",
      description:
        "Get the current status and status history for one of the authenticated user's orders.",
      inputSchema: {
        orderId: z.string().uuid()
      }
    },
    async ({ orderId }) => {
      try {
        const { data: order, error: orderError } = await supabase
          .from("orders")
          .select("id, status, total_amount, delivery_address, estimated_delivery_minutes, created_at, updated_at")
          .eq("id", orderId)
          .eq("user_id", userId)
          .maybeSingle();

        if (orderError) throw orderError;
        if (!order) throw new Error("Order not found.");

        const [itemsResult, historyResult] = await Promise.all([
          supabase
            .from("order_items")
            .select("dish_id, dish_name, quantity, unit_price, subtotal")
            .eq("order_id", orderId),
          supabase
            .from("order_status_history")
            .select("status, changed_at")
            .eq("order_id", orderId)
            .order("changed_at", { ascending: true })
        ]);

        if (itemsResult.error) throw itemsResult.error;
        if (historyResult.error) throw historyResult.error;

        return {
          content: [{
            type: "text",
            text: JSON.stringify({
              success: true,
              order,
              items: itemsResult.data || [],
              statusHistory: historyResult.data || []
            }, null, 2)
          }]
        };
      } catch (error) {
        console.error("MCP track order error:", error);
        return {
          isError: true,
          content: [{
            type: "text",
            text: error instanceof Error
              ? error.message
              : "Unable to retrieve order."
          }]
        };
      }
    }
  );

  // TOOL 11: Cancel Order
  server.registerTool(
    "cancel_order",
    {
      title: "Cancel Order",
      description:
        "Cancel the authenticated user's order only while its status is PLACED or ACCEPTED. Orders being prepared or already delivered cannot be cancelled.",
      inputSchema: {
        orderId: z.string().uuid()
      }
    },
    async ({ orderId }) => {
      try {
        const { data: order, error: orderError } = await supabase
          .from("orders")
          .select("id, status")
          .eq("id", orderId)
          .eq("user_id", userId)
          .maybeSingle();

        if (orderError) throw orderError;
        if (!order) throw new Error("Order not found.");

        if (!["PLACED", "ACCEPTED"].includes(order.status)) {
          throw new Error(
            `This order cannot be cancelled because its current status is ${order.status}.`
          );
        }

        const { data: cancelledOrder, error: updateError } =
          await supabase
            .from("orders")
            .update({
              status: "CANCELLED",
              updated_at: new Date().toISOString()
            })
            .eq("id", orderId)
            .eq("user_id", userId)
            .eq("status", order.status)
            .select("id, status, updated_at")
            .maybeSingle();

        if (updateError) throw updateError;

        if (!cancelledOrder) {
          throw new Error(
            "Order status changed. Please check the order and try again."
          );
        }

        const { error: historyError } = await supabase
          .from("order_status_history")
          .insert({
            order_id: orderId,
            status: "CANCELLED"
          });

        if (historyError) {
          console.error(
            "MCP cancel order history error:",
            historyError
          );
          throw new Error(
            "Order was cancelled, but its status history could not be recorded. Please contact support."
          );
        }

        return {
          content: [{
            type: "text",
            text: JSON.stringify({
              success: true,
              message: "Your order has been cancelled.",
              order: cancelledOrder
            }, null, 2)
          }]
        };
      } catch (error) {
        console.error("MCP cancel order error:", error);
        return {
          isError: true,
          content: [{
            type: "text",
            text: error instanceof Error
              ? error.message
              : "Unable to cancel order."
          }]
        };
      }
    }
  );

  return server;
}

// Verify user JWT
export function verifyMcpToken(token: string): string {
  const decoded = jwt.verify(
    token,
    process.env.JWT_SECRET!
  ) as { userId: string };

  return decoded.userId;
}

// Create stateless HTTP transport
export function createMcpTransport() {
  return new StreamableHTTPServerTransport({
    sessionIdGenerator: undefined
  });
}
