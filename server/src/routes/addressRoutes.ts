
import { Router } from "express";
import { supabase } from "../config/supabase.js";
import { authenticateToken } from "../middleware/authMiddleware.js";

const router = Router();

// Get all addresses belonging to logged-in user
router.get("/", authenticateToken, async (req, res) => {
  try {
    const userId = (req as any).userId;

    const { data, error } = await supabase
      .from("user_addresses")
      .select("*")
      .eq("user_id", userId)
      .order("is_default", { ascending: false })
      .order("created_at", { ascending: false });

    if (error) throw error;

    return res.status(200).json({
      success: true,
      addresses: data ?? []
    });
  } catch (error) {
    console.error("Get addresses error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to retrieve addresses."
    });
  }
});

// Add a new address
router.post("/", authenticateToken, async (req, res) => {
  try {
    const userId = (req as any).userId;

    const {
      address_type,
      recipient_name,
      phone,
      house_number,
      building_name,
      street_area,
      landmark,
      city,
      state,
      pincode,
      is_default
    } = req.body || {};

    const requiredFields = {
      address_type,
      recipient_name,
      phone,
      house_number,
      street_area,
      city,
      state,
      pincode
    };

    for (const [field, value] of Object.entries(requiredFields)) {
      if (typeof value !== "string" || !value.trim()) {
        return res.status(400).json({
          success: false,
          message: `${field} is required.`
        });
      }
    }

    if (!["Home", "Office", "Other"].includes(address_type)) {
      return res.status(400).json({
        success: false,
        message: "Invalid address type."
      });
    }

    if (!/^\d{6}$/.test(pincode.trim())) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid 6-digit PIN code."
      });
    }

    const { data: existing, error: existingError } = await supabase
      .from("user_addresses")
      .select("id")
      .eq("user_id", userId)
      .limit(1);

    if (existingError) throw existingError;

    const makeDefault = Boolean(is_default) || !existing?.length;

    if (makeDefault) {
      const { error: resetError } = await supabase
        .from("user_addresses")
        .update({ is_default: false })
        .eq("user_id", userId);

      if (resetError) throw resetError;
    }

    const { data, error } = await supabase
      .from("user_addresses")
      .insert({
        user_id: userId,
        address_type,
        recipient_name: recipient_name.trim(),
        phone: phone.trim(),
        house_number: house_number.trim(),
        building_name: building_name?.trim() || null,
        street_area: street_area.trim(),
        landmark: landmark?.trim() || null,
        city: city.trim(),
        state: state.trim(),
        pincode: pincode.trim(),
        is_default: makeDefault
      })
      .select("*")
      .single();

    if (error) throw error;

    return res.status(201).json({
      success: true,
      message: "Address added successfully.",
      address: data
    });
  } catch (error) {
    console.error("Add address error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to add address."
    });
  }
});

// Update an existing address
router.put("/:id", authenticateToken, async (req, res) => {
  try {
    const userId = (req as any).userId;
    const { id } = req.params;
    const allowedFields = [
      "address_type",
      "recipient_name",
      "phone",
      "house_number",
      "building_name",
      "street_area",
      "landmark",
      "city",
      "state",
      "pincode"
    ];

    const updates: Record<string, any> = {};

    for (const field of allowedFields) {
      if (req.body?.[field] !== undefined) {
        updates[field] =
          typeof req.body[field] === "string"
            ? req.body[field].trim()
            : req.body[field];
      }
    }

    if (
      updates.address_type !== undefined &&
      !["Home", "Office", "Other"].includes(updates.address_type)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid address type."
      });
    }

    if (
      updates.pincode !== undefined &&
      !/^\d{6}$/.test(updates.pincode)
    ) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid 6-digit PIN code."
      });
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        success: false,
        message: "No valid fields provided."
      });
    }

    updates.updated_at = new Date().toISOString();

    const { data, error } = await supabase
      .from("user_addresses")
      .update(updates)
      .eq("id", id)
      .eq("user_id", userId)
      .select("*")
      .maybeSingle();

    if (error) throw error;

    if (!data) {
      return res.status(404).json({
        success: false,
        message: "Address not found."
      });
    }

    return res.status(200).json({
      success: true,
      message: "Address updated successfully.",
      address: data
    });
  } catch (error) {
    console.error("Update address error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to update address."
    });
  }
});

// Set an address as default
router.patch("/:id/default", authenticateToken, async (req, res) => {
  try {
    const userId = (req as any).userId;
    const { id } = req.params;

    const { data: address, error: findError } = await supabase
      .from("user_addresses")
      .select("id")
      .eq("id", id)
      .eq("user_id", userId)
      .maybeSingle();

    if (findError) throw findError;

    if (!address) {
      return res.status(404).json({
        success: false,
        message: "Address not found."
      });
    }

    const { error: resetError } = await supabase
      .from("user_addresses")
      .update({ is_default: false })
      .eq("user_id", userId);

    if (resetError) throw resetError;

    const { data, error } = await supabase
      .from("user_addresses")
      .update({
        is_default: true,
        updated_at: new Date().toISOString()
      })
      .eq("id", id)
      .eq("user_id", userId)
      .select("*")
      .single();

    if (error) throw error;

    return res.status(200).json({
      success: true,
      message: "Default address updated.",
      address: data
    });
  } catch (error) {
    console.error("Set default address error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to set default address."
    });
  }
});

// Delete an address
router.delete("/:id", authenticateToken, async (req, res) => {
  try {
    const userId = (req as any).userId;
    const { id } = req.params;

    const { data: address, error: findError } = await supabase
      .from("user_addresses")
      .select("id, is_default")
      .eq("id", id)
      .eq("user_id", userId)
      .maybeSingle();

    if (findError) throw findError;

    if (!address) {
      return res.status(404).json({
        success: false,
        message: "Address not found."
      });
    }

    const { error } = await supabase
      .from("user_addresses")
      .delete()
      .eq("id", id)
      .eq("user_id", userId);

    if (error) throw error;

    return res.status(200).json({
      success: true,
      message: "Address deleted successfully."
    });
  } catch (error) {
    console.error("Delete address error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to delete address."
    });
  }
});

export default router;
