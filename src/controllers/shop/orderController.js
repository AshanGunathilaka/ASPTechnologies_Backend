import Order from "../../models/shop/Order.js";
import Item from "../../models/admin/Item.js";
import Offer from "../../models/admin/Offer.js";

export const createOrder = async (req, res) => {
  try {
    const adminId = req.admin._id;
    let { shop, type, item, offer, quantity, note, price, status } = req.body;
    if (!shop || !type)
      return res.status(400).json({ message: "shop and type are required" });
    // Normalize empty strings to undefined to avoid cast errors
    if (item === "") item = undefined;
    if (offer === "") offer = undefined;

    // Ensure only the relevant reference is set based on type
    if (type === "item") {
      offer = undefined;
      const exists = await Item.findOne({ _id: item, admin: adminId });
      if (!exists) return res.status(400).json({ message: "Invalid item" });
    } else if (type === "offer") {
      item = undefined;
      const exists = await Offer.findOne({ _id: offer, admin: adminId });
      if (!exists) return res.status(400).json({ message: "Invalid offer" });
    }
    const doc = await Order.create({
      admin: adminId,
      shop,
      type,
      item,
      offer,
      quantity,
      note,
      price,
      status: status || "pending",
    });
    const populated = await Order.findById(doc._id)
      .populate("shop", "name")
      .populate("item", "name description image")
      .populate("offer", "title description images");
    res.status(201).json(populated);
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
};

export const listOrders = async (req, res) => {
  try {
    const adminId = req.admin._id;
    const { shopId, status, type } = req.query;
    const filter = { admin: adminId };
    if (shopId) filter.shop = shopId;
    if (status) filter.status = status;
    if (type) filter.type = type;
    const docs = await Order.find(filter)
      .populate("shop", "name")
      .populate("item", "name description image")
      .populate("offer", "title description images")
      .sort({ createdAt: -1 });
    res.json(docs);
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
};

export const getOrder = async (req, res) => {
  try {
    const adminId = req.admin._id;
    const doc = await Order.findOne({ _id: req.params.id, admin: adminId })
      .populate("shop", "name")
      .populate("item", "name description image")
      .populate("offer", "title description images");
    if (!doc) return res.status(404).json({ message: "Not found" });
    res.json(doc);
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
};

export const updateOrder = async (req, res) => {
  try {
    const adminId = req.admin._id;
    let { shop, type, item, offer, quantity, note, price, status } = req.body;
    const doc = await Order.findOne({ _id: req.params.id, admin: adminId });
    if (!doc) return res.status(404).json({ message: "Not found" });

    // Normalize empty strings
    if (item === "") item = undefined;
    if (offer === "") offer = undefined;

    if (shop) doc.shop = shop;
    // If type changes or provided, update and clear opposite ref
    if (type) {
      doc.type = type;
      if (type === "item") {
        doc.offer = undefined;
      } else if (type === "offer") {
        doc.item = undefined;
      }
    }
    // Apply fields
    if (item !== undefined) doc.item = item;
    if (offer !== undefined) doc.offer = offer;
    if (quantity !== undefined) doc.quantity = quantity;
    if (note !== undefined) doc.note = note;
    if (price !== undefined) doc.price = price;
    if (status !== undefined) doc.status = status;

    // Validate referenced entity exists for current type
    if (doc.type === "item") {
      if (!doc.item)
        return res
          .status(400)
          .json({ message: "item is required for item order" });
      const exists = await Item.findOne({ _id: doc.item, admin: adminId });
      if (!exists) return res.status(400).json({ message: "Invalid item" });
    } else if (doc.type === "offer") {
      if (!doc.offer)
        return res
          .status(400)
          .json({ message: "offer is required for offer order" });
      const exists = await Offer.findOne({ _id: doc.offer, admin: adminId });
      if (!exists) return res.status(400).json({ message: "Invalid offer" });
    }
    await doc.save();
    const populated = await Order.findById(doc._id)
      .populate("shop", "name")
      .populate("item", "name description image")
      .populate("offer", "title description images");
    res.json(populated);
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
};

export const deleteOrder = async (req, res) => {
  try {
    const adminId = req.admin._id;
    const doc = await Order.findOne({ _id: req.params.id, admin: adminId });
    if (!doc) return res.status(404).json({ message: "Not found" });
    await doc.deleteOne();
    res.json({ message: "Deleted" });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
};
