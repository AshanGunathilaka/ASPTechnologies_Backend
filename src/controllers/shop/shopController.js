import Shop from "../../models/shop/Shop.js";
import Bill from "../../models/admin/Bill.js";
import cloudinary from "../../config/cloudinary.js";

// ✅ Create Shop
export const createShop = async (req, res) => {
  try {
    const {
      name,
      ownerName,
      nic,
      address,
      district,
      area,
      email,
      phone,
      additionalPhone,
      username,
      password,
      notes,
    } = req.body;

    // Check for duplicate username
    const existingShop = await Shop.findOne({ username });
    if (existingShop) {
      return res.status(400).json({ message: "Username already taken" });
    }

    const logoUrl = req.file?.path || null;
    const logoPublicId = req.file?.filename || null;

    const shop = await Shop.create({
      admin: req.admin._id, // owner admin (consistent with supplier)
      name,
      ownerName,
      nic,
      address,
      district,
      area,
      email,
      phone,
      additionalPhone,
      username,
      password,
      notes,
      logoUrl,
      logoPublicId,
      logo: logoUrl ? { url: logoUrl, publicId: logoPublicId } : undefined,
    });

    res.status(201).json(shop);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// ✅ Get all shops for logged-in admin
export const getShops = async (req, res) => {
  try {
    const shops = await Shop.find({ admin: req.admin._id }).sort({
      createdAt: -1,
    });
    res.json(shops);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// ✅ Get single shop (only owner admin)
export const getShop = async (req, res) => {
  try {
    const shop = await Shop.findOne({
      _id: req.params.id,
      admin: req.admin._id,
    });
    if (!shop) return res.status(404).json({ message: "Shop not found" });
    res.json(shop);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// ✅ Update shop
export const updateShop = async (req, res) => {
  try {
    const existing = await Shop.findOne({
      _id: req.params.id,
      admin: req.admin._id,
    });
    if (!existing) return res.status(404).json({ message: "Shop not found" });

    // If a new logo was uploaded, delete old one (if exists) then set new
    if (req.file?.filename) {
      if (existing.logoPublicId) {
        try {
          await cloudinary.uploader.destroy(existing.logoPublicId);
        } catch (e) {
          // log and continue
          console.warn("Failed to delete old logo:", e?.message || e);
        }
      }
      existing.logoPublicId = req.file.filename;
      existing.logoUrl = req.file.path;
      existing.logo = { url: req.file.path, publicId: req.file.filename };
    }

    // Update other scalar fields from body
    const fields = [
      "name",
      "ownerName",
      "nic",
      "address",
      "district",
      "area",
      "email",
      "phone",
      "additionalPhone",
      "username",
      "password",
      "notes",
    ];
    fields.forEach((f) => {
      if (req.body[f] !== undefined) existing[f] = req.body[f];
    });

    await existing.save();
    res.json(existing);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// ✅ Delete shop (prevent if bills exist)
export const deleteShop = async (req, res) => {
  try {
    // Ensure the shop exists and belongs to the logged-in admin
    const shop = await Shop.findOne({
      _id: req.params.id,
      admin: req.admin._id,
    });

    if (!shop) return res.status(404).json({ message: "Shop not found" });

    // Check if there are any bills linked to this shop
    const billsCount = await Bill.countDocuments({
      shop: shop._id,
      admin: req.admin._id,
    });

    if (billsCount > 0) {
      return res.status(400).json({
        message:
          "Cannot delete shop with existing bills. Please delete all bills for this shop first.",
      });
    }

    // Optional: delete logo from Cloudinary if present
    if (shop.logoPublicId) {
      try {
        await cloudinary.uploader.destroy(shop.logoPublicId);
      } catch (e) {
        // Non-blocking cleanup failure
        console.warn("Failed to delete shop logo:", e?.message || e);
      }
    }

    await shop.deleteOne();
    res.json({ message: "Shop deleted" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
