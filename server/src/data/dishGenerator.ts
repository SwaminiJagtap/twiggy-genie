
import fs from "node:fs";
import path from "node:path";

interface Restaurant {
  id: string;
  name: string;
}

interface Dish {
  id: string;
  restaurantId: string;
  name: string;
  category: string;
  description: string;
  price: number;
  dietType: "veg" | "nonveg" | "jain" | "eggetarian";
  allergens: string[];
  allergenDataVerified: boolean;
  preparationTime: number;
  isAvailable: boolean;
}

interface DishTemplate {
  name: string;
  category: string;
  dietType: Dish["dietType"];
  allergens: string[];
}

const dataDirectory = __dirname;

const restaurants: Restaurant[] = JSON.parse(
  fs.readFileSync(path.join(dataDirectory, "restaurants.json"), "utf-8")
);

const dishCatalogue: DishTemplate[] = [
  { name: "Paneer Butter Masala", category: "Main Course", dietType: "veg", allergens: ["milk"] },
  { name: "Veg Biryani", category: "Rice", dietType: "veg", allergens: [] },
  { name: "Chicken Biryani", category: "Rice", dietType: "nonveg", allergens: [] },
  { name: "Masala Dosa", category: "Breakfast", dietType: "veg", allergens: [] },
  { name: "Idli Sambar", category: "Breakfast", dietType: "veg", allergens: [] },
  { name: "Margherita Pizza", category: "Fast Food", dietType: "veg", allergens: ["milk", "gluten"] },
  { name: "Farmhouse Pizza", category: "Fast Food", dietType: "veg", allergens: ["milk", "gluten"] },
  { name: "Veg Hakka Noodles", category: "Main Course", dietType: "veg", allergens: ["soy", "gluten"] },
  { name: "Chicken Fried Rice", category: "Rice", dietType: "nonveg", allergens: ["eggs", "soy"] },
  { name: "Dal Tadka", category: "Main Course", dietType: "veg", allergens: [] },
  { name: "Butter Naan", category: "Bread", dietType: "veg", allergens: ["milk", "gluten"] },
  { name: "Mushroom Masala", category: "Main Course", dietType: "veg", allergens: [] },
  { name: "Aloo Paratha", category: "Bread", dietType: "veg", allergens: ["gluten"] },
  { name: "Chole Bhature", category: "Main Course", dietType: "veg", allergens: ["gluten"] },
  { name: "Veg Manchurian", category: "Starter", dietType: "veg", allergens: ["soy", "gluten"] },
  { name: "Chicken Tikka", category: "Starter", dietType: "nonveg", allergens: ["milk"] },
  { name: "Pav Bhaji", category: "Fast Food", dietType: "veg", allergens: ["gluten", "milk"] },
  { name: "Misal Pav", category: "Fast Food", dietType: "veg", allergens: ["gluten"] },
  { name: "Cheese Sandwich", category: "Fast Food", dietType: "veg", allergens: ["milk", "gluten"] },
  { name: "French Fries", category: "Starter", dietType: "veg", allergens: [] },
  { name: "Jain Paneer Curry", category: "Main Course", dietType: "jain", allergens: ["milk"] },
  { name: "Jain Veg Pulao", category: "Rice", dietType: "jain", allergens: [] },
  { name: "Egg Fried Rice", category: "Rice", dietType: "eggetarian", allergens: ["eggs", "soy"] },
  { name: "Omelette", category: "Breakfast", dietType: "eggetarian", allergens: ["eggs"] },
  { name: "Chocolate Brownie", category: "Dessert", dietType: "veg", allergens: ["milk", "gluten", "eggs"] }
];

function generateDishes(): Dish[] {
  const dishes: Dish[] = [];

  for (let i = 0; i < 3000; i++) {
    const restaurant = restaurants[i % restaurants.length];
    const template = dishCatalogue[i % dishCatalogue.length];

    dishes.push({
      id: `DISH${String(i + 1).padStart(4, "0")}`,
      restaurantId: restaurant.id,
      name: `${template.name} ${Math.floor(i / dishCatalogue.length) + 1}`,
      category: template.category,
      description: `${template.name} prepared at ${restaurant.name}`,
      price: 80 + (i % 20) * 20,
      dietType: template.dietType,
      allergens: template.allergens,
      allergenDataVerified: false,
      preparationTime: 10 + (i % 5) * 5,
      isAvailable: true
    });
  }

  return dishes;
}

const dishes = generateDishes();

fs.writeFileSync(
  path.join(dataDirectory, "dishes.json"),
  JSON.stringify(dishes, null, 2),
  "utf-8"
);

console.log(`Successfully generated ${dishes.length} dishes!`);
console.log(`Linked to ${restaurants.length} restaurants.`);
console.log("Diet categories assigned using dish catalogue.");
console.log("Allergen information is UNVERIFIED.");
