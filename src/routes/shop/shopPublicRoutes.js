import express from "express";
import {
  shopLogin,
  shopMe,
  updateShopProfile,
  verifyShopForReset,
  resetShopPassword,
} from "../../controllers/shop/shopAuthController.js";
import { shopProtect } from "../../middleware/shopAuthMiddleware.js";
import Item from "../../models/admin/Item.js";
import Offer from "../../models/admin/Offer.js";
import Repair from "../../models/shop/Repair.js";
import Ticket from "../../models/shop/Ticket.js";
import Warning from "../../models/admin/Warning.js";
import Order from "../../models/shop/Order.js";
import { getShopOverview } from "../../controllers/shop/shopDashboardController.js";
import Bill from "../../models/admin/Bill.js";
import BillPayment from "../../models/admin/BillPayment.js";

const router = express.Router();

// Auth
router.post("/login", shopLogin);
router.get("/me", shopProtect, shopMe);
router.put("/profile", shopProtect, updateShopProfile);
router.post("/forgot-verify", verifyShopForReset);
router.post("/reset-password", resetShopPassword);

// Dashboard
router.get("/dashboard/overview", shopProtect, getShopOverview);
// -------------- Shop Bills (Read-only) --------------
router.get("/bills", shopProtect, async (req, res) => {
  try {
    const { from, to } = req.query;
    const range = {};
    if (from) range.$gte = new Date(new Date(from).setHours(0, 0, 0, 0));
    if (to) range.$lte = new Date(new Date(to).setHours(23, 59, 59, 999));
    const match = { shop: req.shop._id };
    if (from || to) match.date = range;
    const bills = await Bill.find(match)
      .sort({ date: -1 })
      .select("number date subTotal discount grandTotal remaining status items")
      .lean();
    const rows = bills.map((b) => ({
      _id: b._id,
      number: b.number,
      date: b.date,
      subTotal: b.subTotal || 0,
      discount: b.discount || 0,
      grandTotal: b.grandTotal || 0,
      remaining: b.remaining || 0,
      status: b.status,
      itemsCount: Array.isArray(b.items) ? b.items.length : 0,
    }));
    res.json(rows);
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

router.get("/bills/:id", shopProtect, async (req, res) => {
  try {
    const bill = await Bill.findOne({
      _id: req.params.id,
      shop: req.shop._id,
    }).lean();
    if (!bill) return res.status(404).json({ message: "Bill not found" });

    // Attach payment history for this bill (read-only for shop)
    const payments = await BillPayment.find({
      shop: req.shop._id,
      billId: bill._id,
    })
      .sort({ date: -1 })
      .select("date amount method chequeNumber note")
      .lean();

    res.json({ ...bill, payments });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

// Read-only Items
router.get("/items", shopProtect, async (req, res) => {
  try {
    const adminId = req.shop.admin;
    const { category } = req.query;
    const filter = {
      admin: adminId,
      status: { $ne: "out_of_stock" },
    };
    if (category && category !== "all") filter.category = category;
    const items = await Item.find(filter).sort({ createdAt: -1 });
    res.json(items);
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

// Item detail
router.get("/items/:id", shopProtect, async (req, res) => {
  try {
    const adminId = req.shop.admin;
    const item = await Item.findOne({ _id: req.params.id, admin: adminId });
    if (!item) return res.status(404).json({ message: "Item not found" });
    res.json(item);
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

// Read-only Offers (active & within date range)
router.get("/offers", shopProtect, async (req, res) => {
  try {
    const adminId = req.shop.admin;
    const { active } = req.query;
    const filter = { admin: adminId };
    if (active === "true") {
      const now = new Date();
      filter.status = "active"; // only explicitly active
      // Do not filter by date to avoid hiding offers due to timezone/input issues
      // If you want to filter by date as well, uncomment the below lines
      // filter.startDate = { $lte: now };
      // filter.endDate = { $gte: now };
    }
    const offers = await Offer.find(filter)
      .populate("items", "name description image status")
      .sort({ createdAt: -1 });
    res.json(offers);
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

router.get("/offers/:id", shopProtect, async (req, res) => {
  try {
    const adminId = req.shop.admin;
    const offer = await Offer.findOne({
      _id: req.params.id,
      admin: adminId,
    }).populate("items", "name description image status");
    if (!offer) return res.status(404).json({ message: "Offer not found" });
    res.json(offer);
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

// -------------- Shop Repairs (Warranties) --------------
// Helper to preview next job sheet number
router.get("/repairs/next-number", shopProtect, async (req, res) => {
  try {
    const count = await Repair.countDocuments();
    const next = `JS${(count + 1).toString().padStart(4, "0")}`;
    res.json({ next });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

// Search repairs by IMEI (shop scope)
router.get("/repairs/search", shopProtect, async (req, res) => {
  try {
    const { imei } = req.query;
    if (!imei || imei.trim().length < 3) {
      return res
        .status(400)
        .json({ message: "Provide imei (min 3 characters)" });
    }
    const docs = await Repair.find({
      shop: req.shop._id,
      imei: { $regex: imei, $options: "i" },
    }).sort({ createdAt: -1 });
    res.json(docs);
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

// Create a warranty/repair; shop and admin are auto-assigned from token
router.post("/repairs", shopProtect, async (req, res) => {
  try {
    const shop = req.shop;
    const adminId = shop.admin;
    const {
      jobSheetNumber,
      phoneModel,
      imei,
      reportedFaulty,
      warrantyCard,
      warrantyDate,
      receivedItems,
      damageDetails,
      customerName,
      customerNumber,
      additionalNote,
      status,
    } = req.body;

    // Auto-generate jobSheetNumber if missing
    let jsn = jobSheetNumber;
    if (!jsn || !jsn.trim()) {
      const count = await Repair.countDocuments();
      jsn = `JS${(count + 1).toString().padStart(4, "0")}`;
    }

    const doc = await Repair.create({
      jobSheetNumber: jsn,
      shop: shop._id,
      admin: adminId,
      phoneModel,
      imei,
      reportedFaulty,
      warrantyCard: !!warrantyCard,
      warrantyDate: warrantyDate || undefined,
      receivedItems: receivedItems || {},
      damageDetails: damageDetails || {},
      customerName,
      customerNumber,
      additionalNote,
      status: status || "Received",
    });
    res.status(201).json(doc);
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

// List own repairs
router.get("/repairs", shopProtect, async (req, res) => {
  try {
    const docs = await Repair.find({ shop: req.shop._id }).sort({
      createdAt: -1,
    });
    res.json(docs);
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

// Get single repair if belongs to this shop
router.get("/repairs/:id", shopProtect, async (req, res) => {
  try {
    const doc = await Repair.findOne({
      _id: req.params.id,
      shop: req.shop._id,
    });
    if (!doc) return res.status(404).json({ message: "Not found" });
    res.json(doc);
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

// -------------- Shop Tickets --------------
// Create new ticket
router.post("/tickets", shopProtect, async (req, res) => {
  try {
    const shop = req.shop;
    const adminId = shop.admin;
    const { title, description, priority } = req.body;
    if (!title || !description)
      return res
        .status(400)
        .json({ message: "title and description are required" });
    const doc = await Ticket.create({
      admin: adminId,
      shop: shop._id,
      title,
      description,
      priority,
      status: "open",
      createdBy: "shop",
    });
    res.status(201).json(doc);
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

// List own tickets
router.get("/tickets", shopProtect, async (req, res) => {
  try {
    const docs = await Ticket.find({ shop: req.shop._id }).sort({
      createdAt: -1,
    });
    res.json(docs);
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

// View single own ticket
router.get("/tickets/:id", shopProtect, async (req, res) => {
  try {
    const doc = await Ticket.findOne({
      _id: req.params.id,
      shop: req.shop._id,
    });
    if (!doc) return res.status(404).json({ message: "Not found" });
    res.json(doc);
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

export default router;

// Delete own ticket
router.delete("/tickets/:id", shopProtect, async (req, res) => {
  try {
    const doc = await Ticket.findOne({
      _id: req.params.id,
      shop: req.shop._id,
    });
    if (!doc) return res.status(404).json({ message: "Not found" });
    await doc.deleteOne();
    res.json({ message: "Deleted" });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

// -------------- Shop Warnings (Read-only) --------------
router.get("/warnings", shopProtect, async (req, res) => {
  try {
    const docs = await Warning.find({ shop: req.shop._id })
      .populate({
        path: "bills",
        select: "billNumber total amountPaid dueDate",
      })
      .sort({ createdAt: -1 });
    res.json(docs);
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

router.get("/warnings/:id", shopProtect, async (req, res) => {
  try {
    const doc = await Warning.findOne({
      _id: req.params.id,
      shop: req.shop._id,
    }).populate({
      path: "bills",
      select: "billNumber total amountPaid dueDate",
    });
    if (!doc) return res.status(404).json({ message: "Not found" });
    res.json(doc);
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

// -------------- Shop Orders --------------
// Create an order for item or offer
router.post("/orders", shopProtect, async (req, res) => {
  try {
    const shop = req.shop;
    const adminId = shop.admin;
    const { type, item, offer, quantity, note } = req.body;
    if (!type || (type !== "item" && type !== "offer"))
      return res.status(400).json({ message: "type must be item or offer" });
    if (type === "item") {
      const exists = await Item.findOne({ _id: item, admin: adminId });
      if (!exists) return res.status(400).json({ message: "Invalid item" });
    } else {
      const exists = await Offer.findOne({ _id: offer, admin: adminId });
      if (!exists) return res.status(400).json({ message: "Invalid offer" });
    }
    const doc = await Order.create({
      admin: adminId,
      shop: shop._id,
      type,
      item,
      offer,
      quantity: quantity || 1,
      note,
      status: "pending",
    });
    const populated = await Order.findById(doc._id)
      .populate("item", "name description image")
      .populate("offer", "title description images")
      .exec();
    res.status(201).json(populated);
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

// List own orders
router.get("/orders", shopProtect, async (req, res) => {
  try {
    const docs = await Order.find({ shop: req.shop._id })
      .populate("item", "name description image")
      .populate("offer", "title description images")
      .sort({ createdAt: -1 });
    res.json(docs);
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

// Get single own order
router.get("/orders/:id", shopProtect, async (req, res) => {
  try {
    const doc = await Order.findOne({ _id: req.params.id, shop: req.shop._id })
      .populate("item", "name description image")
      .populate("offer", "title description images");
    if (!doc) return res.status(404).json({ message: "Not found" });
    res.json(doc);
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

// Delete own order (allowed while pending or rejected/cancelled; block fulfilled/approved)
router.delete("/orders/:id", shopProtect, async (req, res) => {
  try {
    const doc = await Order.findOne({ _id: req.params.id, shop: req.shop._id });
    if (!doc) return res.status(404).json({ message: "Not found" });
    if (["fulfilled", "approved"].includes(doc.status)) {
      return res
        .status(400)
        .json({ message: "Cannot delete an approved or fulfilled order" });
    }
    await doc.deleteOne();
    res.json({ message: "Deleted" });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});
