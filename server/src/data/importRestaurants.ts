import fs from "node:fs";
import path from "node:path";
import dotenv from "dotenv";
import { createClient } from "@supabase/supabase-js";

dotenv.config();

const supabaseUrl = process.env.SUPABASE_URL!;
const supabaseKey = process.env.SUPABASE_SECRET_KEY!;

const supabase = createClient(supabaseUrl, supabaseKey);

async function importRestaurants() {
  const filePath = path.join(__dirname, "restaurants.json");

  const restaurants = JSON.parse(
    fs.readFileSync(filePath, "utf-8")
  );

  const { data, error } = await supabase
    .from("restaurants")
    .insert(
      restaurants.map((restaurant: any) => ({
        id: restaurant.id,
        name: restaurant.name,
        cuisine: restaurant.cuisine,
        city: restaurant.city,
        area: restaurant.area,
        rating: restaurant.rating,
        price_for_two: restaurant.priceForTwo,
        is_veg_only: restaurant.isVegOnly,
        is_open: restaurant.isOpen,
        opening_time: restaurant.openingTime,
        closing_time: restaurant.closingTime,
        preparation_time: restaurant.preparationTime,
        delivery_distance_km: restaurant.deliveryDistanceKm
      }))
    )
    .select();

  if (error) {
    console.error("Restaurant import failed:", error.message);
    return;
  }

  console.log(`Successfully imported ${data.length} restaurants!`);
}

importRestaurants();