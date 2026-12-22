
import "dotenv/config";
import { createClient } from "@supabase/supabase-js";
import fs from "node:fs";
import path from "node:path";

interface Restaurant {
  id: string;
  name: string;
  city: string;
  cuisine: string;
  description: string;
  lat: number;
  lng: number;
  rating: number;
  open_hours: string;
  is_open: boolean;
  price_band: number;
}

interface Dish {
  id: string;
  restaurant_id: string;
  name: string;
  veg_type: "veg" | "nonveg" | "egg";
  jain_friendly: boolean;
  spice_level: number;
  allergens: string[];
  price: number;
  prep_minutes: number;
  rating: number;
}

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SECRET_KEY;

if (!supabaseUrl || !supabaseKey) {
  throw new Error("Missing Supabase environment variables.");
}

const supabase = createClient(supabaseUrl, supabaseKey);

const dataDirectory = path.resolve(
  process.cwd(),
  "src/data/official"
);

function readJson<T>(fileName: string): T {
  const filePath = path.join(dataDirectory, fileName);

  return JSON.parse(
    fs.readFileSync(filePath, "utf-8")
  ) as T;
}

async function importData() {
  try {
    const restaurants =
      readJson<Restaurant[]>("restaurants.json");

    const dishes =
      readJson<Dish[]>("dishes.json");

    console.log("Official dataset loaded.");
    console.log("Restaurants:", restaurants.length);
    console.log("Dishes:", dishes.length);

    // Restaurants are already imported.
    // Verify that all dish restaurant IDs exist.

    const { data: existingRestaurants, error: restaurantError } =
      await supabase
        .from("restaurants")
        .select("id");

    if (restaurantError) {
      throw new Error(
        `Restaurant verification failed: ${restaurantError.message}`
      );
    }

    const restaurantIds = new Set(
      (existingRestaurants ?? []).map((restaurant) => restaurant.id)
    );

    const missingRestaurantIds = [
      ...new Set(
        dishes
          .filter((dish) => !restaurantIds.has(dish.restaurant_id))
          .map((dish) => dish.restaurant_id)
      ),
    ];

    if (missingRestaurantIds.length > 0) {
      throw new Error(
        `Missing restaurant IDs: ${missingRestaurantIds.join(", ")}`
      );
    }

    console.log("Restaurant references verified.");

    // Import dishes in batches.

    const dishBatchSize = 250;

    for (
      let i = 0;
      i < dishes.length;
      i += dishBatchSize
    ) {
      const batch = dishes.slice(
        i,
        i + dishBatchSize
      );

      const { error } = await supabase
        .from("dishes")
        .insert(batch);

      if (error) {
        throw new Error(
          `Dish import failed at batch ${i / dishBatchSize + 1}: ${error.message}`
        );
      }

      console.log(
        `Dishes imported: ${Math.min(
          i + batch.length,
          dishes.length
        )} / ${dishes.length}`
      );
    }

    console.log("Official dataset imported successfully!");
  } catch (error) {
    console.error("Import failed:", error);
    process.exitCode = 1;
  }
}

importData();
