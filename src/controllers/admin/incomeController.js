import Income from "../../models/admin/Income.js";

const dayRange = (date) => ({
  $gte: new Date(date).setHours(0, 0, 0, 0),
  $lt: new Date(date).setHours(23, 59, 59, 999),
});

// Create or append income entry for a day
export const addIncome = async (req, res) => {
  try {
    const adminId = req.admin._id;
    const {
      date,
      title,
      quantity = 1,
      buyPrice,
      sellPrice,
      customer,
      category,
      note,
      noteDay,
    } = req.body;
    if (!date || !title || buyPrice === undefined || sellPrice === undefined) {
      return res
        .status(400)
        .json({ message: "date, title, buyPrice and sellPrice are required" });
    }
    const entry = {
      title,
      quantity,
      buyPrice,
      sellPrice,
      customer,
      category,
      note,
    };
    const existing = await Income.findOne({
      admin: adminId,
      date: dayRange(date),
    });
    if (existing) {
      existing.entries.push(entry);
      if (noteDay) existing.noteDay = noteDay;
      await existing.save();
      return res.status(201).json(existing);
    }
    const created = await Income.create({
      admin: adminId,
      date,
      entries: [entry],
      noteDay,
    });
    res.status(201).json(created);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// List income days
export const getAllIncomes = async (req, res) => {
  try {
    const adminId = req.admin._id;
    const docs = await Income.find({ admin: adminId }).sort({ date: -1 });
    res.json(docs);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get one income day
export const getIncomeById = async (req, res) => {
  try {
    const adminId = req.admin._id;
    const doc = await Income.findOne({ _id: req.params.id, admin: adminId });
    if (!doc) return res.status(404).json({ message: "Income day not found" });
    res.json(doc);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Update a whole day (replace entries)
export const updateIncomeDay = async (req, res) => {
  try {
    const adminId = req.admin._id;
    const { date, entries, noteDay } = req.body;
    const doc = await Income.findOne({ _id: req.params.id, admin: adminId });
    if (!doc) return res.status(404).json({ message: "Income day not found" });
    if (date) doc.date = date;
    if (Array.isArray(entries)) doc.entries = entries;
    if (noteDay !== undefined) doc.noteDay = noteDay;
    await doc.save();
    res.json({ message: "Income day updated", data: doc });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Delete day
export const deleteIncomeDay = async (req, res) => {
  try {
    const adminId = req.admin._id;
    const doc = await Income.findOneAndDelete({
      _id: req.params.id,
      admin: adminId,
    });
    if (!doc) return res.status(404).json({ message: "Income day not found" });
    res.json({ message: "Income day deleted" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Delete a single entry
export const deleteIncomeEntry = async (req, res) => {
  try {
    const adminId = req.admin._id;
    const { id, entryId } = req.params;
    const doc = await Income.findOne({ _id: id, admin: adminId });
    if (!doc) return res.status(404).json({ message: "Income day not found" });
    doc.entries = (doc.entries || []).filter(
      (e) => String(e._id) !== String(entryId)
    );
    await doc.save();
    res.json({ message: "Income entry deleted", data: doc });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
