
import { Router } from "express";
import { supabase } from "../config/supabase.js";

const router = Router();

// Get first 10 restaurants
router.get("/", async (req, res) => {
  try {
    const { data, error } = await supabase
      .from("restaurants")
      .select("*")
      .limit(10);

    if (error) {
      return res.status(500).json({
        success: false,
        message: error.message
      });
    }

    return res.status(200).json({
      success: true,
      count: data.length,
      restaurants: data
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Something went wrong."
    });
  }
});

// Search restaurants by city and filters
router.get("/search", async (req, res) => {
  try {
    const city = req.query.city as string;
    const cuisine = req.query.cuisine as string;
    const vegetarian = req.query.vegetarian as string;
    const minRating = req.query.minRating as string;
    const minPrice = req.query.minPrice as string;
    const maxPrice = req.query.maxPrice as string;
    const maxETA = req.query.maxETA as string;

    // Validate city
    if (!city || !city.trim()) {
      return res.status(400).json({
        success: false,
        message: "Please provide a city."
      });
    }

    // Build Supabase query
    let query = supabase
      .from("restaurants")
      .select("*")
      .ilike("city", city.trim())
      .eq("is_open", true);

    // Cuisine filter
    if (cuisine) {
      query = query.ilike("cuisine", cuisine);
    }

    // Vegetarian restaurant filter
    if (vegetarian === "true") {
      query = query.eq("is_veg_only", true);
    } else if (vegetarian === "false") {
      query = query.eq("is_veg_only", false);
    } else if (vegetarian !== undefined) {
      return res.status(400).json({
        success: false,
        message: "Vegetarian must be true or false."
      });
    }

    // Minimum rating filter
    if (minRating) {
      const rating = Number(minRating);

      if (!Number.isFinite(rating) || rating < 0 || rating > 5) {
        return res.status(400).json({
          success: false,
          message: "Rating must be between 0 and 5."
        });
      }

      query = query.gte("rating", rating);
    }

    // Minimum price filter
    if (minPrice) {
      const price = Number(minPrice);

      if (!Number.isFinite(price) || price < 0) {
        return res.status(400).json({
          success: false,
          message: "Minimum price must be a valid non-negative number."
        });
      }

      query = query.gte("price_for_two", price);
    }

    // Maximum price filter
    if (maxPrice) {
      const price = Number(maxPrice);

      if (!Number.isFinite(price) || price < 0) {
        return res.status(400).json({
          success: false,
          message: "Maximum price must be a valid non-negative number."
        });
      }

      query = query.lte("price_for_two", price);
    }

    // Maximum ETA validation
    if (maxETA) {
      const eta = Number(maxETA);

      if (!Number.isFinite(eta) || eta <= 0) {
        return res.status(400).json({
          success: false,
          message: "Maximum ETA must be a valid positive number."
        });
      }
    }

    // Fetch restaurants from database
    const { data, error } = await query;

    if (error) {
      return res.status(500).json({
        success: false,
        message: error.message
      });
    }

    // Calculate estimated delivery time
    const restaurantsWithETA = data.map((restaurant) => {
      const travelMinutes = Math.ceil(
        (Number(restaurant.delivery_distance_km) / 20) * 60
      );

      const estimatedETA =
        restaurant.preparation_time + travelMinutes;

      return {
        ...restaurant,
        estimated_eta_minutes: estimatedETA
      };
    });

    // Apply maximum ETA filter
    const filteredRestaurants = maxETA
      ? restaurantsWithETA.filter(
          (restaurant) =>
            restaurant.estimated_eta_minutes <= Number(maxETA)
        )
      : restaurantsWithETA;

    return res.status(200).json({
      success: true,
      count: filteredRestaurants.length,
      restaurants: filteredRestaurants
    });

  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Something went wrong."
    });
  }
});

export default router;
