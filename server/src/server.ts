import express from "express";
import cors from "cors";
import restaurantRoutes from "./routes/restaurantRoutes.js";
import menuRoutes from "./routes/menuRoutes.js";
import authRoutes from "./routes/authRoutes.js";
import cartRoutes from "./routes/cartRoutes.js";
import orderRoutes from "./routes/orderRoutes.js";
import simulatorRoutes from "./routes/simulatorRoutes.js";

const app = express();
const PORT = 5000;

app.use(cors());
app.use(express.json());

// Health check API
app.get("/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Twiggy Genie backend is running!"
  });
});

app.use("/api/restaurants", restaurantRoutes);
app.use("/api/restaurants", menuRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/cart", cartRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/simulator", simulatorRoutes);

app.listen(PORT, () => {
  console.log(`Twiggy Genie server running on port ${PORT}`);
});
