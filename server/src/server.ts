import express from "express";
import cors from "cors";
import restaurantRoutes from "./routes/restaurantRoutes.js";
import menuRoutes from "./routes/menuRoutes.js";
import authRoutes from "./routes/authRoutes.js";
import cartRoutes from "./routes/cartRoutes.js";
import orderRoutes from "./routes/orderRoutes.js";
import simulatorRoutes from "./routes/simulatorRoutes.js";
import chatRoutes from "./routes/chatRoutes.js";
import addressRoutes from "./routes/addressRoutes.js";
import {
  createMcpServer,
  createMcpTransport,
  verifyMcpToken
} from "./mcp/mcpServer.js";

const app = express();
const PORT = process.env.PORT || 5000;

app.use(
  cors({
    origin: [
      "https://twiggy-genie-cyan-five.vercel.app",
    ],
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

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
app.use("/api/chat", chatRoutes);
app.use("/api/addresses", addressRoutes);


// MCP Streamable HTTP endpoint
app.post("/mcp", async (req, res) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        message: "Authentication token is required."
      });
    }

    const token = authHeader.split(" ")[1];

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Invalid authentication token."
      });
    }

   const userId = verifyMcpToken(token);

const mcpServer = createMcpServer(userId);
const transport = createMcpTransport();

await mcpServer.connect(transport);

    await transport.handleRequest(req, res, req.body);

  } catch (error) {
    console.error("MCP request error:", error);

    if (!res.headersSent) {
      res.status(401).json({
        success: false,
        message: "Invalid or expired authentication token."
      });
    }
  }
});

app.listen(PORT, () => {
  console.log(`Twiggy Genie server running on port ${PORT}`);
});
