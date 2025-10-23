import Item from "../../models/admin/Item.js";
import cloudinary from "../../config/cloudinary.js";

export const createItem = async (req, res) => {
  try {
    const adminId = req.admin._id;
    const { name, description, status, category } = req.body;

    let imageUrl = "";
    if (req.file) {
      // multer + cloudinary storage already uploaded the file
      imageUrl = req.file.path; // this is the Cloudinary URL
    }

    const newItem = await Item.create({
      admin: adminId,
      name,
      description,
      category,
      status,
      image: imageUrl,
    });

    res.status(201).json(newItem);
  } catch (err) {
    if (err?.code === 11000) {
      return res
        .status(400)
        .json({ message: "An item with this name already exists" });
    }
    console.error(err);
    res.status(500).json({ message: "Failed to create item" });
  }
};

// ✅ Get all items for this admin
export const getItems = async (req, res) => {
  try {
    const adminId = req.admin._id;
    const { visible, category } = req.query;
    const filter = { admin: adminId };
    if (visible === "true") filter.visible = true;
    if (visible === "false") filter.visible = false;
    if (category && category !== "all") filter.category = category;
    const items = await Item.find(filter).sort({ createdAt: -1 });
    res.json(items);
  } catch (err) {
    res.status(500).json({ message: "Failed to fetch items" });
  }
};

// ✅ Get single item
export const getItem = async (req, res) => {
  try {
    const item = await Item.findById(req.params.id);
    if (!item) return res.status(404).json({ message: "Item not found" });
    res.json(item);
  } catch (err) {
    res.status(500).json({ message: "Failed to fetch item" });
  }
};

// ✅ Update item
export const updateItem = async (req, res) => {
  try {
    const { name, description, status, image, visible, category } = req.body;
    const item = await Item.findById(req.params.id);
    if (!item) return res.status(404).json({ message: "Item not found" });

    // ✅ Handle image upload from frontend (req.file)
    if (req.file) {
      item.image = req.file.path; // multer + cloudinary storage returns URL
    }
    // ✅ Handle direct image URL from Postman (req.body.image)
    else if (image && image !== item.image) {
      item.image = image; // directly save the URL
    }

    // Update other fields
    if (typeof name === "string" && name.trim()) item.name = name.trim();
    if (typeof description === "string") item.description = description;
    if (typeof status === "string") item.status = status;
    if (typeof category === "string") item.category = category;
    if (typeof visible === "boolean") item.visible = visible;

    await item.save();
    res.json(item);
  } catch (err) {
    console.error(err);
    if (err?.code === 11000) {
      return res
        .status(400)
        .json({ message: "An item with this name already exists" });
    }
    res.status(500).json({ message: "Failed to update item" });
  }
};

// ✅ Delete item
export const deleteItem = async (req, res) => {
  try {
    const item = await Item.findById(req.params.id);
    if (!item) return res.status(404).json({ message: "Item not found" });

    await item.deleteOne();
    res.json({ message: "Item deleted successfully" });
  } catch (err) {
    res.status(500).json({ message: "Failed to delete item" });
  }
};
