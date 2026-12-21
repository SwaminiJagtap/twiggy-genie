
import { Router } from "express";
import { supabase } from "../config/supabase.js";

const router = Router();

// Get menu for a particular restaurant
router.get("/:restaurantId/menu", async (req, res) => {
  try {
    const restaurantId = req.params.restaurantId;
    const diet = req.query.diet as string;

    const allowedDiets = ["veg", "nonveg", "jain", "eggetarian"];

        if (diet && !allowedDiets.includes(diet)) {
        return res.status(400).json({
            success: false,
            message: "Invalid diet. Allowed values: veg, nonveg, jain, eggetarian."
        });
        }

    // Check whether restaurant exists
    const { data: restaurant, error: restaurantError } =
      await supabase
        .from("restaurants")
        .select("id, name, is_open")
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

    // Fetch available dishes
    let dishesQuery = supabase
  .from("dishes")
  .select("*")
  .eq("restaurant_id", restaurantId)
  .eq("is_available", true);

if (diet) {
  dishesQuery = dishesQuery.eq("diet_type", diet);
}

const { data: dishes, error: dishesError } = await dishesQuery
  .order("category", { ascending: true });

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
    return res.status(500).json({
      success: false,
      message: "Something went wrong."
    });
  }
});

export default router;
