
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
    console.log("LOGIN DEBUG 1: Request received");

    const { email, password } = req.body;

    console.log("LOGIN DEBUG 2: Credentials received");

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required."
      });
    }

    const normalizedEmail = String(email).trim().toLowerCase();

    console.log("LOGIN DEBUG 3: Starting Supabase query");

    const { data: user, error } = await supabase
      .from("user_profiles")
      .select("*")
      .eq("email", normalizedEmail)
      .maybeSingle();

    console.log("LOGIN DEBUG 4: Supabase query completed");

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

    console.log("LOGIN DEBUG 5: Starting password comparison");

    const passwordMatches = await bcrypt.compare(
      password,
      user.password_hash
    );

    console.log("LOGIN DEBUG 6: Password comparison completed");

    if (!passwordMatches) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password."
      });
    }

    const token = generateToken(user.id);

    console.log("LOGIN DEBUG 7: Token generated");

    return res.status(200).json({
      success: true,
      message: "Login successful.",
      token,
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
    console.error("Profile error:", error);

    return res.status(500).json({
      success: false,
      message: "Something went wrong."
    });
  }
});


// Update logged-in user's profile
router.put("/me", authenticateToken, async (req, res) => {
  try {
    const userId = (req as any).userId;

    const { name, diet, allergens, city, budget } = req.body;

    const allowedDiets = ["veg", "nonveg", "jain", "eggetarian"];

    if (
      typeof name !== "string" ||
      !name.trim() ||
      typeof city !== "string" ||
      !city.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Name and city are required."
      });
    }

    if (!allowedDiets.includes(diet)) {
      return res.status(400).json({
        success: false,
        message: "Invalid diet preference."
      });
    }

    if (!Number.isInteger(budget) || budget <= 0) {
      return res.status(400).json({
        success: false,
        message: "Budget must be a positive integer."
      });
    }

    if (
      !Array.isArray(allergens) ||
      !allergens.every(
        (item: unknown) =>
          typeof item === "string" && item.trim().length > 0
      )
    ) {
      return res.status(400).json({
        success: false,
        message: "Allergies must be an array of valid strings."
      });
    }

    const { data: updatedUser, error } = await supabase
      .from("user_profiles")
      .update({
        name: name.trim(),
        diet,
        allergens: allergens.map((item: string) => item.trim()),
        city: city.trim(),
        budget
      })
      .eq("id", userId)
      .select("id, name, email, diet, allergens, city, budget")
      .single();

    if (error || !updatedUser) {
      console.error("Profile update error:", error?.message);

      return res.status(500).json({
        success: false,
        message: "Unable to update profile."
      });
    }

    return res.status(200).json({
      success: true,
      message: "Profile updated successfully.",
      user: updatedUser
    });

  } catch (error) {
    console.error("Profile update error:", error);

    return res.status(500).json({
      success: false,
      message: "Something went wrong."
    });
  }
});


export default router;
