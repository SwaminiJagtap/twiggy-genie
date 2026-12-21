
import fs from "node:fs";
import path from "node:path";
import dotenv from "dotenv";
import { createClient } from "@supabase/supabase-js";

dotenv.config();

const supabaseUrl = process.env.SUPABASE_URL!;
const supabaseKey = process.env.SUPABASE_SECRET_KEY!;

if (!supabaseUrl || !supabaseKey) {
  throw new Error("Supabase environment variables are missing!");
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function importDishes() {
  const filePath = path.join(__dirname, "dishes.json");

  const dishes = JSON.parse(
    fs.readFileSync(filePath, "utf-8")
  );

  const rows = dishes.map((dish: any) => ({
    id: dish.id,
    restaurant_id: dish.restaurantId,
    name: dish.name,
    category: dish.category,
    description: dish.description,
    price: dish.price,
    diet_type: dish.dietType,
    allergens: dish.allergens,
    allergen_data_verified: dish.allergenDataVerified,
    preparation_time: dish.preparationTime,
    is_available: dish.isAvailable
  }));

  const { data, error } = await supabase
    .from("dishes")
    .insert(rows)
    .select("id");

  if (error) {
    console.error("Dish import failed:", error.message);
    return;
  }

  console.log(`Successfully imported ${data.length} dishes!`);
}

importDishes();
