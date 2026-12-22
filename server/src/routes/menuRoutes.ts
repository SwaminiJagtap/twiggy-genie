
import { Router } from "express";
import { supabase } from "../config/supabase.js";

const router = Router();

const allowedDiets = [
  "veg",
  "nonveg",
  "jain",
  "eggetarian"
];

// GET: Fetch menu for a restaurant
router.get("/:restaurantId/menu", async (req, res) => {
  try {
    const restaurantId = req.params.restaurantId;
    const diet = req.query.diet as string | undefined;
    const maxPrice = req.query.maxPrice as string | undefined;
    const maxSpiceLevel = req.query.maxSpiceLevel as string | undefined;
    const jainFriendly = req.query.jainFriendly as string | undefined;

    // Validate restaurant ID
    if (!restaurantId || !restaurantId.trim()) {
      return res.status(400).json({
        success: false,
        message: "Restaurant ID is required."
      });
    }

    // Validate diet
    if (diet && !allowedDiets.includes(diet)) {
      return res.status(400).json({
        success: false,
        message: "Invalid diet. Allowed values: veg, nonveg, jain, eggetarian."
      });
    }

    // Validate Jain-friendly filter
    if (
      jainFriendly !== undefined &&
      !["true", "false"].includes(jainFriendly)
    ) {
      return res.status(400).json({
        success: false,
        message: "jainFriendly must be true or false."
      });
    }

    // Check restaurant
    const { data: restaurant, error: restaurantError } =
      await supabase
        .from("restaurants")
        .select("id, name, city, cuisine, is_open")
        .eq("id", restaurantId)
        .maybeSingle();

    if (restaurantError) {
      return res.status(500).json({
        success: false,
        message: restaurantError.message
      });
    }

    if (!restaurant) {
      return res.status(404).json({
        success: false,
        message: "Restaurant not found."
      });
    }

    // Fetch dishes
    let dishesQuery = supabase
      .from("dishes")
      .select("*")
      .eq("restaurant_id", restaurantId);

    // Diet filtering
    if (diet === "veg") {
      dishesQuery = dishesQuery.eq("veg_type", "veg");
    } else if (diet === "nonveg") {
      dishesQuery = dishesQuery.eq("veg_type", "nonveg");
    } else if (diet === "jain") {
      dishesQuery = dishesQuery
        .eq("veg_type", "veg")
        .eq("jain_friendly", true);
    } else if (diet === "eggetarian") {
      dishesQuery = dishesQuery.in("veg_type", ["veg", "egg"]);
    }

    // Maximum price filter
    if (maxPrice !== undefined) {
      const price = Number(maxPrice);

      if (!Number.isFinite(price) || price < 0) {
        return res.status(400).json({
          success: false,
          message: "maxPrice must be a valid non-negative number."
        });
      }

      dishesQuery = dishesQuery.lte("price", price);
    }

    // Maximum spice level filter
    if (maxSpiceLevel !== undefined) {
      const spice = Number(maxSpiceLevel);

      if (
        !Number.isInteger(spice) ||
        spice < 0 ||
        spice > 5
      ) {
        return res.status(400).json({
          success: false,
          message: "maxSpiceLevel must be between 0 and 5."
        });
      }

      dishesQuery = dishesQuery.lte("spice_level", spice);
    }

    // Jain-friendly filter
    if (jainFriendly !== undefined) {
      dishesQuery = dishesQuery.eq(
        "jain_friendly",
        jainFriendly === "true"
      );
    }

    const { data: dishes, error: dishesError } =
      await dishesQuery.order("name", {
        ascending: true
      });

    if (dishesError) {
      return res.status(500).json({
        success: false,
        message: dishesError.message
      });
    }

    return res.status(200).json({
      success: true,
      restaurant,
      count: dishes.length,
      dishes
    });

  } catch (error) {
    console.error("Get menu error:", error);

    return res.status(500).json({
      success: false,
      message: "Something went wrong."
    });
  }
});

export default router;
