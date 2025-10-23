import Ticket from "../../models/shop/Ticket.js";

export const createTicket = async (req, res) => {
  try {
    const adminId = req.admin._id;
    const { shop, title, description, priority } = req.body;
    if (!shop || !title || !description)
      return res
        .status(400)
        .json({ message: "shop, title, description are required" });
    const doc = await Ticket.create({
      admin: adminId,
      shop,
      title,
      description,
      priority,
      status: "open",
      createdBy: "admin",
    });
    res.status(201).json(doc);
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
};

export const listTickets = async (req, res) => {
  try {
    const adminId = req.admin._id;
    const { shopId, status } = req.query;
    const filter = { admin: adminId };
    if (shopId) filter.shop = shopId;
    if (status) filter.status = status;
    const docs = await Ticket.find(filter)
      .populate("shop", "name")
      .sort({ createdAt: -1 });
    res.json(docs);
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
};

export const getTicket = async (req, res) => {
  try {
    const adminId = req.admin._id;
    const doc = await Ticket.findOne({
      _id: req.params.id,
      admin: adminId,
    }).populate("shop", "name");
    if (!doc) return res.status(404).json({ message: "Not found" });
    res.json(doc);
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
};

export const updateTicket = async (req, res) => {
  try {
    const adminId = req.admin._id;
    const { title, description, priority, status, shop } = req.body;
    const doc = await Ticket.findOne({ _id: req.params.id, admin: adminId });
    if (!doc) return res.status(404).json({ message: "Not found" });
    if (title !== undefined) doc.title = title;
    if (description !== undefined) doc.description = description;
    if (priority !== undefined) doc.priority = priority;
    if (status !== undefined) doc.status = status;
    if (shop !== undefined) doc.shop = shop;
    await doc.save();
    res.json(doc);
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
};

export const deleteTicket = async (req, res) => {
  try {
    const adminId = req.admin._id;
    const doc = await Ticket.findOne({ _id: req.params.id, admin: adminId });
    if (!doc) return res.status(404).json({ message: "Not found" });
    await doc.deleteOne();
    res.json({ message: "Deleted" });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
};
