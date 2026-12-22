
import { Router } from "express";
import { supabase } from "../config/supabase.js";

const router = Router();

// GET: Fetch all restaurants
router.get("/", async (req, res) => {
  try {
    const limit = Number(req.query.limit ?? 10);

    if (!Number.isInteger(limit) || limit < 1 || limit > 120) {
      return res.status(400).json({
        success: false,
        message: "Limit must be between 1 and 120."
      });
    }

    const { data, error } = await supabase
      .from("restaurants")
      .select("*")
      .order("rating", { ascending: false })
      .limit(limit);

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
    console.error("Get restaurants error:", error);

    return res.status(500).json({
      success: false,
      message: "Something went wrong."
    });
  }
});

// GET: Search and filter restaurants
router.get("/search", async (req, res) => {
  try {
    const city = req.query.city as string;
    const cuisine = req.query.cuisine as string;
    const minRating = req.query.minRating as string;
    const minPriceBand = req.query.minPriceBand as string;
    const maxPriceBand = req.query.maxPriceBand as string;
    const isOpen = req.query.isOpen as string;

    // Validate city
    if (!city || !city.trim()) {
      return res.status(400).json({
        success: false,
        message: "Please provide a city."
      });
    }

    // Validate open status
    if (
      isOpen !== undefined &&
      !["true", "false"].includes(isOpen)
    ) {
      return res.status(400).json({
        success: false,
        message: "isOpen must be true or false."
      });
    }

    // Build database query
    let query = supabase
      .from("restaurants")
      .select("*")
      .ilike("city", city.trim());

    // Cuisine filter
    if (cuisine && cuisine.trim()) {
      query = query.ilike("cuisine", cuisine.trim());
    }

    // Open status filter
    if (isOpen !== undefined) {
      query = query.eq("is_open", isOpen === "true");
    }

    // Minimum rating filter
    if (minRating !== undefined) {
      const rating = Number(minRating);

      if (
        !Number.isFinite(rating) ||
        rating < 0 ||
        rating > 5
      ) {
        return res.status(400).json({
          success: false,
          message: "Rating must be between 0 and 5."
        });
      }

      query = query.gte("rating", rating);
    }

    // Minimum price band
    if (minPriceBand !== undefined) {
      const price = Number(minPriceBand);

      if (
        !Number.isInteger(price) ||
        price < 1 ||
        price > 3
      ) {
        return res.status(400).json({
          success: false,
          message: "Minimum price band must be between 1 and 3."
        });
      }

      query = query.gte("price_band", price);
    }

    // Maximum price band
    if (maxPriceBand !== undefined) {
      const price = Number(maxPriceBand);

      if (
        !Number.isInteger(price) ||
        price < 1 ||
        price > 3
      ) {
        return res.status(400).json({
          success: false,
          message: "Maximum price band must be between 1 and 3."
        });
      }

      query = query.lte("price_band", price);
    }

    if (
      minPriceBand !== undefined &&
      maxPriceBand !== undefined &&
      Number(minPriceBand) > Number(maxPriceBand)
    ) {
      return res.status(400).json({
        success: false,
        message: "Minimum price band cannot exceed maximum price band."
      });
    }

    const { data, error } = await query.order(
      "rating",
      { ascending: false }
    );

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
    console.error("Search restaurants error:", error);

    return res.status(500).json({
      success: false,
      message: "Something went wrong."
    });
  }
});

export default router;
