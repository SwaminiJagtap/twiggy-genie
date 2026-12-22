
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

interface Intent {
  id: number;
  profile: {
    diet: string;
    allergens: string[];
    city: string;
  };
  text: string;
  expect: Record<string, unknown>;
}

const dataDirectory = path.resolve(
  process.cwd(),
  "src/data/official"
);

function loadJson<T>(fileName: string): T {
  const filePath = path.join(dataDirectory, fileName);

  if (!fs.existsSync(filePath)) {
    throw new Error(`File not found: ${fileName}`);
  }

  return JSON.parse(
    fs.readFileSync(filePath, "utf-8")
  ) as T;
}

function validateData() {
  try {
    const restaurants =
      loadJson<Restaurant[]>("restaurants.json");

    const dishes =
      loadJson<Dish[]>("dishes.json");

    const intents =
      loadJson<Intent[]>("intents.json");

    console.log("\nOfficial dataset loaded successfully.");

    console.log("\nDataset counts:");
    console.log("Restaurants:", restaurants.length);
    console.log("Dishes:", dishes.length);
    console.log("Intents:", intents.length);

    // Validate restaurant IDs.
    const restaurantIds = new Set(
      restaurants.map((r) => r.id)
    );

    const duplicateRestaurantIds =
      restaurants.length - restaurantIds.size;

    // Validate dish IDs.
    const dishIds = new Set(
      dishes.map((d) => d.id)
    );

    const duplicateDishIds =
      dishes.length - dishIds.size;

    // Validate dish restaurant references.
    const invalidRestaurantReferences = dishes.filter(
      (dish) => !restaurantIds.has(dish.restaurant_id)
    );

    // Validate diet values.
    const invalidDietValues = dishes.filter(
      (dish) =>
        !["veg", "nonveg", "egg"].includes(dish.veg_type)
    );

    // Validate intent IDs.
    const intentIds = new Set(
      intents.map((intent) => intent.id)
    );

    const duplicateIntentIds =
      intents.length - intentIds.size;

    console.log("\nValidation results:");

    console.log(
      "Duplicate restaurant IDs:",
      duplicateRestaurantIds
    );

    console.log(
      "Duplicate dish IDs:",
      duplicateDishIds
    );

    console.log(
      "Invalid restaurant references:",
      invalidRestaurantReferences.length
    );

    console.log(
      "Invalid diet values:",
      invalidDietValues.length
    );

    console.log(
      "Duplicate intent IDs:",
      duplicateIntentIds
    );

    const valid =
      restaurants.length === 120 &&
      dishes.length === 3000 &&
      intents.length === 40 &&
      duplicateRestaurantIds === 0 &&
      duplicateDishIds === 0 &&
      duplicateIntentIds === 0 &&
      invalidRestaurantReferences.length === 0 &&
      invalidDietValues.length === 0;

    if (!valid) {
      throw new Error("Dataset validation failed.");
    }

    console.log(
      "\nAll official dataset validations passed!"
    );
  } catch (error) {
    console.error("\nValidation failed:", error);
    process.exitCode = 1;
  }
}

validateData();
