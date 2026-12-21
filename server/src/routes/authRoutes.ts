import { Router } from "express";
import bcrypt from "bcryptjs";
import { supabase } from "../config/supabase.js";
import { generateToken } from "../config/jwt.js";
import { authenticateToken } from "../middleware/authMiddleware.js";

const router = Router();

const allowedDiets = ["veg", "nonveg", "jain", "eggetarian"];

// Register a new user
router.post("/register", async (req, res) => {
  try {
    const {
      name,
      email,
      password,
      diet,
      allergens = [],
      city,
      budget = 500
    } = req.body;

    // Validate required fields
    if (!name || !email || !password || !diet || !city) {
      return res.status(400).json({
        success: false,
        message: "Name, email, password, diet and city are required."
      });
    }

    if (typeof password !== "string" || password.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Password must contain at least 8 characters."
      });
    }

    if (!allowedDiets.includes(diet)) {
      return res.status(400).json({
        success: false,
        message: "Invalid diet type."
      });
    }

    if (
      !Array.isArray(allergens) ||
      !allergens.every((item) => typeof item === "string")
    ) {
      return res.status(400).json({
        success: false,
        message: "Allergens must be an array of strings."
      });
    }

    if (!Number.isInteger(budget) || budget <= 0) {
      return res.status(400).json({
        success: false,
        message: "Budget must be a positive integer."
      });
    }

    const normalizedEmail = String(email).trim().toLowerCase();

    // Hash the password before saving it
    const passwordHash = await bcrypt.hash(password, 12);

    const { data, error } = await supabase
      .from("user_profiles")
      .insert({
        name: String(name).trim(),
        email: normalizedEmail,
        password_hash: passwordHash,
        diet,
        allergens,
        city: String(city).trim(),
        budget
      })
      .select("id, name, email, diet, allergens, city, budget")
      .single();

    if (error) {
      if (error.code === "23505") {
        return res.status(409).json({
          success: false,
          message: "Email is already registered."
        });
      }

      console.error("Registration database error:", error.message);

      return res.status(500).json({
        success: false,
        message: "Unable to register user."
      });
    }

    return res.status(201).json({
      success: true,
      message: "Registration successful.",
      user: data
    });

  } catch (error) {
    console.error("Registration error:", error);

    return res.status(500).json({
      success: false,
      message: "Something went wrong."
    });
  }
});
// Login an existing user
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required."
      });
    }

    const normalizedEmail = String(email).trim().toLowerCase();

    const { data: user, error } = await supabase
      .from("user_profiles")
      .select("*")
      .eq("email", normalizedEmail)
      .maybeSingle();

    if (error) {
      console.error("Login database error:", error.message);

      return res.status(500).json({
        success: false,
        message: "Unable to login."
      });
    }

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password."
      });
    }

    const passwordMatches = await bcrypt.compare(
      password,
      user.password_hash
    );

    if (!passwordMatches) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password."
      });
    }

    return res.status(200).json({
      success: true,
      message: "Login successful.",
      token: generateToken(user.id),
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        diet: user.diet,
        allergens: user.allergens,
        city: user.city,
        budget: user.budget
      }
    });

  } catch (error) {
    console.error("Login error:", error);

    return res.status(500).json({
      success: false,
      message: "Something went wrong."
    });
  }
});
// Get logged-in user's profile
router.get("/me", authenticateToken, async (req, res) => {
  try {
    const userId = (req as any).userId;

    const { data: user, error } = await supabase
      .from("user_profiles")
      .select("id, name, email, diet, allergens, city, budget")
      .eq("id", userId)
      .maybeSingle();

    if (error || !user) {
      return res.status(404).json({
        success: false,
        message: "User profile not found."
      });
    }

    return res.status(200).json({
      success: true,
      user
    });

  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Something went wrong."
    });
  }
});


export default router;