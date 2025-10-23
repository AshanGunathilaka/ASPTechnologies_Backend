import Warning from "../../models/admin/Warning.js";
import Bill from "../../models/admin/Bill.js";

export const createWarning = async (req, res) => {
  try {
    const adminId = req.admin._id;
    const { shop, bills, title, message, status } = req.body;
    if (!shop || !Array.isArray(bills) || bills.length === 0 || !title)
      return res
        .status(400)
        .json({ message: "shop, title and at least one bill are required" });
    // Ensure all bills belong to this admin and selected shop
    const count = await Bill.countDocuments({
      _id: { $in: bills },
      admin: adminId,
      shop,
    });
    if (count !== bills.length)
      return res
        .status(400)
        .json({ message: "Invalid bills for this admin/shop" });
    const doc = await Warning.create({
      admin: adminId,
      shop,
      bills,
      title,
      message,
      status: status || "open",
    });
    const populated = await Warning.findById(doc._id)
      .populate("shop", "name")
      .populate({
        path: "bills",
        select: "billNumber total amountPaid dueDate",
      });
    res.status(201).json(populated);
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
};

export const listWarnings = async (req, res) => {
  try {
    const adminId = req.admin._id;
    const { shopId, status } = req.query;
    const filter = { admin: adminId };
    if (shopId) filter.shop = shopId;
    if (status) filter.status = status;
    const docs = await Warning.find(filter)
      .populate("shop", "name")
      .populate({
        path: "bills",
        select: "billNumber total amountPaid dueDate",
      })
      .sort({ createdAt: -1 });
    res.json(docs);
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
};

export const getWarning = async (req, res) => {
  try {
    const adminId = req.admin._id;
    const doc = await Warning.findOne({ _id: req.params.id, admin: adminId })
      .populate("shop", "name")
      .populate({
        path: "bills",
        select: "billNumber total amountPaid dueDate",
      });
    if (!doc) return res.status(404).json({ message: "Not found" });
    res.json(doc);
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
};

export const updateWarning = async (req, res) => {
  try {
    const adminId = req.admin._id;
    const { shop, bills, title, message, status } = req.body;
    const doc = await Warning.findOne({ _id: req.params.id, admin: adminId });
    if (!doc) return res.status(404).json({ message: "Not found" });
    if (shop) doc.shop = shop;
    if (Array.isArray(bills)) {
      // Validate bills if provided
      const count = await Bill.countDocuments({
        _id: { $in: bills },
        admin: adminId,
        shop: shop || doc.shop,
      });
      if (count !== bills.length)
        return res
          .status(400)
          .json({ message: "Invalid bills for this admin/shop" });
      doc.bills = bills;
    }
    if (title !== undefined) doc.title = title;
    if (message !== undefined) doc.message = message;
    if (status !== undefined) doc.status = status;
    await doc.save();
    const populated = await Warning.findById(doc._id)
      .populate("shop", "name")
      .populate({
        path: "bills",
        select: "billNumber total amountPaid dueDate",
      });
    res.json(populated);
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
};

export const deleteWarning = async (req, res) => {
  try {
    const adminId = req.admin._id;
    const doc = await Warning.findOne({ _id: req.params.id, admin: adminId });
    if (!doc) return res.status(404).json({ message: "Not found" });
    await doc.deleteOne();
    res.json({ message: "Deleted" });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
};
