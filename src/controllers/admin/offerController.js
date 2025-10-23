import Offer from "../../models/admin/Offer.js";
import cloudinary from "../../config/cloudinary.js";

// ✅ Create new offer (Multiple images)
export const createOffer = async (req, res) => {
  try {
    const adminId = req.admin._id;
    const { title, description, items, startDate, endDate, status } = req.body;

    let imageUrls = [];

    // Handle multiple image uploads
    if (req.files && req.files.length > 0) {
      for (const file of req.files) {
        const result = await cloudinary.uploader.upload(file.path, {
          folder: "offers",
        });
        imageUrls.push(result.secure_url);
      }
    } else if (req.body.images) {
      imageUrls = Array.isArray(req.body.images)
        ? req.body.images
        : [req.body.images];
    }

    const newOffer = await Offer.create({
      admin: adminId,
      title,
      description,
      items,
      startDate,
      endDate,
      status,
      images: imageUrls,
    });

    res.status(201).json(newOffer);
  } catch (err) {
    console.error("Error creating offer:", err);
    res.status(500).json({ message: "Failed to create offer" });
  }
};

// ✅ Get all offers for this admin
export const getOffers = async (req, res) => {
  try {
    const adminId = req.admin._id;
    const offers = await Offer.find({ admin: adminId })
      .populate("items")
      .sort({ createdAt: -1 });
    res.json(offers);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to fetch offers" });
  }
};

// ✅ Get single offer
export const getOffer = async (req, res) => {
  try {
    const offer = await Offer.findById(req.params.id).populate("items");
    if (!offer) return res.status(404).json({ message: "Offer not found" });
    res.json(offer);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to fetch offer" });
  }
};

// ✅ Update offer (supports multiple new images)
export const updateOffer = async (req, res) => {
  try {
    const { title, description, items, startDate, endDate, status } = req.body;
    const offer = await Offer.findById(req.params.id);
    if (!offer) return res.status(404).json({ message: "Offer not found" });

    // Upload new images if provided
    if (req.files && req.files.length > 0) {
      const newImageUrls = [];
      for (const file of req.files) {
        const result = await cloudinary.uploader.upload(file.path, {
          folder: "offers",
        });
        newImageUrls.push(result.secure_url);
      }
      offer.images = [...offer.images, ...newImageUrls]; // append new images
    }

    // Update fields
    offer.title = title || offer.title;
    offer.description = description || offer.description;
    offer.items = items || offer.items;
    offer.startDate = startDate || offer.startDate;
    offer.endDate = endDate || offer.endDate;
    offer.status = status || offer.status;

    await offer.save();
    res.json(offer);
  } catch (err) {
    console.error("Error updating offer:", err);
    res.status(500).json({ message: "Failed to update offer" });
  }
};

// ✅ Delete offer
export const deleteOffer = async (req, res) => {
  try {
    const offer = await Offer.findById(req.params.id);
    if (!offer) return res.status(404).json({ message: "Offer not found" });

    await offer.deleteOne();
    res.json({ message: "Offer deleted successfully" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to delete offer" });
  }
};
