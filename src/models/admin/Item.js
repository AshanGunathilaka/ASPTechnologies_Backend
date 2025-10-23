import mongoose from "mongoose";

const itemSchema = new mongoose.Schema(
  {
    admin: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "admin",
      required: true,
      index: true, // Faster lookups for admin-specific items
    },
    name: {
      type: String,
      required: [true, "Item name is required"],
      trim: true,
      maxlength: [100, "Item name cannot exceed 100 characters"],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [500, "Description cannot exceed 500 characters"],
    },
    image: {
      type: String, // Cloudinary URL
      required: false,
    },
    category: {
      type: String,
      enum: ["mobile", "smartphone", "accessories", "display"],
      default: "mobile",
      index: true,
    },
    status: {
      type: String,
      enum: ["available", "out_of_stock"],
      default: "available",
    },
    // Controls visibility on the Items page and suggestions
    visible: {
      type: Boolean,
      default: true,
      index: true,
    },
  },
  { timestamps: true }
);

// Ensure item names are unique per admin
itemSchema.index({ admin: 1, name: 1 }, { unique: true });

// Optional: Add a compound index for better filtering if needed later
// itemSchema.index({ admin: 1, status: 1 });

export default mongoose.model("Item", itemSchema);
