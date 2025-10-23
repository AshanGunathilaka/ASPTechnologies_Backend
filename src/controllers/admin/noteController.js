import Note from "../../models/admin/Note.js";
import Shop from "../../models/shop/Shop.js";
import Bill from "../../models/admin/Bill.js";

// Validate optional references belong to admin and bill belongs to shop
const validateRefs = async (adminId, { shop, bill }) => {
  let shopDoc = null;
  let billDoc = null;
  if (shop) {
    shopDoc = await Shop.findOne({ _id: shop, admin: adminId });
    if (!shopDoc) throw new Error("Shop not found or not owned by admin");
  }
  if (bill) {
    billDoc = await Bill.findOne({ _id: bill, admin: adminId });
    if (!billDoc) throw new Error("Bill not found or not owned by admin");
  }
  if (shopDoc && billDoc && String(billDoc.shop) !== String(shopDoc._id)) {
    throw new Error("Bill does not belong to the selected shop");
  }
};

export const createNote = async (req, res) => {
  try {
    const adminId = req.admin._id;
    const { title, content, date, shop, bill, tags, priority } = req.body;
    if (!content)
      return res.status(400).json({ message: "Content is required" });
    await validateRefs(adminId, { shop, bill });
    const note = await Note.create({
      admin: adminId,
      title,
      content,
      date,
      shop,
      bill,
      tags,
      priority,
    });
    res.status(201).json(note);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

export const getNotes = async (req, res) => {
  try {
    const adminId = req.admin._id;
    const { shop, bill, from, to, tag, q } = req.query;
    const filter = { admin: adminId };
    if (shop) filter.shop = shop;
    if (bill) filter.bill = bill;
    if (from || to) {
      filter.date = {};
      if (from) filter.date.$gte = new Date(from).setHours(0, 0, 0, 0);
      if (to) filter.date.$lte = new Date(to).setHours(23, 59, 59, 999);
    }
    if (tag) filter.tags = tag;
    if (q)
      filter.$or = [
        { title: { $regex: q, $options: "i" } },
        { content: { $regex: q, $options: "i" } },
      ];
    const notes = await Note.find(filter)
      .populate("shop", "name")
      .populate("bill", "number date")
      .sort({ date: -1, createdAt: -1 });
    res.json(notes);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getNote = async (req, res) => {
  try {
    const adminId = req.admin._id;
    const note = await Note.findOne({ _id: req.params.id, admin: adminId })
      .populate("shop", "name")
      .populate("bill", "number date");
    if (!note) return res.status(404).json({ message: "Note not found" });
    res.json(note);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const updateNote = async (req, res) => {
  try {
    const adminId = req.admin._id;
    const { title, content, date, shop, bill, tags, priority } = req.body;
    await validateRefs(adminId, { shop, bill });
    const note = await Note.findOneAndUpdate(
      { _id: req.params.id, admin: adminId },
      { title, content, date, shop, bill, tags, priority },
      { new: true }
    );
    if (!note) return res.status(404).json({ message: "Note not found" });
    res.json(note);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

export const deleteNote = async (req, res) => {
  try {
    const adminId = req.admin._id;
    const note = await Note.findOneAndDelete({
      _id: req.params.id,
      admin: adminId,
    });
    if (!note) return res.status(404).json({ message: "Note not found" });
    res.json({ message: "Note deleted" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
