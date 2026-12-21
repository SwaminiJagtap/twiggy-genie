
import fs from "node:fs";
import path from "node:path";

const dataDirectory = __dirname;

const restaurants = JSON.parse(
  fs.readFileSync(
    path.join(dataDirectory, "restaurants.json"),
    "utf-8"
  )
);

const dishes = JSON.parse(
  fs.readFileSync(
    path.join(dataDirectory, "dishes.json"),
    "utf-8"
  )
);

const restaurantIds = new Set(
  restaurants.map((restaurant: { id: string }) => restaurant.id)
);

const errors: string[] = [];

if (restaurants.length !== 120) {
  errors.push(`Expected 120 restaurants, found ${restaurants.length}`);
}

if (dishes.length !== 3000) {
  errors.push(`Expected 3000 dishes, found ${dishes.length}`);
}

const duplicateRestaurantIds = restaurants
  .map((restaurant: { id: string }) => restaurant.id)
  .filter((id: string, index: number, ids: string[]) =>
    ids.indexOf(id) !== index
  );

if (duplicateRestaurantIds.length > 0) {
  errors.push("Duplicate restaurant IDs found");
}

const duplicateDishIds = dishes
  .map((dish: { id: string }) => dish.id)
  .filter((id: string, index: number, ids: string[]) =>
    ids.indexOf(id) !== index
  );

if (duplicateDishIds.length > 0) {
  errors.push("Duplicate dish IDs found");
}

const invalidRestaurantLinks = dishes.filter(
  (dish: { restaurantId: string }) =>
    !restaurantIds.has(dish.restaurantId)
);

if (invalidRestaurantLinks.length > 0) {
  errors.push(`${invalidRestaurantLinks.length} dishes have invalid restaurant IDs`);
}

console.log("\n===== TWIGGY GENIE DATA VALIDATION =====");

console.log("Restaurants:", restaurants.length);
console.log("Dishes:", dishes.length);
console.log("Invalid restaurant links:", invalidRestaurantLinks.length);

if (errors.length === 0) {
  console.log("\nAll structural checks passed!");
} else {
  console.log("\nValidation errors:");
  errors.forEach(error => console.log("-", error));
}
